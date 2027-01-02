import express from 'express';
import path from 'path';
import fs from 'fs';
import 'dotenv/config';
import { spawn } from 'child_process';

const app = express();
app.use(express.json({ limit: '64kb' }));

const port = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const apiKey = process.env.GEMINI_API_KEY;

interface CachedAudio {
  buffer: Buffer;
  contentType: 'audio/mpeg' | 'audio/wav';
}

// Bounded in-memory LRU cache for compressed MP3 recitation clips (~8x smaller than raw WAV)
const MAX_CACHE_ENTRIES = 250;
const ttsCache = new Map<string, CachedAudio>();
const ttsInFlight = new Map<string, Promise<CachedAudio>>();

function getCachedAudio(key: string): CachedAudio | undefined {
  const existing = ttsCache.get(key);
  if (!existing) return undefined;
  ttsCache.delete(key);
  ttsCache.set(key, existing);
  return existing;
}

function setCachedAudio(key: string, data: CachedAudio): void {
  if (ttsCache.has(key)) {
    ttsCache.delete(key);
  } else if (ttsCache.size >= MAX_CACHE_ENTRIES) {
    const firstKey = ttsCache.keys().next().value;
    if (firstKey) ttsCache.delete(firstKey);
  }
  ttsCache.set(key, data);
}

function transcodeWavToMp3(wavBuffer: Buffer): Promise<CachedAudio> {
  return new Promise((resolve) => {
    try {
      const ff = spawn('ffmpeg', [
        '-loglevel',
        'error',
        '-i',
        'pipe:0',
        '-ac',
        '1',
        '-ar',
        '24000',
        '-c:a',
        'libmp3lame',
        '-b:a',
        '48k',
        '-f',
        'mp3',
        'pipe:1',
      ]);

      const chunks: Buffer[] = [];
      let settled = false;

      const finishFallback = () => {
        if (settled) return;
        settled = true;
        resolve({ buffer: wavBuffer, contentType: 'audio/wav' });
      };

      ff.stdout.on('data', (chunk: Buffer) => chunks.push(chunk));
      ff.on('error', finishFallback);
      ff.on('close', (code) => {
        if (settled) return;
        if (code === 0 && chunks.length > 0) {
          settled = true;
          resolve({ buffer: Buffer.concat(chunks), contentType: 'audio/mpeg' });
        } else {
          finishFallback();
        }
      });

      ff.stdin.on('error', () => {
        // Ignore broken pipe if ffmpeg exits early
      });
      ff.stdin.end(wavBuffer);
    } catch {
      resolve({ buffer: wavBuffer, contentType: 'audio/wav' });
    }
  });
}

class TtsRateLimitError extends Error {
  status = 429;
  constructor(message: string) {
    super(message);
    this.name = 'TtsRateLimitError';
  }
}

const modelCooldownUntil = new Map<string, number>();

