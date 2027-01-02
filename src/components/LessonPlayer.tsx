import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Heart,
  RotateCcw,
  Sparkles,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';
import { getPhrasesForLesson, LESSON_MAP, LESSONS } from '../data/curriculum';
import { getPostureLabel, getStrings } from '../data/i18n';
import {
  playFeedbackChime,
  playPhraseAudio,
  prefetchAudioQueue,
  stopPlayback,
} from '../services/audio';
import { buildLessonSteps } from '../services/quizGenerator';
import { AppLanguage, LanguageMode, PrayerPhrase, QuizStep } from '../types/app';
import { AudioButton } from './AudioButton';
import { TranslationBlock } from './TranslationBlock';

interface LessonPlayerProps {
  lessonId: string;
  language: LanguageMode;
  appLanguage: AppLanguage;
  hearts: number;
  streak: number;
  onExit: () => void;
  onComplete: (lessonId: string, phraseIds: string[], xpEarned: number) => void;
  onLoseHeart: () => void;
}

export function LessonPlayer({
  lessonId,
  language,
  appLanguage,
  hearts,
  streak,
  onExit,
  onComplete,
  onLoseHeart,
}: LessonPlayerProps) {
  const t = getStrings(appLanguage);
  const isUrduUI = appLanguage === 'ur';
  const lesson = LESSON_MAP.get(lessonId);
  const steps = useMemo(() => buildLessonSteps(lessonId), [lessonId]);
  const [stepIndex, setStepIndex] = useState(0);
  const [finished, setFinished] = useState(false);

  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [selectedWordIds, setSelectedWordIds] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<'none' | 'correct' | 'wrong'>('none');
  const [mistakes, setMistakes] = useState(0);

  const [selectedArabicId, setSelectedArabicId] = useState<string | null>(null);
  const [selectedMeaningId, setSelectedMeaningId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [wrongPairKey, setWrongPairKey] = useState<string | null>(null);

  const currentStep: QuizStep | undefined = steps[stepIndex];
  const progressPct =
    steps.length === 0 ? 0 : Math.round(((finished ? steps.length : stepIndex) / steps.length) * 100);

  const shuffledMatchMeanings = useMemo(() => {
    if (!currentStep || currentStep.kind !== 'pair-match') return [];
    const copy = [...currentStep.phrases];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = (i * 3 + 1) % copy.length;
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }, [currentStep]);

  useEffect(() => {
    // Prefetch all audio for the current lesson (normal first, then slow)
    // and gently warm the next lesson so playback feels instantaneous.
    const currentPhrases = getPhrasesForLesson(lessonId);
    const currentLessonIdx = LESSONS.findIndex((l) => l.id === lessonId);
    const nextLesson =
      currentLessonIdx >= 0 && currentLessonIdx + 1 < LESSONS.length
        ? LESSONS[currentLessonIdx + 1]
        : null;
    const nextPhrases = nextLesson ? getPhrasesForLesson(nextLesson.id) : [];

    const cancelPrefetch = prefetchAudioQueue(
      [
        ...currentPhrases.map((p) => ({ text: p.arabic, lang: 'ar' as const, slow: false })),
        ...nextPhrases.map((p) => ({ text: p.arabic, lang: 'ar' as const, slow: false })),
      ],
      3
    );

    return () => {
      cancelPrefetch();
      stopPlayback();
    };
  }, [lessonId]);

  useEffect(() => {
    if (!currentStep || finished) return;
    if (currentStep.kind === 'listen-choice') {
      playPhraseAudio(currentStep.phrase.arabic, { lang: 'ar', slow: false });
    }
  }, [currentStep, finished]);

  if (!lesson || steps.length === 0) {
    return null;
  }

  const resetStepState = () => {
    setSelectedOptionId(null);
    setSelectedWordIds([]);
    setFeedback('none');
    setSelectedArabicId(null);
    setSelectedMeaningId(null);
    setMatchedIds([]);
    setWrongPairKey(null);
  };

  const advance = () => {
    stopPlayback();
    if (stepIndex + 1 >= steps.length) {
      const xpBonus = mistakes === 0 ? 10 : 0;
      const earned = lesson.xpReward + xpBonus;
      playFeedbackChime('complete');
      setFinished(true);
      onComplete(lesson.id, lesson.phraseIds, earned);
      return;
    }
    resetStepState();
    setStepIndex((i) => i + 1);
  };

  const handleCheck = () => {
    if (!currentStep) return;
    if (currentStep.kind === 'study') {
      advance();
      return;
    }

    if (currentStep.kind === 'listen-choice' || currentStep.kind === 'meaning-choice') {
      if (!selectedOptionId) return;
      const isRight = selectedOptionId === currentStep.phrase.id;
      setFeedback(isRight ? 'correct' : 'wrong');
      playFeedbackChime(isRight ? 'correct' : 'wrong');
      if (!isRight) {
        setMistakes((m) => m + 1);
        onLoseHeart();
      }
      return;
    }

    if (currentStep.kind === 'word-builder') {
      if (selectedWordIds.length !== currentStep.correctOrder.length) return;
      const isRight = selectedWordIds.every((id, i) => id === currentStep.correctOrder[i]);
      setFeedback(isRight ? 'correct' : 'wrong');
      playFeedbackChime(isRight ? 'correct' : 'wrong');
      if (!isRight) {
        setMistakes((m) => m + 1);
        onLoseHeart();
      }
    }
  };

  const handlePairAttempt = (arabicId: string | null, meaningId: string | null) => {
    if (!currentStep || currentStep.kind !== 'pair-match') return;
    if (!arabicId || !meaningId) return;

    const uniqueTargetCount = new Set(currentStep.phrases.map((p) => p.id)).size;

    if (arabicId === meaningId && !matchedIds.includes(arabicId)) {
      const next = [...matchedIds, arabicId];
      setMatchedIds(next);
      setSelectedArabicId(null);
      setSelectedMeaningId(null);
      playFeedbackChime('correct');
      if (next.length >= uniqueTargetCount) {
        setFeedback('correct');
      }
    } else if (arabicId !== meaningId) {
      setWrongPairKey(`${arabicId}:${meaningId}`);
      playFeedbackChime('wrong');
      setMistakes((m) => m + 1);
      window.setTimeout(() => {
        setWrongPairKey(null);
        setSelectedArabicId(null);
        setSelectedMeaningId(null);
      }, 420);
    }
  };

  const pickOptionLabel = (phrase: PrayerPhrase) => {
    if (language === 'ur') return <span className="font-urdu text-lg">{phrase.ur}</span>;
    if (language === 'en') return <span className="text-sm sm:text-base font-medium">{phrase.en}</span>;
    return (
      <div className="space-y-1">
        <p className="text-sm font-semibold text-[#17211F]">{phrase.en}</p>
        <p className="font-urdu text-base text-[#0D6B4F]" style={{ textAlign: 'right' }}>
          {phrase.ur}
        </p>
      </div>
    );
  };

  const checkDisabled =
    !currentStep ||
    (currentStep.kind === 'listen-choice' && !selectedOptionId) ||
    (currentStep.kind === 'meaning-choice' && !selectedOptionId) ||
    (currentStep.kind === 'word-builder' && selectedWordIds.length !== currentStep.correctOrder.length) ||
    (currentStep.kind === 'pair-match' &&
      matchedIds.length < new Set(currentStep.phrases.map((p) => p.id)).size);

  if (finished) {
    const bonusXp = mistakes === 0 ? 10 : 0;
    const totalXp = lesson.xpReward + bonusXp;
    const lessonPhrases = getPhrasesForLesson(lesson.id);

    return (
      <div
        className={`fixed inset-0 z-50 flex items-center justify-center bg-[#FAF8F4] px-4 py-8 overflow-y-auto ${
          isUrduUI ? 'app-urdu' : ''
        }`}
      >
        <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
          {Array.from({ length: 18 }).map((_, i) => (
            <span
              key={i}
              className="block h-2.5 w-2.5 rounded-sm"
              style={{
                position: 'absolute',
                left: `${(i * 5.7) % 100}%`,
                top: '-12px',
                backgroundColor: i % 3 === 0 ? '#0D6B4F' : i % 3 === 1 ? '#D97706' : '#FDE68A',
                animation: `confetti-drop ${2.1 + (i % 4) * 0.35}s ease-in forwards`,
                animationDelay: `${(i % 5) * 0.08}s`,
              }}
            />
          ))}
        </div>

        <div className="relative w-full max-w-md rounded-3xl border border-[#E4DFD5] bg-white p-8 text-center animate-pop-in">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-[#E8F3EE] text-[#0D6B4F]">
            <Sparkles className="h-10 w-10" />
          </div>
          <h2 className="mt-5 text-2xl font-bold text-[#17211F]">{t.lessonComplete}</h2>
          <p className="mt-1.5 text-sm text-[#52635E]">
            {isUrduUI ? lesson.titleUr : lesson.titleEn} · {t.phrasesMeta(lessonPhrases.length)}
          </p>

          <div className="mt-6 grid grid-cols-3 gap-3 border-y border-[#EFEBE3] py-5">
            <div>
              <p className="text-xl font-bold text-[#0D6B4F] tabular-nums">+{totalXp}</p>
              <p className="text-xs text-[#52635E]">{t.xpEarned}</p>
            </div>
            <div>
              <p className="text-xl font-bold text-[#D97706] tabular-nums">{Math.max(1, streak)}</p>
              <p className="text-xs text-[#52635E]">{t.dayStreakShort}</p>
            </div>
            <div>
              <p className="text-xl font-bold text-[#17211F] tabular-nums">
                {mistakes === 0 ? '100%' : `${Math.max(60, 100 - mistakes * 12)}%`}
              </p>
              <p className="text-xs text-[#52635E]">{t.accuracy}</p>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3">
            <button
              type="button"
              onClick={onExit}
              className="min-h-[48px] w-full rounded-xl btn-tactile-emerald text-sm font-bold"
            >
              {t.continuePath}
            </button>
            <button
              type="button"
              onClick={() => {
                resetStepState();
                setMistakes(0);
                setStepIndex(0);
                setFinished(false);
              }}
              className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#E4DFD5] bg-white text-sm font-semibold text-[#52635E] hover:border-[#0D6B4F] hover:text-[#0D6B4F]"
            >
              <RotateCcw className="h-4 w-4" />
              {t.practiceAgain}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`fixed inset-0 z-50 flex flex-col bg-[#FAF8F4] ${isUrduUI ? 'app-urdu' : ''}`}>
      {/* Sticky Top Bar */}
      <header className="flex items-center gap-4 border-b border-[#E4DFD5] bg-white px-4 py-3 sm:px-6 pt-safe">
        <button
          type="button"
          onClick={() => {
            stopPlayback();
            onExit();
          }}
          aria-label={t.closeLesson}
          className="flex h-11 w-11 items-center justify-center rounded-xl text-[#52635E] hover:bg-[#FAF8F4] hover:text-[#17211F] shrink-0"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex-1">
          <div className="h-3 w-full overflow-hidden rounded-full bg-[#EFEBE3]">
            <div
              className="h-full rounded-full bg-[#0D6B4F] transition-all duration-300 ease-out"
              style={{ width: `${Math.max(progressPct, 6)}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-sm font-bold text-[#DC2626] tabular-nums shrink-0">
          <Heart className="h-5 w-5 fill-[#DC2626]" />
          <span>{hearts}</span>
        </div>
      </header>

      {/* Main Exercise Area */}
      <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
        <div className="mx-auto max-w-2xl">
          {currentStep?.kind === 'study' && (
            <div className="space-y-6 animate-pop-in">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#0D6B4F]">
                  {t.newPhrase}
                  <span className="mx-1.5 opacity-60" aria-hidden="true">·</span>
                  {getPostureLabel(currentStep.phrase.postureLabel, appLanguage)}
                </p>
                <h2 className="text-xl font-bold text-[#17211F]">{t.listenLearnHeading}</h2>
              </div>

              <div className="rounded-3xl border border-[#E4DFD5] bg-white p-6 sm:p-8 text-center">
                <p className="font-arabic text-3xl sm:text-4xl font-bold text-[#17211F]">
                  {currentStep.phrase.arabic}
                </p>
                <p className="mt-3 text-sm font-medium text-[#52635E]" dir="ltr">
                  {currentStep.phrase.transliteration}
                </p>

                <div className="mt-5 flex items-center justify-center gap-3">
                  <AudioButton text={currentStep.phrase.arabic} label={t.listen} />
                  <AudioButton text={currentStep.phrase.arabic} variant="slow" label={t.slow} />
                </div>

                <div className="mt-6 border-t border-[#F2EFE8] pt-5">
                  <TranslationBlock
                    en={currentStep.phrase.en}
                    ur={currentStep.phrase.ur}
                    language={language}
                    size="lg"
                    align="center"
                  />
                </div>

                {(currentStep.phrase.tipEn || currentStep.phrase.tipUr) && (
                  <p className="mt-4 text-xs text-[#6B7A75]">
                    {(isUrduUI || language === 'ur') && currentStep.phrase.tipUr
                      ? currentStep.phrase.tipUr
                      : currentStep.phrase.tipEn}
                  </p>
                )}
              </div>

              {/* Word-by-word interactive chips */}
              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-[#52635E]">{t.tapWordHint}</p>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3" dir="rtl">
                  {currentStep.phrase.words.map((word, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => playPhraseAudio(word.arabic, { lang: 'ar', slow: true })}
                      className="rounded-2xl border border-[#E4DFD5] bg-white p-3.5 text-center transition-colors hover:border-[#0D6B4F] hover:bg-[#F4FAF7]"
                      dir="ltr"
                    >
                      <p className="font-arabic text-2xl text-[#17211F]">{word.arabic}</p>
                      <p className="text-[11px] text-[#6B7A75]">{word.transliteration}</p>
                      {(language === 'en' || language === 'both') && (
                        <p className="mt-1 text-xs font-semibold text-[#17211F]">{word.en}</p>
                      )}
                      {(language === 'ur' || language === 'both') && (
                        <p className="font-urdu text-sm text-[#0D6B4F]">{word.ur}</p>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {currentStep?.kind === 'listen-choice' && (
            <div className="space-y-6 animate-pop-in">
              <div>
                <p className="text-xs font-semibold text-[#0D6B4F]">{t.listenMatch}</p>
                <h2 className="mt-1 text-xl sm:text-2xl font-bold text-[#17211F]">
                  {t.whatPhraseMean}
                </h2>
              </div>

              <div className="flex flex-col items-center justify-center gap-4 rounded-3xl border border-[#E4DFD5] bg-white py-8 px-6">
                <button
                  type="button"
                  onClick={() => playPhraseAudio(currentStep.phrase.arabic, { lang: 'ar' })}
                  className="flex h-20 w-20 items-center justify-center rounded-3xl btn-tactile-emerald"
                  aria-label={t.listen}
                >
                  <Volume2 className="h-9 w-9" />
                </button>
                <AudioButton text={currentStep.phrase.arabic} variant="slow" label={t.playSlowly} />
                {feedback !== 'none' && (
                  <p className="font-arabic text-2xl text-[#17211F] pt-2">
                    {currentStep.phrase.arabic}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3">
                {currentStep.options.map((opt) => {
                  const isSelected = selectedOptionId === opt.id;
                  const isCorrectOpt = opt.id === currentStep.phrase.id;
                  let stateStyle = 'btn-tactile-surface';
                  if (feedback !== 'none' && isCorrectOpt) {
                    stateStyle = 'border-2 border-[#0D6B4F] bg-[#E8F3EE] text-[#0D6B4F]';
                  } else if (feedback === 'wrong' && isSelected) {
                    stateStyle =
                      'border-2 border-[#DC2626] bg-[#FEF2F2] text-[#991B1B] animate-shake-soft';
                  } else if (isSelected) {
                    stateStyle = 'border-2 border-[#0D6B4F] bg-[#F4FAF7] text-[#17211F]';
                  }

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={feedback !== 'none'}
                      onClick={() => setSelectedOptionId(opt.id)}
                      className={`min-h-[60px] w-full rounded-2xl px-5 py-3.5 transition-all ${
                        language === 'ur' ? 'text-right' : 'text-left'
                      } ${stateStyle}`}
                    >
                      {pickOptionLabel(opt)}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {currentStep?.kind === 'meaning-choice' && (
            <div className="space-y-6 animate-pop-in">
              <div>
                <p className="text-xs font-semibold text-[#0D6B4F]">{t.translationCheck}</p>
                <h2 className="mt-1 text-xl sm:text-2xl font-bold text-[#17211F]">
                  {t.selectTranslation}
                </h2>
              </div>

              <div className="rounded-3xl border border-[#E4DFD5] bg-white p-6 text-center">
                <p className="font-arabic text-3xl sm:text-4xl font-bold text-[#17211F]">
                  {currentStep.phrase.arabic}
                </p>
                <p className="mt-2 text-sm text-[#52635E]" dir="ltr">
                  {currentStep.phrase.transliteration}
                </p>
                <div className="mt-4 flex justify-center">
                  <AudioButton text={currentStep.phrase.arabic} variant="subtle" label={t.hearArabic} />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {currentStep.options.map((opt) => {
                  const isSelected = selectedOptionId === opt.id;
                  const isCorrectOpt = opt.id === currentStep.phrase.id;
                  let stateStyle = 'btn-tactile-surface';
                  if (feedback !== 'none' && isCorrectOpt) {
                    stateStyle = 'border-2 border-[#0D6B4F] bg-[#E8F3EE]';
                  } else if (feedback === 'wrong' && isSelected) {
                    stateStyle = 'border-2 border-[#DC2626] bg-[#FEF2F2] animate-shake-soft';
                  } else if (isSelected) {
                    stateStyle = 'border-2 border-[#0D6B4F] bg-[#F4FAF7]';
                  }
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={feedback !== 'none'}
                      onClick={() => setSelectedOptionId(opt.id)}
                      className={`min-h-[60px] w-full rounded-2xl px-5 py-3.5 transition-all ${
                        language === 'ur' ? 'text-right' : 'text-left'
                      } ${stateStyle}`}
                    >
                      {pickOptionLabel(opt)}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {currentStep?.kind === 'word-builder' && (
            <div className="space-y-6 animate-pop-in">
              <div>
                <p className="text-xs font-semibold text-[#0D6B4F]">{t.buildMeaning}</p>
                <h2 className="mt-1 text-xl sm:text-2xl font-bold text-[#17211F]">
                  {t.arrangeWords}
                </h2>
              </div>

              <div className="rounded-3xl border border-[#E4DFD5] bg-white p-6 text-center">
                <p className="font-arabic text-3xl font-bold text-[#17211F]">
                  {currentStep.phrase.arabic}
                </p>
                <div className="mt-3 flex justify-center">
                  <AudioButton text={currentStep.phrase.arabic} variant="subtle" label={t.listen} />
                </div>
              </div>

              <div
                className="min-h-[84px] flex flex-wrap gap-2 rounded-2xl border-2 border-dashed border-[#D3CCBE] bg-white p-4"
                dir={language === 'ur' ? 'rtl' : 'ltr'}
              >
                {selectedWordIds.length === 0 ? (
                  <p className="text-sm text-[#83918C] self-center">{t.tapTilesPlaceholder}</p>
                ) : (
                  selectedWordIds.map((wid) => {
                    const token = currentStep.bank.find((b) => b.id === wid);
                    if (!token) return null;
                    return (
                      <button
                        key={wid}
                        type="button"
                        disabled={feedback !== 'none'}
                        onClick={() => setSelectedWordIds((prev) => prev.filter((x) => x !== wid))}
                        className="min-h-[44px] rounded-xl border-2 border-[#0D6B4F] bg-[#E8F3EE] px-4 py-2 text-sm font-semibold text-[#0D6B4F]"
                      >
                        {language === 'ur' ? (
                          <span className="font-urdu text-base">{token.ur}</span>
                        ) : (
                          token.en
                        )}
                      </button>
                    );
                  })
                )}
              </div>

              <div
                className="flex flex-wrap gap-2.5 justify-center"
                dir={language === 'ur' ? 'rtl' : 'ltr'}
              >
                {currentStep.bank.map((token) => {
                  const used = selectedWordIds.includes(token.id);
                  return (
                    <button
                      key={token.id}
                      type="button"
                      disabled={used || feedback !== 'none'}
                      onClick={() => setSelectedWordIds((prev) => [...prev, token.id])}
                      className={`min-h-[46px] rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
                        used
                          ? 'bg-[#EFEBE3] text-transparent border border-[#E4DFD5] pointer-events-none'
                          : 'btn-tactile-surface'
                      }`}
                    >
                      {language === 'ur' ? (
                        <span className="font-urdu text-base">{token.ur}</span>
                      ) : (
                        token.en
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {currentStep?.kind === 'pair-match' && (
            <div className="space-y-6 animate-pop-in">
              <div>
                <p className="text-xs font-semibold text-[#0D6B4F]">{t.quickMatch}</p>
                <h2 className="mt-1 text-xl sm:text-2xl font-bold text-[#17211F]">
                  {t.tapMatchingPairs}
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2.5">
                  {currentStep.phrases.map((phrase, idx) => {
                    const isMatched = matchedIds.includes(phrase.id);
                    const isSelected = selectedArabicId === phrase.id;
                    const isWrong = wrongPairKey?.startsWith(`${phrase.id}:`);

                    return (
                      <button
                        key={`ar-${phrase.id}-${idx}`}
                        type="button"
                        disabled={isMatched}
                        onClick={() => {
                          playPhraseAudio(phrase.arabic, { lang: 'ar' });
                          setSelectedArabicId(phrase.id);
                          handlePairAttempt(phrase.id, selectedMeaningId);
                        }}
                        className={`min-h-[76px] w-full rounded-2xl px-3 py-3 text-center transition-all ${
                          isMatched
                            ? 'bg-[#E8F3EE] text-[#0D6B4F] border border-[#0D6B4F]/40 opacity-55'
                            : isWrong
                            ? 'border-2 border-[#DC2626] bg-[#FEF2F2] animate-shake-soft'
                            : isSelected
                            ? 'border-2 border-[#0D6B4F] bg-[#F4FAF7]'
                            : 'btn-tactile-surface'
                        }`}
                      >
                        <span className="font-arabic text-xl leading-relaxed block">
                          {phrase.arabic}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-2.5">
                  {shuffledMatchMeanings.map((phrase, idx) => {
                    const isMatched = matchedIds.includes(phrase.id);
                    const isSelected = selectedMeaningId === phrase.id;
                    const isWrong = wrongPairKey?.endsWith(`:${phrase.id}`);

                    return (
                      <button
                        key={`mean-${phrase.id}-${idx}`}
                        type="button"
                        disabled={isMatched}
                        onClick={() => {
                          setSelectedMeaningId(phrase.id);
                          handlePairAttempt(selectedArabicId, phrase.id);
                        }}
                        className={`min-h-[76px] w-full rounded-2xl px-3 py-3 text-center transition-all ${
                          isMatched
                            ? 'bg-[#E8F3EE] text-[#0D6B4F] border border-[#0D6B4F]/40 opacity-55'
                            : isWrong
                            ? 'border-2 border-[#DC2626] bg-[#FEF2F2] animate-shake-soft'
                            : isSelected
                            ? 'border-2 border-[#0D6B4F] bg-[#F4FAF7]'
                            : 'btn-tactile-surface'
                        }`}
                      >
                        {language === 'ur' ? (
                          <span className="font-urdu text-base block">{phrase.ur}</span>
                        ) : (
                          <span className="text-xs sm:text-sm font-semibold text-[#17211F] leading-snug block">
                            {phrase.en}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Bottom Sticky Check / Feedback Bar */}
      <footer
        className={`border-t px-4 py-4 sm:px-6 pb-safe transition-colors ${
          feedback === 'correct'
            ? 'border-[#0D6B4F]/25 bg-[#E8F3EE]'
            : feedback === 'wrong'
            ? 'border-[#DC2626]/25 bg-[#FEF2F2]'
            : 'border-[#E4DFD5] bg-white'
        }`}
      >
        <div className="mx-auto flex max-w-2xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {feedback === 'correct' && (
            <div className="flex items-start gap-2.5 text-[#0D6B4F]">
              <CheckCircle2 className="h-6 w-6 shrink-0 mt-0.5" />
              <div>
                <p className="text-base font-bold">{t.correctFeedback}</p>
                {currentStep && 'phrase' in currentStep && (
                  <p className="text-xs text-[#094E3A]">
                    {language === 'ur' ? currentStep.phrase.ur : currentStep.phrase.en}
                  </p>
                )}
              </div>
            </div>
          )}

          {feedback === 'wrong' && (
            <div className="flex items-start gap-2.5 text-[#991B1B]">
              <XCircle className="h-6 w-6 shrink-0 mt-0.5" />
              <div>
                <p className="text-base font-bold">{t.wrongFeedback}</p>
                {currentStep && 'phrase' in currentStep && (
                  <p className="text-xs text-[#7F1D1D]">
                    {language === 'ur' ? currentStep.phrase.ur : currentStep.phrase.en}
                  </p>
                )}
              </div>
            </div>
          )}

          {feedback === 'none' && currentStep?.kind === 'study' && (
            <p className="text-xs text-[#52635E] hidden sm:block">
              {t.stepOf(stepIndex + 1, steps.length)}
            </p>
          )}

          <div className={`${isUrduUI ? 'sm:mr-auto' : 'sm:ml-auto'} w-full sm:w-auto`}>
            {feedback !== 'none' || currentStep?.kind === 'study' ? (
              <button
                type="button"
                onClick={advance}
                className={`min-h-[48px] w-full sm:min-w-[160px] rounded-xl px-6 text-sm font-bold ${
                  feedback === 'wrong' ? 'btn-tactile-saffron' : 'btn-tactile-emerald'
                }`}
              >
                {stepIndex + 1 >= steps.length ? t.finishLesson : t.continueBtn}
              </button>
            ) : currentStep?.kind === 'pair-match' ? (
              <button
                type="button"
                disabled={
                  matchedIds.length < new Set(currentStep.phrases.map((p) => p.id)).size
                }
                onClick={advance}
                className="min-h-[48px] w-full sm:min-w-[160px] rounded-xl btn-tactile-emerald px-6 text-sm font-bold disabled:opacity-40"
              >
                {t.continueBtn}
              </button>
            ) : (
              <button
                type="button"
                disabled={checkDisabled}
                onClick={handleCheck}
                className="min-h-[48px] w-full sm:min-w-[160px] rounded-xl btn-tactile-emerald px-6 text-sm font-bold disabled:opacity-40"
              >
                {t.checkAnswer}
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
