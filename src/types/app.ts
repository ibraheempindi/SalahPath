export type LanguageMode = 'en' | 'ur' | 'both';

export type AppLanguage = 'en' | 'ur';

export type ActiveTab = 'learn' | 'review' | 'audio' | 'profile' | 'help';

export type PostureKey = 'standing' | 'bowing' | 'rising' | 'prostrating' | 'sitting' | 'closing';

export interface WordToken {
  arabic: string;
  transliteration: string;
  en: string;
  ur: string;
}

export interface PrayerPhrase {
  id: string;
  lessonId: string;
  arabic: string;
  transliteration: string;
  en: string;
  ur: string;
  posture: PostureKey;
  postureLabel: string;
  words: WordToken[];
  tipEn?: string;
  tipUr?: string;
}

export interface LessonDef {
  id: string;
  unitId: string;
  order: number;
  titleEn: string;
  titleUr: string;
  subtitleEn: string;
  xpReward: number;
  phraseIds: string[];
}

export interface UnitDef {
  id: string;
  order: number;
  titleEn: string;
  titleUr: string;
  descriptionEn: string;
  badgeImage: string;
  lessonIds: string[];
}

export interface UserProgressData {
  xp: number;
  streak: number;
  bestStreak: number;
  lastStudyDate: string; // YYYY-MM-DD or ''
  dailyGoalXp: number;
  todayXp: number;
  todayDate: string; // YYYY-MM-DD or ''
  hearts: number;
  language: LanguageMode; // Prayer translation language
  appLanguage: AppLanguage; // Entire app UI language
  completedLessons: string[];
  masteredPhrases: string[];
  studyDays: string[]; // Recent YYYY-MM-DD dates (bounded)
  updatedAtMs: number;
}

export type QuizStep =
  | {
      kind: 'study';
      id: string;
      phrase: PrayerPhrase;
    }
  | {
      kind: 'listen-choice';
      id: string;
      phrase: PrayerPhrase;
      options: PrayerPhrase[];
    }
  | {
      kind: 'meaning-choice';
      id: string;
      phrase: PrayerPhrase;
      options: PrayerPhrase[];
      promptWord?: WordToken;
    }
  | {
      kind: 'word-builder';
      id: string;
      phrase: PrayerPhrase;
      bank: { id: string; en: string; ur: string; correctIndex: number }[];
      correctOrder: string[];
    }
  | {
      kind: 'pair-match';
      id: string;
      phrases: PrayerPhrase[];
    };

export type SyncStatus = 'local-only' | 'syncing' | 'synced' | 'offline' | 'error';

export interface BackupPayload {
  app: 'SalahPath';
  version: 1;
  exportedAt: string;
  progress: UserProgressData;
}

export type FeedbackCategory = 'bug' | 'improvement' | 'content' | 'other';
export type FeedbackStatus = 'new' | 'reviewed' | 'resolved';

export interface FeedbackEntry {
  id: string;
  ownerId: string;
  category: FeedbackCategory;
  message: string;
  contactEmail: string;
  appLanguage: AppLanguage;
  status: FeedbackStatus;
  createdAtMs: number;
}

export interface LearnerStatsEntry {
  id: string;
  ownerId: string;
  xp: number;
  streak: number;
  completedLessonsCount: number;
  masteredPhrasesCount: number;
  completedLessons: string[];
  lastActiveDate: string;
  language: LanguageMode;
  appLanguage: AppLanguage;
}
