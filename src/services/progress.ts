import { LESSONS, PHRASES } from '../data/curriculum';
import { BackupPayload, LanguageMode, UserProgressData } from '../types/app';

export const LOCAL_STORAGE_KEY = 'salahpath_progress_v1';
export const MAX_HEARTS = 5;

export function getTodayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDaysDiff(a: string, b: string): number {
  if (!a || !b) return 999;
  const da = new Date(`${a}T00:00:00`);
  const db = new Date(`${b}T00:00:00`);
  return Math.round((db.getTime() - da.getTime()) / (1000 * 60 * 60 * 24));
}

export function createInitialProgress(): UserProgressData {
  return {
    xp: 0,
    streak: 0,
    bestStreak: 0,
    lastStudyDate: '',
    dailyGoalXp: 40,
    todayXp: 0,
    todayDate: getTodayKey(),
    hearts: MAX_HEARTS,
    language: 'both',
    appLanguage: 'en',
    completedLessons: [],
    masteredPhrases: [],
    studyDays: [],
    updatedAtMs: Date.now(),
  };
}

const VALID_LESSON_IDS = new Set(LESSONS.map((l) => l.id));
const VALID_PHRASE_IDS = new Set(PHRASES.map((p) => p.id));
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function sanitizeProgress(raw: unknown): UserProgressData {
  const base = createInitialProgress();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Record<string, unknown>;

  const completedLessons = Array.isArray(r.completedLessons)
    ? Array.from(new Set(r.completedLessons.filter((id): id is string => typeof id === 'string' && VALID_LESSON_IDS.has(id)))).slice(0, 50)
    : [];

  const masteredPhrases = Array.isArray(r.masteredPhrases)
    ? Array.from(new Set(r.masteredPhrases.filter((id): id is string => typeof id === 'string' && VALID_PHRASE_IDS.has(id)))).slice(0, 100)
    : [];

  const studyDays = Array.isArray(r.studyDays)
    ? Array.from(new Set(r.studyDays.filter((d): d is string => typeof d === 'string' && DATE_RE.test(d))))
        .sort()
        .slice(-180)
    : [];

  const language: LanguageMode =
    r.language === 'en' || r.language === 'ur' || r.language === 'both' ? r.language : 'both';

  const appLanguage = r.appLanguage === 'ur' ? 'ur' : 'en';

  const today = getTodayKey();
  const lastStudyDate = typeof r.lastStudyDate === 'string' && DATE_RE.test(r.lastStudyDate) ? r.lastStudyDate : '';
  const todayDate = typeof r.todayDate === 'string' && DATE_RE.test(r.todayDate) ? r.todayDate : today;
  const rawTodayXp = typeof r.todayXp === 'number' && Number.isFinite(r.todayXp) ? Math.max(0, Math.min(5000, Math.round(r.todayXp))) : 0;
  const todayXp = todayDate === today ? rawTodayXp : 0;

  let streak = typeof r.streak === 'number' && Number.isFinite(r.streak) ? Math.max(0, Math.min(3650, Math.round(r.streak))) : 0;
  // Reset displayed streak if user missed more than 1 full day
  if (lastStudyDate && getDaysDiff(lastStudyDate, today) > 1) {
    streak = 0;
  }

  const bestStreak = Math.max(
    streak,
    typeof r.bestStreak === 'number' && Number.isFinite(r.bestStreak) ? Math.max(0, Math.min(3650, Math.round(r.bestStreak))) : 0
  );

  const xp = typeof r.xp === 'number' && Number.isFinite(r.xp) ? Math.max(0, Math.min(1000000, Math.round(r.xp))) : 0;
  const dailyGoalXp =
    r.dailyGoalXp === 20 || r.dailyGoalXp === 40 || r.dailyGoalXp === 60 || r.dailyGoalXp === 100
      ? r.dailyGoalXp
      : 40;
  const hearts =
    typeof r.hearts === 'number' && Number.isFinite(r.hearts)
      ? Math.max(1, Math.min(MAX_HEARTS, Math.round(r.hearts)))
      : MAX_HEARTS;

  const updatedAtMs =
    typeof r.updatedAtMs === 'number' && Number.isFinite(r.updatedAtMs) ? r.updatedAtMs : Date.now();

  return {
    xp,
    streak,
    bestStreak,
    lastStudyDate,
    dailyGoalXp,
    todayXp,
    todayDate: today,
    hearts,
    language,
    appLanguage,
    completedLessons,
    masteredPhrases,
    studyDays,
    updatedAtMs,
  };
}

export function loadLocalProgress(): UserProgressData {
  if (typeof window === 'undefined') return createInitialProgress();
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return createInitialProgress();
    return sanitizeProgress(JSON.parse(raw));
  } catch {
    return createInitialProgress();
  }
}