async function synthesizeAudioFast(
  text: string,
  lang: 'ar' | 'ur' | 'en',
  slow: boolean
): Promise<CachedAudio> {
  if (!apiKey) {
    throw new Error('TTS API key is missing');
  }

  const style =
    lang === 'ar'
      ? slow
        ? 'Calm, reverent, clear classical Arabic prayer recitation, slow steady pedagogical pace with crisp pronunciation of every vowel.'
        : 'Calm, reverent, clear classical Arabic prayer recitation, measured dignified pace.'
      : lang === 'ur'
      ? 'Warm, gentle, clear Urdu narration.'
      : 'Warm, gentle, clear English narration.';

  const language = lang === 'ar' ? 'ar-SA' : lang === 'ur' ? 'ur-PK' : 'en-US';
  const models = ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts'];
  let sawRateLimit = false;
  let lastErr: unknown = new Error('TTS temporarily unavailable');

  for (const model of models) {
    if ((modelCooldownUntil.get(model) ?? 0) > Date.now()) {
      sawRateLimit = true;
      continue;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);
    try {
      const res = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
          'User-Agent': 'aistudio-build',
        },
        body: JSON.stringify({
          model,
          input: [
            {
              type: 'text',
              text,
              annotations: [{ type: 'speech_metadata', style }],
            },
          ],
          response_format: { type: 'audio' },
          generation_config: {
            speech_config: [{ language, voice: 'Charon' }],
          },
          store: false,
        }),
        signal: controller.signal,
      });

      if (res.status === 429) {
        sawRateLimit = true;
        // Back off gently (30s for RPM limit; avoids hanging or burning quota)
        modelCooldownUntil.set(model, Date.now() + 60_000);
        const bodyText = await res.text().catch(() => '');
        if (bodyText.toLowerCase().includes('per day')) {
          modelCooldownUntil.set(model, Date.now() + 10 * 60_000);
        }
        lastErr = new TtsRateLimitError(`Rate limited on ${model}`);
        continue;
      }

      if (!res.ok) {
        lastErr = new Error(`TTS HTTP ${res.status} on ${model}`);
        continue;
      }

      const payload = (await res.json()) as { output_audio?: { data?: string } };
      const b64 = payload?.output_audio?.data;
      if (!b64) {
        lastErr = new Error(`Empty audio payload on ${model}`);
        continue;
      }

      const wavBuffer = Buffer.from(b64, 'base64');
      return await transcodeWavToMp3(wavBuffer);
    } catch (err) {
      lastErr = err;
    } finally {
      clearTimeout(timeout);
    }
  }

  if (sawRateLimit) {
    throw new TtsRateLimitError('All TTS models rate limited');
  }
  throw lastErr;
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, ttsAvailable: Boolean(apiKey) });
});

app.get('/api/intro-guide.pdf', (req, res) => {
  const candidates = [
    path.join(process.cwd(), 'public', 'SalahPath-Intro-Guide.pdf'),
    path.join(process.cwd(), 'dist', 'SalahPath-Intro-Guide.pdf'),
  ];
  const filePath = candidates.find((p) => fs.existsSync(p));
  if (!filePath) {
    res.status(404).json({ error: 'Intro guide PDF not found.' });
    return;
  }
  const inline = req.query.view === '1';
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `${inline ? 'inline' : 'attachment'}; filename="SalahPath-Intro-Guide.pdf"`
  );
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  res.sendFile(filePath);
});

app.post('/api/tts', async (req, res) => {
  try {
    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const lang = req.body?.lang === 'ur' ? 'ur' : req.body?.lang === 'en' ? 'en' : 'ar';
    const slow = Boolean(req.body?.slow);

    if (!rawText || rawText.length > 420) {
      res.status(400).json({ error: 'Text must be between 1 and 420 characters.' });
      return;
    }

    if (!apiKey) {
      res.status(200).json({ ok: false, fallback: 'browser', unavailable: true });
      return;
    }

    const cacheKey = `${lang}:${slow ? 'slow' : 'norm'}:${rawText}`;
    const cached = getCachedAudio(cacheKey);
    if (cached) {
      res.setHeader('Content-Type', cached.contentType);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(cached.buffer);
      return;
    }

    let pending = ttsInFlight.get(cacheKey);
    if (!pending) {
      pending = synthesizeAudioFast(rawText, lang, slow)
        .then((audioObj) => {
          setCachedAudio(cacheKey, audioObj);
          return audioObj;
        })
        .finally(() => {
          ttsInFlight.delete(cacheKey);
        });
      ttsInFlight.set(cacheKey, pending);
    }

    const audioObj = await pending;
    res.setHeader('Content-Type', audioObj.contentType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(audioObj.buffer);
  } catch (err) {
    const rateLimited = err instanceof TtsRateLimitError;
    console.warn('TTS fallback:', err instanceof Error ? err.message : err);
    res.status(200).json({
      ok: false,
      fallback: 'browser',
      rateLimited,
    });
  }
});

async function startServer() {
  const rootDir = process.cwd();
  const distDir = path.join(rootDir, 'dist');

  if (!isProduction) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`SalahPath server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
