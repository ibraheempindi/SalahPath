import express from 'express';
import path from 'path';
import fs from 'fs';
import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';

const app = express();
app.use(express.json({ limit: '64kb' }));

const port = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Audio TTS requires v1beta for gemini-3.8-flash-lite-tts
const apiKey = process.env.GEMINI_API_KEY;
const audioAi = apiKey
  ? new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

// Bounded in-memory LRU cache for synthesized Arabic recitation WAV clips
const MAX_CACHE_ENTRIES = 120;
const ttsCache = new Map<string, Buffer>();

function getCachedAudio(key: string): Buffer | undefined {
  const existing = ttsCache.get(key);
  if (!existing) return undefined;
  ttsCache.delete(key);
  ttsCache.set(key, existing);
  return existing;
}

function setCachedAudio(key: string, data: Buffer): void {
  if (ttsCache.has(key)) {
    ttsCache.delete(key);
  } else if (ttsCache.size >= MAX_CACHE_ENTRIES) {
    const firstKey = ttsCache.keys().next().value;
    if (firstKey) ttsCache.delete(firstKey);
  }
  ttsCache.set(key, data);
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, ttsAvailable: Boolean(audioAi) });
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

    if (!audioAi) {
      res.status(503).json({ error: 'Audio synthesis service is not configured.' });
      return;
    }

    const cacheKey = `${lang}:${slow ? 'slow' : 'norm'}:${rawText}`;
    const cached = getCachedAudio(cacheKey);
    if (cached) {
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(cached);
      return;
    }

    const style =
      lang === 'ar'
        ? slow
          ? 'Calm, reverent, clear classical Arabic prayer recitation, slow steady pedagogical pace with crisp pronunciation of every vowel.'
          : 'Calm, reverent, clear classical Arabic prayer recitation, measured dignified pace.'
        : lang === 'ur'
        ? 'Warm, gentle, clear Urdu narration.'
        : 'Warm, gentle, clear English narration.';

    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text: rawText,
          annotations: [
            {
              type: 'speech_metadata',
              style,
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: lang === 'ar' ? 'ar-SA' : lang === 'ur' ? 'ur-PK' : 'en-US',
            voice: 'Charon',
          },
        ],
      },
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      res.status(502).json({ error: 'No audio returned from synthesis service.' });
      return;
    }

    const wavBuffer = Buffer.from(audio.data, 'base64');
    setCachedAudio(cacheKey, wavBuffer);

    res.setHeader('Content-Type', 'audio/wav');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(wavBuffer);
  } catch (err) {
    console.error('TTS error:', err instanceof Error ? err.message : err);
    res.status(502).json({ error: 'Could not synthesize audio right now.' });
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
