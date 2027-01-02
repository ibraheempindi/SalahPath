import { useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  RotateCw,
  Search,
} from 'lucide-react';
import { LESSONS, PHRASES, UNITS } from '../data/curriculum';
import { getPostureLabel, getStrings } from '../data/i18n';
import { playPhraseAudio } from '../services/audio';
import { LanguageMode, UserProgressData } from '../types/app';
import { AudioButton } from './AudioButton';
import { TranslationBlock } from './TranslationBlock';

interface ReviewViewProps {
  progress: UserProgressData;
  onChangeLanguage: (mode: LanguageMode) => void;
}

export function ReviewView({ progress, onChangeLanguage }: ReviewViewProps) {
  const t = getStrings(progress.appLanguage);
  const isUrduUI = progress.appLanguage === 'ur';
  const [unitFilter, setUnitFilter] = useState<string>('all');
  const [mode, setMode] = useState<'list' | 'cards'>('list');
  const [search, setSearch] = useState('');
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const filteredPhrases = useMemo(() => {
    const q = search.trim().toLowerCase();
    return PHRASES.filter((phrase) => {
      if (unitFilter === 'mastered' && !progress.masteredPhrases.includes(phrase.id)) {
        return false;
      }
      if (unitFilter !== 'all' && unitFilter !== 'mastered') {
        const lesson = LESSONS.find((l) => l.id === phrase.lessonId);
        if (!lesson || lesson.unitId !== unitFilter) return false;
      }
      if (!q) return true;
      return (
        phrase.en.toLowerCase().includes(q) ||
        phrase.ur.includes(q) ||
        phrase.transliteration.toLowerCase().includes(q) ||
        phrase.arabic.includes(q)
      );
    });
  }, [unitFilter, search, progress.masteredPhrases]);

  const safeCardIdx = filteredPhrases.length === 0 ? 0 : cardIndex % filteredPhrases.length;
  const activeCard = filteredPhrases[safeCardIdx];

  return (
    <div className="mx-auto max-w-5xl px-4 pb-28 pt-5 sm:px-6 lg:pb-12 lg:pt-8 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#17211F]">
            {t.phrasebookTitle}
          </h1>
          <p className="mt-1 text-sm text-[#52635E] tabular-nums">
            {t.phrasebookSubtitle(progress.masteredPhrases.length, PHRASES.length)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl border border-[#E4DFD5] bg-[#EFEBE3] p-1">
            <button
              type="button"
              onClick={() => setMode('list')}
              className={`min-h-[38px] rounded-lg px-4 text-sm font-semibold whitespace-nowrap ${
                mode === 'list' ? 'bg-white text-[#0D6B4F] shadow-xs' : 'text-[#52635E]'
              }`}
            >
              {t.listMode}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('cards');
                setFlipped(false);
                setCardIndex(0);
              }}
              className={`min-h-[38px] rounded-lg px-4 text-sm font-semibold whitespace-nowrap ${
                mode === 'cards' ? 'bg-white text-[#0D6B4F] shadow-xs' : 'text-[#52635E]'
              }`}
            >
              {t.flashcardsMode}
            </button>
          </div>

          <div className="inline-flex rounded-xl border border-[#E4DFD5] bg-[#EFEBE3] p-1">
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
                className={`min-h-[38px] rounded-lg px-3 text-xs font-bold whitespace-nowrap ${
                  progress.language === opt.id
                    ? 'bg-white text-[#0D6B4F] shadow-xs'
                    : 'text-[#52635E]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className={`pointer-events-none absolute top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7A75] ${
              isUrduUI ? 'right-3.5' : 'left-3.5'
            }`}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCardIndex(0);
            }}
            placeholder={t.searchPlaceholder}
            className={`h-11 w-full rounded-xl border border-[#E4DFD5] bg-white text-sm text-[#17211F] placeholder:text-[#83918C] focus:border-[#0D6B4F] focus:outline-none ${
              isUrduUI ? 'pr-10 pl-4' : 'pl-10 pr-4'
            }`}
          />
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {[
            { id: 'all', label: t.filterAll },
            { id: 'mastered', label: t.filterMastered },
            ...UNITS.map((u) => ({
              id: u.id,
              label: isUrduUI ? u.titleUr : u.titleEn.split(' ')[0],
            })),
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setUnitFilter(tab.id);
                setCardIndex(0);
                setFlipped(false);
              }}
              className={`min-h-[40px] rounded-xl px-3.5 text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                unitFilter === tab.id
                  ? 'border-[#0D6B4F] bg-[#0D6B4F] text-white'
                  : 'border-[#E4DFD5] bg-white text-[#52635E] hover:border-[#0D6B4F]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Empty State */}
      {filteredPhrases.length === 0 ? (
        <div className="rounded-3xl border border-[#E4DFD5] bg-white p-10 text-center">
          <p className="text-base font-bold text-[#17211F]">{t.noMatchingTitle}</p>
          <p className="mt-1 text-sm text-[#52635E]">
            {unitFilter === 'mastered' ? t.noMatchingMastered : t.noMatchingSearch}
          </p>
        </div>
      ) : mode === 'cards' && activeCard ? (
        <div className="mx-auto max-w-xl space-y-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#52635E] tabular-nums">
            <span>{t.cardOf(safeCardIdx + 1, filteredPhrases.length)}</span>
            <span>{getPostureLabel(activeCard.postureLabel, progress.appLanguage)}</span>
          </div>

          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            className="flex min-h-[300px] w-full flex-col items-center justify-center rounded-3xl border border-[#E4DFD5] bg-white p-8 text-center transition-transform active:scale-[0.99]"
          >
            <p className="font-arabic text-3xl sm:text-4xl font-bold text-[#17211F]">
              {activeCard.arabic}
            </p>
            <p className="mt-3 text-sm text-[#52635E]" dir="ltr">
              {activeCard.transliteration}
            </p>

            {flipped ? (
              <div className="mt-6 w-full border-t border-[#EFEBE3] pt-5 animate-pop-in">
                <TranslationBlock
                  en={activeCard.en}
                  ur={activeCard.ur}
                  language={progress.language}
                  size="lg"
                  align="center"
                />
              </div>
            ) : (
              <p className="mt-8 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D6B4F]">
                <RotateCw className="h-3.5 w-3.5" />
                {t.tapToReveal}
              </p>
            )}
          </button>

          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setFlipped(false);
                setCardIndex((i) => (i - 1 + filteredPhrases.length) % filteredPhrases.length);
              }}
              className="min-h-[48px] inline-flex items-center gap-1 rounded-xl btn-tactile-surface px-4 text-sm font-semibold"
            >
              <ChevronLeft className="h-4 w-4" />
              {t.prev}
            </button>

            <AudioButton text={activeCard.arabic} label={t.listen} />

            <button
              type="button"
              onClick={() => {
                setFlipped(false);
                setCardIndex((i) => (i + 1) % filteredPhrases.length);
              }}
              className="min-h-[48px] inline-flex items-center gap-1 rounded-xl btn-tactile-surface px-4 text-sm font-semibold"
            >
              {t.next}
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredPhrases.map((phrase) => {
            const mastered = progress.masteredPhrases.includes(phrase.id);
            return (
              <article
                key={phrase.id}
                className="flex flex-col justify-between rounded-3xl border border-[#E4DFD5] bg-white p-5 sm:p-6"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#6B7A75]">
                    <span>{getPostureLabel(phrase.postureLabel, progress.appLanguage)}</span>
                    {mastered && (
                      <span className="inline-flex items-center gap-1 font-semibold text-[#0D6B4F]">
                        <Check className="h-3.5 w-3.5" /> {t.masteredLabel}
                      </span>
                    )}
                  </div>

                  <p className="mt-3 font-arabic text-2xl sm:text-3xl font-bold text-[#17211F] text-right">
                    {phrase.arabic}
                  </p>
                  <p className="mt-1 text-xs font-medium text-[#52635E]" dir="ltr">
                    {phrase.transliteration}
                  </p>

                  <div className="mt-4 border-t border-[#F2EFE8] pt-3.5">
                    <TranslationBlock
                      en={phrase.en}
                      ur={phrase.ur}
                      language={progress.language}
                      size="sm"
                    />
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F2EFE8] pt-3.5">
                  <div className="flex flex-wrap gap-1.5" dir="rtl">
                    {phrase.words.slice(0, 4).map((w, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => playPhraseAudio(w.arabic, { lang: 'ar', slow: true })}
                        className="rounded-lg bg-[#FAF8F4] px-2.5 py-1 text-xs text-[#17211F] hover:bg-[#E8F3EE] hover:text-[#0D6B4F] transition-colors"
                        title={`${w.en} · ${w.ur}`}
                      >
                        <span className="font-arabic text-base">{w.arabic}</span>
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <AudioButton
                      text={phrase.arabic}
                      variant="slow"
                      label={t.slow}
                      className="min-h-[38px] px-3 text-xs"
                    />
                    <AudioButton
                      text={phrase.arabic}
                      variant="subtle"
                      label={t.play}
                      className="min-h-[38px] px-3 text-xs"
                    />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
