// Audio playback using bundled static compressed MP3 prayer clips (/audio/<id>.mp3)
// for instant, offline-ready playback with zero backend TTS errors during lessons.
// Slow mode uses native pitch-preserving playbackRate (0.72x).
// Individual single-word taps fall back to /api/tts with a short timeout and Web Speech API.

import { PHRASES } from '../data/curriculum';

const TTS_CACHE_NAME = 'salahpath-tts-v2';
const AUDIO_CACHE_NAME = 'salahpath-audio-cache';
const blobUrlCache = new Map<string, string>();
const inFlightFetch = new Map<string, Promise<string | null>>();
const prefetchedStaticUrls = new Set<string>();

let activeAudio: HTMLAudioElement | null = null;
let activePlayToken = 0;
let audioCtx: AudioContext | null = null;

function normalizeWhitespace(text: string): string {
  return text.trim().replace(/\s+/g, ' ');
}

function stripDiacritics(text: string): string {
  return normalizeWhitespace(text)
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/\u0640/g, '');
}

// The 26 prayer phrase MP3s currently bundled in /public/audio/<id>.mp3 (~680 KB total).
// Remaining phrases fall back cleanly to /api/tts (with fast 429 cooldown) and Web Speech API.
const BUNDLED_AUDIO_IDS = new Set<string>([
  'takbeer',
  'sana-1',
  'sana-2',
  'sana-3',
  'taawwudh',
  'tasmiyah',
  'fatihah-1',
  'fatihah-2',
  'fatihah-3',
  'fatihah-4',
  'fatihah-5',
  'fatihah-6',
  'fatihah-7',
  'ikhlas-1',
  'ikhlas-2',
  'ikhlas-3',
  'ikhlas-4',
  'ruku-tasbih',
  'sami-allahu',
  'rabbana-hamd',
  'sujood-tasbih',
  'jalsa-dua-1',
  'jalsa-dua-2',
  'tahiyyat-1',
  'tahiyyat-2',
  'tahiyyat-3',
]);

let dynamicTtsCooldownUntil = 0;

const STATIC_AUDIO_EXACT = new Map<string, string>();
const STATIC_AUDIO_PLAIN = new Map<string, string>();

for (const phrase of PHRASES) {
  if (!BUNDLED_AUDIO_IDS.has(phrase.id)) continue;
  const url = `/audio/${phrase.id}.mp3`;
  STATIC_AUDIO_EXACT.set(normalizeWhitespace(phrase.arabic), url);
  const plain = stripDiacritics(phrase.arabic);
  if (plain && !STATIC_AUDIO_PLAIN.has(plain)) {
    STATIC_AUDIO_PLAIN.set(plain, url);
  }
}

export function getStaticPhraseAudioUrl(text: string, lang: 'ar' | 'en' | 'ur'): string | null {
  if (lang !== 'ar') return null;
  const clean = normalizeWhitespace(text);
  if (!clean) return null;
  return STATIC_AUDIO_EXACT.get(clean) ?? STATIC_AUDIO_PLAIN.get(stripDiacritics(clean)) ?? null;
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  return audioCtx;
}

function buildCacheKey(text: string, lang: 'ar' | 'en' | 'ur', slow: boolean): string {
  return `${lang}:${slow ? 'slow' : 'norm'}:${normalizeWhitespace(text)}`;
}

function buildCacheUrl(cacheKey: string): string {
  return `/__tts_cache__/${encodeURIComponent(cacheKey)}`;
}

async function readPersistentCache(cacheKey: string): Promise<string | null> {
  if (typeof window === 'undefined' || !('caches' in window)) return null;
  try {
    const cache = await caches.open(TTS_CACHE_NAME);
    const match = await cache.match(buildCacheUrl(cacheKey));
    if (!match) return null;
    const blob = await match.blob();
    if (!blob || blob.size < 256) return null;
    const url = URL.createObjectURL(blob);
    blobUrlCache.set(cacheKey, url);
    return url;
  } catch {
    return null;
  }
}

