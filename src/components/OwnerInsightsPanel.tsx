import { useCallback, useEffect, useMemo, useState } from 'react';
import { BarChart3, Check, RefreshCw, Trash2 } from 'lucide-react';
import { LESSONS } from '../data/curriculum';
import { getStrings } from '../data/i18n';
import {
  deleteFeedbackReport,
  fetchOwnerInsights,
  updateFeedbackStatus,
} from '../services/feedbackAndStats';
import { getDaysDiff, getTodayKey } from '../services/progress';
import {
  AppLanguage,
  FeedbackEntry,
  FeedbackStatus,
  LearnerStatsEntry,
} from '../types/app';

interface OwnerInsightsPanelProps {
  appLanguage: AppLanguage;
}

export function OwnerInsightsPanel({ appLanguage }: OwnerInsightsPanelProps) {
  const t = getStrings(appLanguage);
  const [learners, setLearners] = useState<LearnerStatsEntry[]>([]);
  const [feedback, setFeedback] = useState<FeedbackEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchOwnerInsights();
      setLearners(data.learners);
      setFeedback(data.feedback);
    } catch (err) {
      console.error('Owner insights error:', err);
      setError('Could not load owner insights right now.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const metrics = useMemo(() => {
    const today = getTodayKey();
    const active7d = learners.filter(
      (l) => l.lastActiveDate && getDaysDiff(l.lastActiveDate, today) <= 7
    ).length;
    const totalCompletions = learners.reduce((acc, l) => acc + l.completedLessonsCount, 0);
    const openFeedback = feedback.filter((f) => f.status === 'new').length;
    const enUsers = learners.filter((l) => l.appLanguage === 'en').length;
    const urUsers = learners.filter((l) => l.appLanguage === 'ur').length;

    const lessonCounts = new Map<string, number>();
    for (const l of learners) {
      for (const id of l.completedLessons) {
        lessonCounts.set(id, (lessonCounts.get(id) || 0) + 1);
      }
    }
    const popularLessons = LESSONS.map((lesson) => ({
      id: lesson.id,
      title: appLanguage === 'ur' ? lesson.titleUr : lesson.titleEn,
      count: lessonCounts.get(lesson.id) || 0,
    }))
      .filter((x) => x.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    return {
      totalLearners: learners.length,
      active7d,
      totalCompletions,
      openFeedback,
      enUsers,
      urUsers,
      popularLessons,
    };
  }, [learners, feedback, appLanguage]);

  const handleStatusChange = async (id: string, nextStatus: FeedbackStatus) => {
    await updateFeedbackStatus(id, nextStatus);
    setFeedback((prev) => prev.map((f) => (f.id === id ? { ...f, status: nextStatus } : f)));
  };

  const handleDelete = async (id: string) => {
    await deleteFeedbackReport(id);
    setFeedback((prev) => prev.filter((f) => f.id !== id));
  };

  return (
    <section className="rounded-3xl border border-[#0D6B4F]/30 bg-white p-6 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E8F3EE] text-[#0D6B4F] shrink-0">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#17211F]">{t.ownerDashboardTitle}</h2>
            <p className="text-sm text-[#52635E]">{t.ownerDashboardDesc}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-[#E4DFD5] bg-[#FAF8F4] px-4 text-xs font-bold text-[#0D6B4F] hover:border-[#0D6B4F]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          {t.ownerRefresh}
        </button>
      </div>

      {error && <p className="text-xs font-medium text-[#991B1B]">{error}</p>}

      {/* Summary KPI Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl bg-[#FAF8F4] p-4">
          <p className="text-xs text-[#52635E]">{t.ownerLearners}</p>
          <p className="mt-1 text-2xl font-bold text-[#17211F] tabular-nums">
            {metrics.totalLearners}
          </p>
        </div>
        <div className="rounded-2xl bg-[#FAF8F4] p-4">
          <p className="text-xs text-[#52635E]">{t.ownerActive7d}</p>
          <p className="mt-1 text-2xl font-bold text-[#0D6B4F] tabular-nums">
            {metrics.active7d}
          </p>
        </div>
        <div className="rounded-2xl bg-[#FAF8F4] p-4">
          <p className="text-xs text-[#52635E]">{t.ownerTotalCompletions}</p>
          <p className="mt-1 text-2xl font-bold text-[#17211F] tabular-nums">
            {metrics.totalCompletions}
          </p>
        </div>
        <div className="rounded-2xl bg-[#FEF3C7]/60 p-4">
          <p className="text-xs text-[#92400E]">{t.ownerOpenFeedback}</p>
          <p className="mt-1 text-2xl font-bold text-[#B45309] tabular-nums">
            {metrics.openFeedback}
          </p>
        </div>
      </div>

      {/* Popular Lessons & App Language Split */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="space-y-2.5">
          <h3 className="text-sm font-bold text-[#17211F]">{t.ownerPopularLessons}</h3>
          {metrics.popularLessons.length === 0 ? (
            <p className="text-xs text-[#6B7A75]">{t.ownerNoLearners}</p>
          ) : (
            <div className="space-y-2">
              {metrics.popularLessons.map((item) => (
                <div key={item.id} className="flex items-center justify-between text-sm border-b border-[#F2EFE8] pb-2">
                  <span className="text-[#17211F] truncate">{item.title}</span>
                  <span className="font-bold text-[#0D6B4F] tabular-nums shrink-0">{item.count}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-2.5">
          <h3 className="text-sm font-bold text-[#17211F]">{t.ownerLanguageSplit}</h3>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-[#E4DFD5] p-4">
              <p className="text-xs text-[#52635E]">English</p>
              <p className="mt-1 text-xl font-bold text-[#17211F] tabular-nums">{metrics.enUsers}</p>
            </div>
            <div className="rounded-2xl border border-[#E4DFD5] p-4">
              <p className="text-xs text-[#52635E]">اردو</p>
              <p className="mt-1 text-xl font-bold text-[#0D6B4F] tabular-nums">{metrics.urUsers}</p>
            </div>
          </div>
          <p className="text-xs text-[#6B7A75] leading-relaxed">{t.ownerAuthNote}</p>
        </div>
      </div>

      {/* Feedback Inbox */}
      <div className="border-t border-[#EFEBE3] pt-5 space-y-3">
        <h3 className="text-sm font-bold text-[#17211F]">{t.ownerFeedbackInbox}</h3>
        {feedback.length === 0 ? (
          <p className="text-sm text-[#6B7A75]">{t.ownerNoFeedback}</p>
        ) : (
          <div className="space-y-3">
            {feedback.map((entry) => (
              <article
                key={entry.id}
                className="rounded-2xl border border-[#E4DFD5] bg-[#FAF8F4] p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#52635E]">
                  <span>
                    {t.feedbackCategories[entry.category]}
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    {t.ownerStatusLabels[entry.status]}
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {new Date(entry.createdAtMs).toLocaleDateString()}
                    </span>
                  </span>
                  {entry.contactEmail && (
                    <span className="font-medium text-[#0D6B4F]" dir="ltr">
                      {entry.contactEmail}
                    </span>
                  )}
                </div>
                <p className="text-sm text-[#17211F] whitespace-pre-wrap">{entry.message}</p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {entry.status === 'new' && (
                    <button
                      type="button"
                      onClick={() => handleStatusChange(entry.id, 'reviewed')}
                      className="min-h-[34px] rounded-lg border border-[#E4DFD5] bg-white px-3 text-xs font-semibold text-[#17211F] hover:border-[#0D6B4F]"
                    >
                      {t.ownerMarkReviewed}
                    </button>
                  )}
                  {entry.status !== 'resolved' && (
                    <button
                      type="button"
                      onClick={() => handleStatusChange(entry.id, 'resolved')}
                      className="min-h-[34px] inline-flex items-center gap-1 rounded-lg bg-[#0D6B4F] px-3 text-xs font-semibold text-white"
                    >
                      <Check className="h-3.5 w-3.5" />
                      {t.ownerMarkResolved}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(entry.id)}
                    className="min-h-[34px] inline-flex items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-[#991B1B] hover:bg-[#FEF2F2] ml-auto"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {t.ownerDelete}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
