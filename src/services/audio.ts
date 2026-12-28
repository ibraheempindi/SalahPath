// Audio playback via server-side TTS (/api/tts) with Blob caching and offline Web Speech API fallback.

const blobUrlCache = new Map<string, string>();
let activeAudio: HTMLAudioElement | null = null;
let activeAbort: AbortController | null = null;
let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  return audioCtx;
}

export function stopPlayback(): void {
  if (activeAbort) {
    activeAbort.abort();
    activeAbort = null;
  }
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

export async function playPhraseAudio(
  text: string,
  options?: { lang?: 'ar' | 'en' | 'ur'; slow?: boolean }
): Promise<void> {
  const lang = options?.lang ?? 'ar';
  const slow = Boolean(options?.slow);
  stopPlayback();

  const cacheKey = `${lang}:${slow ? 'slow' : 'norm'}:${text}`;
  const cachedUrl = blobUrlCache.get(cacheKey);

  if (cachedUrl) {
    await new Promise<void>((resolve) => {
      const audio = new Audio(cachedUrl);
      activeAudio = audio;
      audio.onended = () => {
        if (activeAudio === audio) activeAudio = null;
        resolve();
      };
      audio.onerror = () => {
        if (activeAudio === audio) activeAudio = null;
        resolve();
      };
      audio.play().catch(() => {
        if (activeAudio === audio) activeAudio = null;
        resolve();
      });
    });
    return;
  }

  // Try server-side natural TTS first if online
  if (typeof navigator === 'undefined' || navigator.onLine) {
    const controller = new AbortController();
    activeAbort = controller;
    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, lang, slow }),
        signal: controller.signal,
      });
      if (res.ok && res.headers.get('content-type')?.includes('audio')) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        blobUrlCache.set(cacheKey, url);
        if (controller.signal.aborted) return;

        await new Promise<void>((resolve) => {
          const audio = new Audio(url);
          activeAudio = audio;
          audio.onended = () => {
            if (activeAudio === audio) activeAudio = null;
            resolve();
          };
          audio.onerror = () => {
            if (activeAudio === audio) activeAudio = null;
            resolve();
          };
          audio.play().catch(() => {
            if (activeAudio === audio) activeAudio = null;
            resolve();
          });
        });
        return;
      }
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return;
    } finally {
      if (activeAbort === controller) activeAbort = null;
    }
  }

  // Graceful offline fallback using browser Web Speech API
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