async function writePersistentCache(cacheKey: string, blob: Blob, contentType: string): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) return;
  try {
    const cache = await caches.open(TTS_CACHE_NAME);
    await cache.put(
      buildCacheUrl(cacheKey),
      new Response(blob, {
        status: 200,
        headers: { 'Content-Type': contentType },
      })
    );
  } catch {
    // Ignore storage quota errors
  }
}

async function warmStaticAudio(url: string): Promise<void> {
  if (prefetchedStaticUrls.has(url)) return;
  prefetchedStaticUrls.add(url);
  if (typeof window === 'undefined') return;
  try {
    if ('caches' in window) {
      const cache = await caches.open(AUDIO_CACHE_NAME);
      const hit = await cache.match(url);
      if (hit) return;
      const res = await fetch(url, { credentials: 'same-origin' });
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('audio')) {
        await cache.put(url, res.clone());
      }
      return;
    }
    await fetch(url, { credentials: 'same-origin' });
  } catch {
    prefetchedStaticUrls.delete(url);
  }
}

async function ensureDynamicTtsUrl(
  text: string,
  lang: 'ar' | 'en' | 'ur',
  slow: boolean
): Promise<string | null> {
  const cleanText = normalizeWhitespace(text);
  if (!cleanText) return null;
  const cacheKey = buildCacheKey(cleanText, lang, slow);

  const memUrl = blobUrlCache.get(cacheKey);
  if (memUrl) return memUrl;

  const diskUrl = await readPersistentCache(cacheKey);
  if (diskUrl) return diskUrl;

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return null;
  }

  // Skip calling /api/tts during rate-limit cooldown so fallback is instantaneous
  if (Date.now() < dynamicTtsCooldownUntil) {
    return null;
  }

  let pending = inFlightFetch.get(cacheKey);
  if (!pending) {
    pending = (async () => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 7000);
      try {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: cleanText, lang, slow }),
          signal: controller.signal,
        });
        const contentType = res.headers.get('content-type') || '';
        if (!res.ok || !contentType.includes('audio')) {
          if (contentType.includes('application/json')) {
            const payload = await res.json().catch(() => null);
            if (payload?.rateLimited) {
              dynamicTtsCooldownUntil = Date.now() + 5 * 60 * 1000;
            }
          }
          return null;
        }
        const blob = await res.blob();
        if (!blob || blob.size < 256) return null;
        const url = URL.createObjectURL(blob);
        blobUrlCache.set(cacheKey, url);
        void writePersistentCache(cacheKey, blob, contentType);
        return url;
      } catch {
        return null;
      } finally {
        clearTimeout(timeout);
        inFlightFetch.delete(cacheKey);
      }
    })();
    inFlightFetch.set(cacheKey, pending);
  }

  return pending;
}

/**
 * Quietly warms bundled static MP3 clips (/audio/<id>.mp3) into Cache Storage
 * so lesson playback works instantaneously and offline.
 * Never makes background requests to /api/tts.
 */
export function prefetchAudioQueue(
  items: { text: string; lang?: 'ar' | 'en' | 'ur'; slow?: boolean }[],
  concurrency = 3
): () => void {
  if (typeof window === 'undefined' || items.length === 0) return () => {};
  if (typeof navigator !== 'undefined' && !navigator.onLine) return () => {};

  let cancelled = false;
  const seen = new Set<string>();
  const queue: string[] = [];

  for (const item of items) {
    const staticUrl = getStaticPhraseAudioUrl(item.text, item.lang ?? 'ar');
    if (!staticUrl || seen.has(staticUrl) || prefetchedStaticUrls.has(staticUrl)) continue;
    seen.add(staticUrl);
    queue.push(staticUrl);
  }

  if (queue.length === 0) return () => {};

  let cursor = 0;
  const worker = async () => {
    while (!cancelled && cursor < queue.length) {
      if (typeof navigator !== 'undefined' && !navigator.onLine) break;
      const url = queue[cursor++];
      await warmStaticAudio(url);
    }
  };

  const count = Math.min(concurrency, queue.length);
  for (let i = 0; i < count; i++) {
    void worker();
  }

  return () => {
    cancelled = true;
  };
}

