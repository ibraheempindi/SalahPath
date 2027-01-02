import { useEffect, useRef, useState } from 'react';
import {
  Pause,
  Play,
  Repeat,
  SkipBack,
  SkipForward,
  Turtle,
} from 'lucide-react';
import { PHRASES } from '../data/curriculum';
import { getPostureLabel, getStrings } from '../data/i18n';
import { playPhraseAudio, stopPlayback } from '../services/audio';
import { AppLanguage, LanguageMode } from '../types/app';
import { TranslationBlock } from './TranslationBlock';

interface AudioCompanionViewProps {
  language: LanguageMode;
  appLanguage: AppLanguage;
  onChangeLanguage: (mode: LanguageMode) => void;
}

export function AudioCompanionView({
  language,
  appLanguage,
  onChangeLanguage,
}: AudioCompanionViewProps) {
  const t = getStrings(appLanguage);
  const isUrduUI = appLanguage === 'ur';
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [slowMode, setSlowMode] = useState(false);
  const [repeatOne, setRepeatOne] = useState(false);
  const runIdRef = useRef(0);

  const activePhrase = PHRASES[currentIndex];

  useEffect(() => {
    return () => {
      runIdRef.current += 1;
      stopPlayback();
    };
  }, []);

  const startFrom = async (startIdx: number, slow: boolean, repeat: boolean) => {
    const runId = ++runIdRef.current;
    setCurrentIndex(startIdx);
    setIsPlaying(true);

    let idx = startIdx;
    while (runId === runIdRef.current) {
      const phrase = PHRASES[idx];
      if (!phrase) break;
      setCurrentIndex(idx);
      await playPhraseAudio(phrase.arabic, { lang: 'ar', slow });
      if (runId !== runIdRef.current) break;
      await new Promise((r) => window.setTimeout(r, 650));
      if (runId !== runIdRef.current) break;
      if (repeat) continue;
      if (idx + 1 >= PHRASES.length) {
        setIsPlaying(false);
        break;
      }
      idx += 1;
    }
  };

  const togglePlay = () => {
    if (isPlaying) {
      runIdRef.current += 1;
      stopPlayback();
      setIsPlaying(false);
    } else {
      startFrom(currentIndex, slowMode, repeatOne);
    }
  };

  const handleJump = (nextIdx: number) => {
    const bounded = Math.max(0, Math.min(PHRASES.length - 1, nextIdx));
    if (isPlaying) {
      startFrom(bounded, slowMode, repeatOne);
    } else {
      setCurrentIndex(bounded);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 pb-28 pt-5 sm:px-6 lg:pb-12 lg:pt-8 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#17211F]">
            {t.guidedAudioTitle}
          </h1>
          <p className="mt-1 text-sm text-[#52635E]">{t.guidedAudioSubtitle}</p>
        </div>

        <div className="inline-flex self-start rounded-xl border border-[#E4DFD5] bg-[#EFEBE3] p-1">
          {(
            [
              { id: 'en', label: 'EN' },
              { id: 'ur', label: 'اردو' },
              { id: 'both', label: t.langBoth },
            ] as { id: LanguageMode; label: string }[]
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangeLanguage(opt.id)}
              className={`min-h-[38px] rounded-lg px-3.5 text-xs font-bold ${
                language === opt.id ? 'bg-white text-[#0D6B4F] shadow-xs' : 'text-[#52635E]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Active Recitation Card */}
      <section className="rounded-3xl border border-[#E4DFD5] bg-white p-6 sm:p-10 text-center">
        <p className="text-xs font-semibold text-[#0D6B4F] tabular-nums">
          {t.stepOf(currentIndex + 1, PHRASES.length)}
          <span className="mx-2 opacity-60" aria-hidden="true">·</span>
          {getPostureLabel(activePhrase.postureLabel, appLanguage)}
        </p>

        <p className="mt-5 font-arabic text-3xl sm:text-5xl font-bold text-[#17211F]">
          {activePhrase.arabic}
        </p>
        <p className="mt-3 text-sm sm:text-base font-medium text-[#52635E]" dir="ltr">
          {activePhrase.transliteration}
        </p>

        <div className="mt-6 border-t border-[#F2EFE8] pt-6 max-w-xl mx-auto">
          <TranslationBlock
            en={activePhrase.en}
            ur={activePhrase.ur}
            language={language}
            size="lg"
            align="center"
          />
        </div>

        {/* Transport Controls */}
        <div className="mt-8 flex items-center justify-center gap-3 sm:gap-4" dir="ltr">
          <button
            type="button"
            onClick={() => {
              const nextSlow = !slowMode;
              setSlowMode(nextSlow);
              if (isPlaying) startFrom(currentIndex, nextSlow, repeatOne);
            }}
            aria-label={t.slow}
            className={`min-h-[44px] inline-flex items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold border transition-colors ${
              slowMode
                ? 'border-[#0D6B4F] bg-[#E8F3EE] text-[#0D6B4F]'
                : 'border-[#E4DFD5] bg-[#FAF8F4] text-[#52635E]'
            }`}
          >
            <Turtle className="h-4 w-4" />
            {t.slow}
          </button>

          <button
            type="button"
            onClick={() => handleJump(currentIndex - 1)}
            disabled={currentIndex === 0}
            aria-label={t.prev}
            className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#E4DFD5] bg-white text-[#17211F] hover:border-[#0D6B4F] disabled:opacity-40"
          >
            <SkipBack className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? 'Pause' : t.play}
            className="flex h-16 w-16 items-center justify-center rounded-2xl btn-tactile-emerald"
          >
            {isPlaying ? (
              <Pause className="h-7 w-7 fill-current" />
            ) : (
              <Play className="h-7 w-7 fill-current ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => handleJump(currentIndex + 1)}
            disabled={currentIndex === PHRASES.length - 1}
            aria-label={t.next}
            className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#E4DFD5] bg-white text-[#17211F] hover:border-[#0D6B4F] disabled:opacity-40"
          >
            <SkipForward className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => {
              const nextRepeat = !repeatOne;
              setRepeatOne(nextRepeat);
              if (isPlaying) startFrom(currentIndex, slowMode, nextRepeat);
            }}
            aria-label={t.loop}
            className={`min-h-[44px] inline-flex items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold border transition-colors ${
              repeatOne
                ? 'border-[#D97706] bg-[#FEF3C7] text-[#B45309]'
                : 'border-[#E4DFD5] bg-[#FAF8F4] text-[#52635E]'
            }`}
          >
            <Repeat className="h-4 w-4" />
            {t.loop}
          </button>
        </div>

        <div className="mt-6 h-2 w-full overflow-hidden rounded-full bg-[#EFEBE3]">
          <div
            className="h-full rounded-full bg-[#0D6B4F] transition-all duration-300"
            style={{ width: `${Math.round(((currentIndex + 1) / PHRASES.length) * 100)}%` }}
          />
        </div>
      </section>

      {/* Full Sequence Queue */}
      <section className="overflow-hidden rounded-3xl border border-[#E4DFD5] bg-white">
        <div className="border-b border-[#EFEBE3] px-5 py-4 sm:px-6">
          <h2 className="text-base font-bold text-[#17211F]">{t.completeSequence}</h2>
        </div>
        <div className="divide-y divide-[#F2EFE8]">
          {PHRASES.map((phrase, idx) => {
            const active = idx === currentIndex;
            return (
              <button
                key={phrase.id}
                type="button"
                onClick={() => handleJump(idx)}
                className={`flex w-full items-center gap-4 px-5 py-3.5 sm:px-6 transition-colors ${
                  isUrduUI ? 'text-right' : 'text-left'
                } ${active ? 'bg-[#E8F3EE]/70' : 'hover:bg-[#FAF8F4]'}`}
              >
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold tabular-nums shrink-0 ${
                    active ? 'bg-[#0D6B4F] text-white' : 'bg-[#FAF8F4] text-[#52635E]'
                  }`}
                >
                  {idx + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#17211F] truncate" dir="ltr">
                    {phrase.transliteration}
                  </p>
                  <p className="text-xs text-[#6B7A75] truncate">
                    {getPostureLabel(phrase.postureLabel, appLanguage)} ·{' '}
                    {isUrduUI || language === 'ur' ? phrase.ur : phrase.en}
                  </p>
                </div>
                <span className="hidden sm:block font-arabic text-xl text-[#17211F] shrink-0">
                  {phrase.arabic}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
