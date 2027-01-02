import { Check, Cloud, Flame, Lock, Play, Star } from 'lucide-react';
import { HERO_IMAGE, LESSONS, UNITS } from '../data/curriculum';
import { getDayLabel, getStrings, LESSON_SUBTITLES_UR } from '../data/i18n';
import {
  computeOverallStats,
  getLastSevenDays,
  isLessonUnlocked,
} from '../services/progress';
import { LanguageMode, SyncStatus, UserProgressData } from '../types/app';

interface LearnPathViewProps {
  progress: UserProgressData;
  syncStatus: SyncStatus;
  userEmail: string | null;
  onStartLesson: (lessonId: string) => void;
  onChangeLanguage: (mode: LanguageMode) => void;
  onOpenSync: () => void;
}

export function LearnPathView({
  progress,
  syncStatus,
  userEmail,
  onStartLesson,
  onChangeLanguage,
  onOpenSync,
}: LearnPathViewProps) {
  const t = getStrings(progress.appLanguage);
  const isUrduUI = progress.appLanguage === 'ur';
  const stats = computeOverallStats(progress);
  const week = getLastSevenDays();
  const dailyPct = Math.min(100, Math.round((progress.todayXp / progress.dailyGoalXp) * 100));
  const ringCircumference = 2 * Math.PI * 26;
  const ringOffset = ringCircumference * (1 - dailyPct / 100);

  const nextLessonTitle = isUrduUI ? stats.nextLesson.titleUr : stats.nextLesson.titleEn;

  return (
    <div className="mx-auto max-w-6xl px-4 pb-28 pt-4 sm:px-6 lg:pb-12 lg:pt-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        {/* Main Path Column */}
        <div className="space-y-6">
          {/* Holy Kaaba (Qibla) Makkah Hero + Overall Progress Bar */}
          <section className="relative overflow-hidden rounded-3xl border border-[#E4DFD5] bg-[#0D3327]">
            <div className="relative min-h-[240px] sm:min-h-[268px]">
              <img
                src={HERO_IMAGE}
                alt="The Holy Kaaba (Qibla) in Al-Masjid al-Haram, Makkah at dawn"
                referrerPolicy="no-referrer"
                className="absolute inset-0 h-full w-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#071F17]/95 via-[#071F17]/65 to-[#071F17]/20" />

              <div className="relative flex flex-col justify-between min-h-[250px] sm:min-h-[280px] p-6 sm:p-8 text-white">
                <div className={`max-w-xl ${isUrduUI ? 'space-y-3' : 'space-y-1.5'}`}>
                  <p className="text-xs font-medium text-[#FDE68A]">{t.heroKicker}</p>
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-balance">
                    {stats.completedLessonsCount === stats.totalLessons
                      ? t.heroTitleDone
                      : `${t.heroTitleNext}: ${nextLessonTitle}`}
                  </h1>
                  <p className="text-sm text-white/90">
                    {t.heroLearnedLine(
                      stats.masteredPhrasesCount,
                      stats.totalPhrases,
                      stats.remainingPhrasesCount
                    )}
                  </p>
                </div>

                {/* Overall Full-Picture Progress Bar */}
                <div className="mt-6 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-white/95">
                    <span className="tabular-nums">{t.overallProgress(stats.percentPhrases)}</span>
                    <span className="tabular-nums text-[#FDE68A]">
                      {t.lessonsCountLine(stats.completedLessonsCount, stats.totalLessons)}
                    </span>
                  </div>
                  <div
                    className="h-3 w-full overflow-hidden rounded-full bg-white/25"
                    role="progressbar"
                    aria-valuenow={stats.percentPhrases}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={t.overallProgress(stats.percentPhrases)}
                  >
                    <div
                      className="h-full rounded-full bg-[#F59E0B] transition-all duration-500 ease-out"
                      style={{
                        width: `${Math.max(
                          stats.percentPhrases,
                          stats.masteredPhrasesCount > 0 ? 4 : 0
                        )}%`,
                      }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <span className="text-xs text-white/85 tabular-nums">
                      {stats.remainingLessonsCount === 0
                        ? t.remainingAllDone
                        : t.remainingLessons(stats.remainingLessonsCount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onStartLesson(stats.nextLesson.id)}
                      className="min-h-[44px] inline-flex items-center gap-2 rounded-xl btn-tactile-saffron px-5 text-sm font-bold whitespace-nowrap shrink-0"
                    >
                      <Play className="h-4 w-4 fill-current" />
                      <span>
                        {stats.completedLessonsCount === 0
                          ? t.startLesson1
                          : stats.completedLessonsCount === stats.totalLessons
                          ? t.reviewLesson
                          : t.continueLearning}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Translation Language Segmented Switch */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-semibold text-[#17211F]">{t.translationLanguage}</span>
            <div
              className="inline-flex items-center gap-1 rounded-xl border border-[#E4DFD5] bg-[#EFEBE3] p-1"
              role="group"
              aria-label={t.translationLanguage}
            >
              {(
                [
                  { id: 'en', label: t.langEnglish },
                  { id: 'ur', label: t.langUrdu },
                  { id: 'both', label: t.langBoth },
                ] as { id: LanguageMode; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeLanguage(opt.id)}
                  className={`min-h-[38px] rounded-lg px-4 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    progress.language === opt.id
                      ? 'bg-white text-[#0D6B4F] shadow-xs'
                      : 'text-[#52635E] hover:text-[#17211F]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Mobile Daily Goal & Streak Compact Row */}
          <div className="grid grid-cols-2 gap-3 lg:hidden">
            <div className="flex items-center gap-3 rounded-2xl border border-[#E4DFD5] bg-white p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#D97706] shrink-0">
                <Flame className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-lg font-bold text-[#17211F] tabular-nums leading-tight">
                  {progress.streak} {t.dayWord(progress.streak)}
                </p>
                <p className="text-xs text-[#52635E] truncate">{t.dailyStreak}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-2xl border border-[#E4DFD5] bg-white p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F3EE] text-[#0D6B4F] shrink-0">
                <Star className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-lg font-bold text-[#17211F] tabular-nums leading-tight">
                  {progress.todayXp}/{progress.dailyGoalXp} XP
                </p>
                <p className="text-xs text-[#52635E] truncate">{t.todaysGoal}</p>
              </div>
            </div>
          </div>

          {/* Stepped Units & Gamified Learning Path */}
          <div className="space-y-6">
            {UNITS.map((unit) => {
              const unitLessons = LESSONS.filter((l) => l.unitId === unit.id);
              const unitCompletedCount = unitLessons.filter((l) =>
                progress.completedLessons.includes(l.id)
              ).length;
              const unitDone = unitCompletedCount === unitLessons.length;
              const unitPct = Math.round((unitCompletedCount / unitLessons.length) * 100);

              return (
                <section
                  key={unit.id}
                  className="overflow-hidden rounded-3xl border border-[#E4DFD5] bg-white"
                >
                  {/* Unit Header */}
                  <div className="flex items-center gap-4 border-b border-[#EFEBE3] p-5 sm:p-6">
                    <div className="h-14 w-14 overflow-hidden rounded-2xl border border-[#E4DFD5] bg-[#FAF8F4] shrink-0">
                      <img
                        src={unit.badgeImage}
                        alt={unit.titleEn}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-medium text-[#52635E] tabular-nums">
                          {t.unitLabel(unit.order, unitCompletedCount, unitLessons.length)}
                        </p>
                        {unitDone && (
                          <span className="text-xs font-semibold text-[#0D6B4F] inline-flex items-center gap-1 whitespace-nowrap">
                            <Check className="h-3.5 w-3.5" /> {t.completedBadge}
                          </span>
                        )}
                      </div>
                      <h2 className="mt-0.5 text-lg font-bold text-[#17211F] truncate">
                        {isUrduUI ? unit.titleUr : unit.titleEn}
                      </h2>
                      {!isUrduUI && (progress.language === 'ur' || progress.language === 'both') && (
                        <p className="font-urdu text-sm text-[#0D6B4F] leading-relaxed">
                          {unit.titleUr}
                        </p>
                      )}
                      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EFEBE3]">
                        <div
                          className="h-full rounded-full bg-[#0D6B4F] transition-all duration-300"
                          style={{ width: `${unitPct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Stepped Lesson Nodes */}
                  <div className="divide-y divide-[#F2EFE8]">
                    {unitLessons.map((lesson) => {
                      const globalIdx = LESSONS.findIndex((l) => l.id === lesson.id);
                      const completed = progress.completedLessons.includes(lesson.id);
                      const unlocked = isLessonUnlocked(globalIdx, progress.completedLessons);
                      const isCurrent = unlocked && !completed;

                      return (
                        <button
                          key={lesson.id}
                          type="button"
                          disabled={!unlocked}
                          onClick={() => onStartLesson(lesson.id)}
                          className={`group flex w-full items-center gap-4 px-5 py-4 sm:px-6 transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#0D6B4F] ${
                            isUrduUI ? 'text-right' : 'text-left'
                          } ${
                            !unlocked
                              ? 'cursor-not-allowed opacity-60 bg-[#FAF8F4]/60'
                              : isCurrent
                              ? 'bg-[#F4FAF7] hover:bg-[#E8F3EE]'
                              : 'hover:bg-[#FAF8F4]'
                          }`}
                        >
                          {/* Step Node Circle */}
                          <div
                            className={`flex h-12 w-12 items-center justify-center rounded-2xl shrink-0 font-bold text-sm tabular-nums transition-transform group-hover:scale-105 ${
                              completed
                                ? 'bg-[#0D6B4F] text-white'
                                : isCurrent
                                ? 'bg-[#D97706] text-white shadow-[0_3px_0_#A35704]'
                                : 'border border-[#DDD6C9] bg-[#FAF8F4] text-[#83918C]'
                            }`}
                          >
                            {completed ? (
                              <Check className="h-5 w-5 stroke-[2.5]" />
                            ) : !unlocked ? (
                              <Lock className="h-4 w-4" />
                            ) : (
                              lesson.order
                            )}
                          </div>

                          {/* Lesson Details */}
                          <div className={`min-w-0 flex-1 ${isUrduUI ? 'space-y-1.5 py-0.5' : 'space-y-0.5'}`}>
                            <div className="flex flex-wrap items-baseline gap-x-2">
                              <span className="text-base font-bold text-[#17211F]">
                                {isUrduUI ? lesson.titleUr : lesson.titleEn}
                              </span>
                              {!isUrduUI &&
                                (progress.language === 'ur' || progress.language === 'both') && (
                                  <span className="font-urdu text-sm text-[#0D6B4F]">
                                    {lesson.titleUr}
                                  </span>
                                )}
                            </div>
                            <p className="text-sm text-[#52635E]">
                              {isUrduUI
                                ? LESSON_SUBTITLES_UR[lesson.id] || lesson.subtitleEn
                                : lesson.subtitleEn}
                            </p>
                            <p className="text-xs text-[#6B7A75] tabular-nums">
                              {t.phrasesMeta(lesson.phraseIds.length)}
                              <span className="mx-1.5" aria-hidden="true">·</span>
                              +{lesson.xpReward} XP
                              <span className="mx-1.5" aria-hidden="true">·</span>
                              {completed
                                ? t.masteredLabel
                                : isCurrent
                                ? t.readyLabel
                                : t.completePrevFirst(lesson.order - 1)}
                            </p>
                          </div>

                          {/* Right Action */}
                          {unlocked && (
                            <span
                              className={`min-h-[40px] inline-flex items-center justify-center rounded-xl px-4 text-xs font-bold whitespace-nowrap shrink-0 ${
                                isCurrent
                                  ? 'btn-tactile-emerald'
                                  : 'border border-[#E4DFD5] bg-white text-[#0D6B4F] group-hover:border-[#0D6B4F]'
                              }`}
                            >
                              {completed ? t.reviewBtn : t.startBtn}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        </div>

        {/* Desktop Right Sidebar — Daily Goal, Streak Calendar, Sync Status */}
        <aside className="hidden lg:block space-y-5 lg:sticky lg:top-24">
          {/* Daily Goal Ring Card */}
          <div className="rounded-3xl border border-[#E4DFD5] bg-white p-6">
            <div className="flex items-center gap-4">
              <div className="relative h-16 w-16 shrink-0">
                <svg className="h-16 w-16 -rotate-90" viewBox="0 0 64 64">
                  <circle cx="32" cy="32" r="26" fill="none" stroke="#EFEBE3" strokeWidth="6" />
                  <circle
                    cx="32"
                    cy="32"
                    r="26"
                    fill="none"
                    stroke="#0D6B4F"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    className="transition-all duration-500"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center text-xs font-bold text-[#0D6B4F] tabular-nums">
                  {dailyPct}%
                </div>
              </div>
              <div>
                <h3 className="text-base font-bold text-[#17211F]">{t.dailyGoal}</h3>
                <p className="text-sm text-[#52635E] tabular-nums">
                  {progress.todayXp} / {progress.dailyGoalXp} XP
                </p>
                <p className="mt-0.5 text-xs text-[#6B7A75] tabular-nums">
                  {t.totalEarned(progress.xp)}
                </p>
              </div>
            </div>
          </div>

          {/* 7-Day Streak Calendar Card */}
          <div className="rounded-3xl border border-[#E4DFD5] bg-white p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Flame className="h-5 w-5 text-[#D97706]" />
                <h3 className="text-base font-bold text-[#17211F]">{t.dailyStreak}</h3>
              </div>
              <span className="text-lg font-bold text-[#D97706] tabular-nums">
                {progress.streak} {t.dayWord(progress.streak)}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#52635E] tabular-nums">
              {t.bestStreak(progress.bestStreak)}
            </p>
            <div className="mt-4 grid grid-cols-7 gap-1.5">
              {week.map((day) => {
                const studied = progress.studyDays.includes(day.key);
                return (
                  <div key={day.key} className="flex flex-col items-center gap-1.5">
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold ${
                        studied
                          ? 'bg-[#D97706] text-white'
                          : day.isToday
                          ? 'border border-[#D97706] text-[#D97706]'
                          : 'bg-[#FAF8F4] text-[#83918C]'
                      }`}
                    >
                      {studied ? (
                        <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                      ) : (
                        getDayLabel(day.label, progress.appLanguage, true)[0]
                      )}
                    </div>
                    <span className="text-[11px] text-[#6B7A75]">
                      {getDayLabel(day.label, progress.appLanguage, true)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Full Picture Remaining Summary */}
          <div className="rounded-3xl border border-[#E4DFD5] bg-white p-6">
            <h3 className="text-base font-bold text-[#17211F]">{t.learningSummary}</h3>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between border-b border-[#F2EFE8] pb-2.5">
                <span className="text-[#52635E]">{t.phrasesMastered}</span>
                <span className="font-bold text-[#0D6B4F] tabular-nums">
                  {stats.masteredPhrasesCount} / {stats.totalPhrases}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-[#F2EFE8] pb-2.5">
                <span className="text-[#52635E]">{t.phrasesRemaining}</span>
                <span className="font-bold text-[#17211F] tabular-nums">
                  {stats.remainingPhrasesCount}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#52635E]">{t.lessonsRemaining}</span>
                <span className="font-bold text-[#17211F] tabular-nums">
                  {stats.remainingLessonsCount}
                </span>
              </div>
            </div>
          </div>

          {/* Cloud Sync Quick Entry */}
          <button
            type="button"
            onClick={onOpenSync}
            className={`flex w-full items-center gap-3 rounded-3xl border border-[#E4DFD5] bg-white p-5 transition-colors hover:border-[#0D6B4F] ${
              isUrduUI ? 'text-right' : 'text-left'
            }`}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F3EE] text-[#0D6B4F] shrink-0">
              <Cloud className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-[#17211F]">
                {userEmail ? t.cloudSyncActive : t.syncAcrossDevices}
              </p>
              <p className="text-xs text-[#52635E] truncate">
                {userEmail
                  ? syncStatus === 'syncing'
                    ? t.savingLatest
                    : userEmail
                  : t.savedLocallyTap}
              </p>
            </div>
          </button>
        </aside>
      </div>
    </div>
  );
}