export function stopPlayback(): void {
  activePlayToken += 1;
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore synthesis cancel errors
    }
  }
}

function speakWithBrowser(text: string, lang: 'ar' | 'en' | 'ur', slow: boolean): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      resolve();
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const targetLang = lang === 'ar' ? 'ar-SA' : lang === 'ur' ? 'ur-PK' : 'en-US';
      utterance.lang = targetLang;
      utterance.rate = slow ? 0.68 : 0.92;
      utterance.pitch = 1.0;

      const voices = window.speechSynthesis.getVoices();
      const prefix = targetLang.slice(0, 2);
      const preferred =
        voices.find((v) => v.lang.toLowerCase() === targetLang.toLowerCase()) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
      if (preferred) {
        utterance.voice = preferred;
      }

      utterance.onend = () => resolve();
      utterance.onerror = () => resolve();
      window.speechSynthesis.speak(utterance);
    } catch {
      resolve();
    }
  });
}

function playAudioElement(url: string, slow: boolean, token: number): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    if (token !== activePlayToken) {
      resolve(true);
      return;
    }
    const audio = new Audio(url);
    audio.preload = 'auto';
    audio.playbackRate = slow ? 0.72 : 1.0;
    // Preserve natural pitch when slowed down
    const pitchAudio = audio as HTMLAudioElement & {
      preservesPitch?: boolean;
      webkitPreservesPitch?: boolean;
      mozPreservesPitch?: boolean;
    };
    pitchAudio.preservesPitch = true;
    pitchAudio.webkitPreservesPitch = true;
    pitchAudio.mozPreservesPitch = true;

    activeAudio = audio;
    audio.onended = () => {
      if (activeAudio === audio) activeAudio = null;
      resolve(true);
    };
    audio.onerror = () => {
      if (activeAudio === audio) activeAudio = null;
      resolve(false);
    };
    audio.play().catch(() => {
      if (activeAudio === audio) activeAudio = null;
      resolve(false);
    });
  });
}

export async function playPhraseAudio(
  text: string,
  options?: { lang?: 'ar' | 'en' | 'ur'; slow?: boolean }
): Promise<void> {
  const lang = options?.lang ?? 'ar';
  const slow = Boolean(options?.slow);
  stopPlayback();
  const token = activePlayToken;

  // 1. Prefer bundled static prayer MP3s (instant, offline-ready, zero /api/tts traffic)
  const staticUrl = getStaticPhraseAudioUrl(text, lang);
  if (staticUrl) {
    const played = await playAudioElement(staticUrl, slow, token);
    if (played || token !== activePlayToken) return;
    await speakWithBrowser(text, lang, slow);
    return;
  }

  // 2. Dynamic TTS only for standalone words not in the 36-phrase bundle
  const audioUrl = await ensureDynamicTtsUrl(text, lang, slow);
  if (token !== activePlayToken) return;

  if (audioUrl) {
    const played = await playAudioElement(audioUrl, false, token);
    if (played || token !== activePlayToken) return;
  }

  // 3. Graceful offline / fallback via browser Web Speech API
  await speakWithBrowser(text, lang, slow);
}

// Gentle, serene harmonic feedback chimes for gamified lessons
export function playFeedbackChime(type: 'correct' | 'wrong' | 'complete'): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;

    const playTone = (freq: number, startOffset: number, duration: number, gainPeak: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type === 'wrong' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + startOffset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.02);
    };

    if (type === 'correct') {
      playTone(523.25, 0, 0.16, 0.09); // C5
      playTone(659.25, 0.07, 0.22, 0.1); // E5
    } else if (type === 'wrong') {
      playTone(293.66, 0, 0.16, 0.07); // D4
      playTone(246.94, 0.09, 0.22, 0.07); // B3
    } else {
      playTone(523.25, 0, 0.18, 0.09); // C5
      playTone(659.25, 0.09, 0.18, 0.09); // E5
      playTone(783.99, 0.18, 0.34, 0.1); // G5
      playTone(1046.5, 0.28, 0.45, 0.08); // C6
    }
  } catch {
    // Ignore audio context restriction errors
  }
}