export function saveLocalProgress(progress: UserProgressData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function mergeProgress(local: UserProgressData, cloud: UserProgressData): UserProgressData {
  const today = getTodayKey();
  const completedLessons = Array.from(new Set([...local.completedLessons, ...cloud.completedLessons])).slice(0, 50);
  const masteredPhrases = Array.from(new Set([...local.masteredPhrases, ...cloud.masteredPhrases])).slice(0, 100);
  const studyDays = Array.from(new Set([...local.studyDays, ...cloud.studyDays])).sort().slice(-180);

  const newer = cloud.updatedAtMs >= local.updatedAtMs ? cloud : local;
  const lastStudyDate =
    local.lastStudyDate >= cloud.lastStudyDate ? local.lastStudyDate : cloud.lastStudyDate;

  const localTodayXp = local.todayDate === today ? local.todayXp : 0;
  const cloudTodayXp = cloud.todayDate === today ? cloud.todayXp : 0;

  return sanitizeProgress({
    xp: Math.max(local.xp, cloud.xp),
    streak: Math.max(local.streak, cloud.streak),
    bestStreak: Math.max(local.bestStreak, cloud.bestStreak),
    lastStudyDate,
    dailyGoalXp: newer.dailyGoalXp,
    todayXp: Math.max(localTodayXp, cloudTodayXp),
    todayDate: today,
    hearts: newer.hearts,
    language: newer.language,
    appLanguage: newer.appLanguage,
    completedLessons,
    masteredPhrases,
    studyDays,
    updatedAtMs: Math.max(local.updatedAtMs, cloud.updatedAtMs),
  });
}

export function applyLessonCompletion(
  current: UserProgressData,
  lessonId: string,
  phraseIds: string[],
  xpEarned: number
): UserProgressData {
  const today = getTodayKey();
  const isAlreadyToday = current.lastStudyDate === today;
  const diff = getDaysDiff(current.lastStudyDate, today);

  let nextStreak = current.streak;
  if (isAlreadyToday) {
    nextStreak = Math.max(1, current.streak);
  } else if (diff === 1) {
    nextStreak = current.streak + 1;
  } else {
    nextStreak = 1;
  }

  const nextBest = Math.max(current.bestStreak, nextStreak);
  const completedLessons = Array.from(new Set([...current.completedLessons, lessonId])).slice(0, 50);
  const masteredPhrases = Array.from(new Set([...current.masteredPhrases, ...phraseIds])).slice(0, 100);
  const studyDays = Array.from(new Set([...current.studyDays, today])).sort().slice(-180);
  const prevTodayXp = current.todayDate === today ? current.todayXp : 0;

  return {
    ...current,
    xp: current.xp + xpEarned,
    streak: nextStreak,
    bestStreak: nextBest,
    lastStudyDate: today,
    todayDate: today,
    todayXp: prevTodayXp + xpEarned,
    hearts: Math.min(MAX_HEARTS, current.hearts + 1),
    completedLessons,
    masteredPhrases,
    studyDays,
    updatedAtMs: Date.now(),
  };
}

export function computeOverallStats(progress: UserProgressData) {
  const totalLessons = LESSONS.length;
  const completedLessonsCount = progress.completedLessons.length;
  const remainingLessonsCount = Math.max(0, totalLessons - completedLessonsCount);

  const totalPhrases = PHRASES.length;
  const masteredPhrasesCount = progress.masteredPhrases.length;
  const remainingPhrasesCount = Math.max(0, totalPhrases - masteredPhrasesCount);

  const percentPhrases = totalPhrases === 0 ? 0 : Math.round((masteredPhrasesCount / totalPhrases) * 100);
  const percentLessons = totalLessons === 0 ? 0 : Math.round((completedLessonsCount / totalLessons) * 100);
  const nextLesson = LESSONS.find((l) => !progress.completedLessons.includes(l.id)) || LESSONS[LESSONS.length - 1];

  return {
    totalLessons,
    completedLessonsCount,
    remainingLessonsCount,
    totalPhrases,
    masteredPhrasesCount,
    remainingPhrasesCount,
    percentPhrases,
    percentLessons,
    nextLesson,
  };
}

export function isLessonUnlocked(lessonIndex: number, completedLessons: string[]): boolean {
  if (lessonIndex === 0) return true;
  const prevLesson = LESSONS[lessonIndex - 1];
  return prevLesson ? completedLessons.includes(prevLesson.id) : true;
}

export function buildBackupPayload(progress: UserProgressData): BackupPayload {
  return {
    app: 'SalahPath',
    version: 1,
    exportedAt: new Date().toISOString(),
    progress,
  };
}

export function parseBackupFile(text: string): UserProgressData | null {
  try {
    const parsed = JSON.parse(text) as Record<string, unknown>;
    const candidate = parsed?.progress && typeof parsed.progress === 'object' ? parsed.progress : parsed;
    return sanitizeProgress(candidate);
  } catch {
    return null;
  }
}

export function getLastSevenDays(): { key: string; label: string; isToday: boolean }[] {
  const days: { key: string; label: string; isToday: boolean }[] = [];
  const today = new Date();
  const labels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    days.push({
      key: getTodayKey(d),
      label: labels[d.getDay()],
      isToday: i === 0,
    });
  }
  return days;
}
