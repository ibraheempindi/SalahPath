import { AppLanguage, FeedbackCategory, FeedbackStatus, PostureKey } from '../types/app';

export const POSTURE_LABELS_UR: Record<PostureKey, string> = {
  standing: 'قیام',
  bowing: 'رکوع',
  rising: 'قومہ',
  prostrating: 'سجدہ',
  sitting: 'جلسہ / قعدہ',
  closing: 'سلام',
};

export const POSTURE_PHRASE_UR: Record<string, string> = {
  'Standing (Qiyam)': 'قیام',
  'Opening Supplication': 'دعائے ثناء',
  'Before Recitation': 'قراءت سے پہلے',
  'Al-Fatihah · 1–2': 'سورۃ الفاتحہ · ۱–۲',
  'Al-Fatihah · 3': 'سورۃ الفاتحہ · ۳',
  'Al-Fatihah · 4': 'سورۃ الفاتحہ · ۴',
  'Al-Fatihah · 5': 'سورۃ الفاتحہ · ۵',
  'Al-Fatihah · 6': 'سورۃ الفاتحہ · ۶',
  'Al-Fatihah · 7a': 'سورۃ الفاتحہ · ۷ الف',
  'Al-Fatihah · 7b': 'سورۃ الفاتحہ · ۷ ب',
  'Al-Ikhlas · 1': 'سورۃ الإخلاص · ۱',
  'Al-Ikhlas · 2': 'سورۃ الإخلاص · ۲',
  'Al-Ikhlas · 3': 'سورۃ الإخلاص · ۳',
  'Al-Ikhlas · 4': 'سورۃ الإخلاص · ۴',
  'Bowing (Ruku)': 'رکوع',
  'Rising (Qawmah)': 'قومہ (اٹھتے وقت)',
  'Standing Straight': 'سیدھے کھڑے ہو کر',
  'Prostration (Sujood)': 'سجدہ',
  'Between Prostrations': 'دو سجدوں کے درمیان',
  'Sitting (Tashahhud)': 'تشہد (قعدہ)',
  'Testimony of Faith': 'شہادت',
  'Durood-e-Ibrahim': 'درودِ ابراہیم',
  'Final Supplication': 'آخری دعا',
  'Closing (Salam)': 'اختتام (سلام)',
};

export const LESSON_SUBTITLES_UR: Record<string, string> = {
  'takbeer-sana': 'عظمت اور حمد کے ساتھ نماز شروع کریں',
  'taawwudh-tasmiyah': 'قراءت سے پہلے دل کو تیار کریں',
  'fatihah-1': 'سورۃ الفاتحہ کی پہلی چار آیات',
  'fatihah-2': 'سیدھے راستے کی دعا (آیات ۵ تا ۷)',
  'surah-ikhlas': 'اللہ کی توحید کا خالص بیان',
  ruku: 'رکوع اور قومہ کے اذکار',
  sujood: 'سجدے اور جلسے کی دعائیں',
  'tahiyyat-1': 'قعدہ میں سلامتی اور تحیات',
  'tahiyyat-2': 'تشہد میں گواہی',
  durood: 'نبی کریم ﷺ پر درود و سلام',
  'closing-dua': 'دنیا اور آخرت کی بھلائی کی دعا',
  tasleem: 'سلامتی اور رحمت کے ساتھ نماز مکمل کریں',
};

export const DAY_LABELS_UR: Record<string, string> = {
  Sun: 'اتوار',
  Mon: 'پیر',
  Tue: 'منگل',
  Wed: 'بدھ',
  Thu: 'جمعرات',
  Fri: 'جمعہ',
  Sat: 'ہفتہ',
};

export function getPostureLabel(englishLabel: string, appLanguage: AppLanguage): string {
  if (appLanguage === 'ur') {
    return POSTURE_PHRASE_UR[englishLabel] || englishLabel;
  }
  return englishLabel;
}

export function getDayLabel(shortEn: string, appLanguage: AppLanguage, compact = false): string {
  if (appLanguage === 'ur') {
    const full = DAY_LABELS_UR[shortEn] || shortEn;
    return compact ? full.slice(0, 3) : full;
  }
  return compact ? shortEn.slice(0, 2) : shortEn;
}

export interface UIStrings {
  brand: string;
  navLearn: string;
  navPhrasebook: string;
  navAudio: string;
  navProgress: string;
  navHelp: string;
  practicePrayer: string;
  lessonBtnPrefix: string;
  offlineBanner: string;

  // Hero & Learn Path
  heroKicker: string;
  heroTitleDone: string;
  heroTitleNext: string;
  heroLearnedLine: (mastered: number, total: number, remaining: number) => string;
  overallProgress: (pct: number) => string;
  lessonsCountLine: (done: number, total: number) => string;
  remainingAllDone: string;
  remainingLessons: (count: number) => string;
  startLesson1: string;
  reviewLesson: string;
  continueLearning: string;
  translationLanguage: string;
  langEnglish: string;
  langUrdu: string;
  langBoth: string;
  dailyStreak: string;
  todaysGoal: string;
  dayWord: (count: number) => string;
  unitLabel: (order: number, done: number, total: number) => string;
  completedBadge: string;
  phrasesMeta: (count: number) => string;
  masteredLabel: string;
  readyLabel: string;
  completePrevFirst: (order: number) => string;
  reviewBtn: string;
  startBtn: string;
  dailyGoal: string;
  totalEarned: (xp: number) => string;
  bestStreak: (days: number) => string;
  learningSummary: string;
  phrasesMastered: string;
  phrasesRemaining: string;
  lessonsRemaining: string;
  cloudSyncActive: string;
  syncAcrossDevices: string;
  savingLatest: string;
  savedLocallyTap: string;

  // Lesson Player
  lessonComplete: string;
  xpEarned: string;
  dayStreakShort: string;
  accuracy: string;
  continuePath: string;
  practiceAgain: string;
  closeLesson: string;
  newPhrase: string;
  listenLearnHeading: string;
  listen: string;
  slow: string;
  playSlowly: string;
  playing: string;
  tapWordHint: string;
  listenMatch: string;
  whatPhraseMean: string;
  translationCheck: string;
  selectTranslation: string;
  hearArabic: string;
  buildMeaning: string;
  arrangeWords: string;
  tapTilesPlaceholder: string;
  quickMatch: string;
  tapMatchingPairs: string;
  correctFeedback: string;
  wrongFeedback: string;
  stepOf: (cur: number, total: number) => string;
  finishLesson: string;
  continueBtn: string;
  checkAnswer: string;

  // Phrasebook / Review
  phrasebookTitle: string;
  phrasebookSubtitle: (mastered: number, total: number) => string;
  listMode: string;
  flashcardsMode: string;
  searchPlaceholder: string;
  filterAll: string;
  filterMastered: string;
  noMatchingTitle: string;
  noMatchingMastered: string;
  noMatchingSearch: string;
  cardOf: (cur: number, total: number) => string;
  tapToReveal: string;
  prev: string;
  next: string;
  play: string;

  // Guided Audio
  guidedAudioTitle: string;
  guidedAudioSubtitle: string;
  loop: string;
  completeSequence: string;

  // Progress / Profile / Sync / Settings
  progressTitle: string;
  progressSubtitle: string;
  overallLearned: string;
  remainingLabel: string;
  currentStreak: string;
  totalXpLabel: string;
  lessonsLeft: (n: number) => string;
  todayXpSub: (cur: number, goal: number) => string;
  crossDeviceSync: string;
  crossDeviceSyncDesc: string;
  signedInFallback: string;
  statusSyncing: string;
  statusOffline: string;
  statusRetry: string;
  statusSynced: string;
  syncNow: string;
  signOut: string;
  signInGoogleSync: string;
  localBackupTitle: string;
  localBackupDesc: string;
  exportBackup: string;
  importBackup: string;
  backupDownloaded: string;
  backupBadFile: string;
  backupRestored: string;
  backupImportFail: string;
  weekStreakTitle: string;
  dailyXpGoal: string;
  appLanguageTitle: string;
  appLanguageDesc: string;
  defaultTranslationTitle: string;
  installOnDevice: string;
  addToIphone: string;
  iosModalTitle: string;
  iosModalStep1: string;
  iosModalStep2: string;
  gotIt: string;
  resetLocalProgress: string;
  resetConfirmText: string;
  cancel: string;
  reset: string;
  progressByUnit: string;
  learnedRemainingMeta: (done: number, left: number) => string;

  // Feedback / Contact
  feedbackTitle: string;
  feedbackDesc: string;
  feedbackCategoryLabel: string;
  feedbackCategories: Record<FeedbackCategory, string>;
  feedbackPlaceholder: string;
  feedbackEmailLabel: string;
  feedbackEmailPlaceholder: string;
  feedbackSendBtn: string;
  feedbackSending: string;
  feedbackSentSuccess: string;
  feedbackSignInNote: string;
  feedbackTooShort: string;
  feedbackFailed: string;

  // Help & About / Sources
  helpPageTitle: string;
  helpPageSubtitle: string;
  aboutSectionTitle: string;
  aboutMissionTitle: string;
  aboutMissionBody: string;
  sourceArabicTitle: string;
  sourceArabicBody: string;
  sourceTranslationTitle: string;
  sourceTranslationBody: string;
  sourceAudioTitle: string;
  sourceAudioBody: string;
  sourcePrivacyTitle: string;
  sourcePrivacyBody: string;
  teacherNote: string;
  introGuideTitle: string;
  introGuideBody: string;
  introGuideBtn: string;

  // Owner Analytics
  ownerDashboardTitle: string;
  ownerDashboardDesc: string;
  ownerRefresh: string;
  ownerLearners: string;
  ownerActive7d: string;
  ownerTotalCompletions: string;
  ownerOpenFeedback: string;
  ownerPopularLessons: string;
  ownerLanguageSplit: string;
  ownerFeedbackInbox: string;
  ownerNoFeedback: string;
  ownerNoLearners: string;
  ownerAuthNote: string;
  ownerDelete: string;
  ownerStatusLabels: Record<FeedbackStatus, string>;
  ownerMarkReviewed: string;
  ownerMarkResolved: string;
}

const EN: UIStrings = {
  brand: 'SalahPath',
  navLearn: 'Learn',
  navPhrasebook: 'Phrasebook',
  navAudio: 'Audio',
  navProgress: 'Progress',
  navHelp: 'Help',
  practicePrayer: 'Practice Prayer',
  lessonBtnPrefix: 'Lesson',
  offlineBanner: 'Offline · Saving locally',

  heroKicker: 'Qibla · Makkah al-Mukarramah · English & Urdu',
  heroTitleDone: 'MashaAllah, you completed every lesson',
  heroTitleNext: 'Up next',
  heroLearnedLine: (m, t, r) => `${m} of ${t} phrases learned · ${r} remaining`,
  overallProgress: (pct) => `Overall Progress · ${pct}% complete`,
  lessonsCountLine: (d, t) => `${d} / ${t} lessons`,
  remainingAllDone: 'All 6 units unlocked for review',
  remainingLessons: (c) => `${c} ${c === 1 ? 'lesson' : 'lessons'} left to complete your full Salah`,
  startLesson1: 'Start Lesson 1',
  reviewLesson: 'Review Lesson',
  continueLearning: 'Continue Learning',
  translationLanguage: 'Translation language',
  langEnglish: 'English',
  langUrdu: 'اردو',
  langBoth: 'Both',
  dailyStreak: 'Daily streak',
  todaysGoal: 'Today’s goal',
  dayWord: (c) => (c === 1 ? 'day' : 'days'),
  unitLabel: (o, d, t) => `Unit ${o} · ${d} of ${t} done`,
  completedBadge: 'Completed',
  phrasesMeta: (c) => `${c} ${c === 1 ? 'phrase' : 'phrases'}`,
  masteredLabel: 'Mastered',
  readyLabel: 'Ready',
  completePrevFirst: (o) => `Complete Lesson ${o} first`,
  reviewBtn: 'Review',
  startBtn: 'Start',
  dailyGoal: 'Daily Goal',
  totalEarned: (xp) => `Total earned: ${xp} XP`,
  bestStreak: (d) => `Best streak: ${d} ${d === 1 ? 'day' : 'days'}`,
  learningSummary: 'Learning Summary',
  phrasesMastered: 'Phrases mastered',
  phrasesRemaining: 'Phrases remaining',
  lessonsRemaining: 'Lessons remaining',
  cloudSyncActive: 'Cloud Sync Active',
  syncAcrossDevices: 'Sync Across Devices',
  savingLatest: 'Saving latest progress...',
  savedLocallyTap: 'Saved locally · Tap to sign in',

  lessonComplete: 'Lesson complete',
  xpEarned: 'XP earned',
  dayStreakShort: 'Day streak',
  accuracy: 'Accuracy',
  continuePath: 'Continue Path',
  practiceAgain: 'Practice Again',
  closeLesson: 'Close lesson',
  newPhrase: 'New phrase',
  listenLearnHeading: 'Listen and learn the meaning',
  listen: 'Listen',
  slow: 'Slow',
  playSlowly: 'Play slowly',
  playing: 'Playing...',
  tapWordHint: 'Tap any word to hear its pronunciation',
  listenMatch: 'Listen & match',
  whatPhraseMean: 'What does this prayer phrase mean?',
  translationCheck: 'Translation check',
  selectTranslation: 'Select the correct translation',
  hearArabic: 'Hear Arabic',
  buildMeaning: 'Build the meaning',
  arrangeWords: 'Arrange the words in order',
  tapTilesPlaceholder: 'Tap the tiles below to assemble the translation',
  quickMatch: 'Quick match',
  tapMatchingPairs: 'Tap the matching Arabic and translation pairs',
  correctFeedback: 'MashaAllah, correct!',
  wrongFeedback: 'Not quite — review the meaning:',
  stepOf: (c, t) => `Step ${c} of ${t}`,
  finishLesson: 'Finish Lesson',
  continueBtn: 'Continue',
  checkAnswer: 'Check Answer',

  phrasebookTitle: 'Prayer Phrasebook',
  phrasebookSubtitle: (m, t) => `${m} of ${t} phrases mastered · Tap any phrase or word to hear Arabic audio`,
  listMode: 'List',
  flashcardsMode: 'Flashcards',
  searchPlaceholder: 'Search Arabic, English, or Urdu...',
  filterAll: 'All',
  filterMastered: 'Mastered',
  noMatchingTitle: 'No matching phrases yet',
  noMatchingMastered: 'Complete a lesson on the Learn path to start filling your mastered deck.',
  noMatchingSearch: 'Try clearing your search or choosing another unit.',
  cardOf: (c, t) => `Card ${c} of ${t}`,
  tapToReveal: 'Tap card to reveal translation',
  prev: 'Prev',
  next: 'Next',
  play: 'Play',

  guidedAudioTitle: 'Guided Prayer Audio',
  guidedAudioSubtitle: 'Listen step by step from Takbeer to Salam with synchronized translation.',
  loop: 'Loop',
  completeSequence: 'Complete Salah Sequence',

  progressTitle: 'Progress & Sync',
  progressSubtitle: 'Track your complete Salah journey, switch app language, and sync across devices.',
  overallLearned: 'Overall Learned',
  remainingLabel: 'Remaining',
  currentStreak: 'Current Streak',
  totalXpLabel: 'Total XP',
  lessonsLeft: (n) => `${n} lessons left`,
  todayXpSub: (c, g) => `${c}/${g} today`,
  crossDeviceSync: 'Cross-Device Cloud Sync',
  crossDeviceSyncDesc: 'Sign in with Google to sync streaks, XP, and completed lessons automatically across phones and computers.',
  signedInFallback: 'Signed in',
  statusSyncing: 'Syncing...',
  statusOffline: 'Offline',
  statusRetry: 'Retry needed',
  statusSynced: 'Synced',
  syncNow: 'Sync Now',
  signOut: 'Sign Out',
  signInGoogleSync: 'Sign in with Google to Sync',
  localBackupTitle: 'Local Storage & Backup File',
  localBackupDesc: 'Every completed lesson is saved immediately on this device for offline use. Export a JSON file anytime to store in Google Drive.',
  exportBackup: 'Export Backup',
  importBackup: 'Import Backup',
  backupDownloaded: 'Backup file downloaded.',
  backupBadFile: 'Could not read that file. Choose a SalahPath JSON backup.',
  backupRestored: 'Backup restored and saved.',
  backupImportFail: 'Could not import that file.',
  weekStreakTitle: 'This Week’s Streak',
  dailyXpGoal: 'Daily XP Goal',
  appLanguageTitle: 'App Language',
  appLanguageDesc: 'Changes all menus, buttons, prompts, and screens across SalahPath.',
  defaultTranslationTitle: 'Default Translation Language',
  installOnDevice: 'Install SalahPath on Device',
  addToIphone: 'Add to iPhone Home Screen',
  iosModalTitle: 'Add to Home Screen',
  iosModalStep1: '1. Tap the Share button in Safari.',
  iosModalStep2: '2. Scroll down and select Add to Home Screen.',
  gotIt: 'Got it',
  resetLocalProgress: 'Reset local progress',
  resetConfirmText: 'Reset all XP, streaks, and completed lessons?',
  cancel: 'Cancel',
  reset: 'Reset',
  progressByUnit: 'Progress by Unit',
  learnedRemainingMeta: (d, l) => `${d} learned · ${l} remaining`,

  feedbackTitle: 'Send Feedback or Report a Bug',
  feedbackDesc: 'Spotted a translation typo, audio issue, or have an idea? Send it directly to the creator.',
  feedbackCategoryLabel: 'Topic',
  feedbackCategories: {
    bug: 'Bug',
    improvement: 'Improvement',
    content: 'Translation / Audio',
    other: 'Other',
  },
  feedbackPlaceholder: 'Tell us what happened or what would make SalahPath better...',
  feedbackEmailLabel: 'Your email (optional)',
  feedbackEmailPlaceholder: 'So we can follow up if needed',
  feedbackSendBtn: 'Send Feedback',
  feedbackSending: 'Sending...',
  feedbackSentSuccess: 'JazakAllah Khair! Your message was sent privately to the SalahPath team.',
  feedbackSignInNote: 'Sign in with Google to send a private bug report or suggestion inside the app. Your message goes securely to the app team without sharing any public email addresses.',
  feedbackTooShort: 'Please enter at least 5 characters.',
  feedbackFailed: 'Could not send feedback right now. Please check your connection and try again.',

  helpPageTitle: 'Help, About & Sources',
  helpPageSubtitle: 'Learn where our prayer text, translations, and audio come from, or send private feedback.',
  aboutSectionTitle: 'About SalahPath & Sources',
  aboutMissionTitle: 'Purpose of This App',
  aboutMissionBody: 'SalahPath is built to help Muslims understand every word recited in daily prayer (Salah) step by step through clear translations in English and Urdu, word-by-word breakdowns, guided listening, and steady daily practice.',
  sourceArabicTitle: 'Arabic Prayer Text',
  sourceArabicBody: 'Quranic verses (Surah Al-Fatihah, Surah Al-Ikhlas, and Rabbana atina from Surah Al-Baqarah 2:201) follow standard Uthmani Arabic script with full tashkeel diacritics. Prayer adhkar (Takbeer, Sana, Ruku, Sujood, Tashahhud, Durood-e-Ibrahim, and Tasleem) follow widely accepted authentic prophetic narrations recorded in Sahih al-Bukhari, Sahih Muslim, and major Sunan collections.',
  sourceTranslationTitle: 'English & Urdu Translations',
  sourceTranslationBody: 'English meanings are phrased clearly in alignment with widely trusted translations such as Sahih International and standard authentic prayer guides. Urdu meanings follow classical, easy-to-read South Asian translation traditions (such as Maulana Fateh Muhammad Jalandhari / Mufti Muhammad Shafi tradition for Quranic verses and authentic Hanafi/general Salah manuals). Minor wording variations may exist across reputable translations.',
  sourceAudioTitle: 'Audio Pronunciation',
  sourceAudioBody: 'Recitation audio is generated for calm, pedagogical clarity at both normal and slow learning speeds (with an automatic offline device-speech fallback when disconnected). Because synthesized audio is intended for study and memorization, learners are encouraged to practice Tajweed and makharij with a qualified teacher or local Imam.',
  sourcePrivacyTitle: 'Storage & Privacy',
  sourcePrivacyBody: 'Your progress is stored directly on your device so you can study offline. Optional Google sign-in syncs only your learning progress securely to your private cloud account. Feedback messages are kept strictly private and visible only to the app administrator.',
  teacherNote: 'If you notice a typo in any Arabic vowel, English meaning, or Urdu translation, please send a note using the feedback form above so it can be reviewed and corrected promptly.',
  introGuideTitle: 'Share Intro & Install Guide (PDF)',
  introGuideBody: 'One-page bilingual guide (English & Urdu) with phone install steps and the app link for family & friends.',
  introGuideBtn: 'Download PDF Guide',

  ownerDashboardTitle: 'Owner Insights & Feedback Inbox',
  ownerDashboardDesc: 'Visible only to you. Tracks synced learners and messages sent by testers.',
  ownerRefresh: 'Refresh',
  ownerLearners: 'Synced Learners',
  ownerActive7d: 'Active (7 days)',
  ownerTotalCompletions: 'Lessons Completed',
  ownerOpenFeedback: 'New Messages',
  ownerPopularLessons: 'Most Completed Lessons',
  ownerLanguageSplit: 'Preferred App Language',
  ownerFeedbackInbox: 'Feedback & Bug Reports',
  ownerNoFeedback: 'No feedback submitted yet.',
  ownerNoLearners: 'No synced learners recorded yet.',
  ownerAuthNote: 'Offline-only guests stay private on their own device. Check Firebase Console → Authentication for full account sign-in totals.',
  ownerDelete: 'Delete',
  ownerStatusLabels: {
    new: 'New',
    reviewed: 'Reviewed',
    resolved: 'Resolved',
  },
  ownerMarkReviewed: 'Mark Reviewed',
  ownerMarkResolved: 'Mark Resolved',
};

const UR: UIStrings = {
  brand: 'صلاۃ پاتھ',
  navLearn: 'سیکھیں',
  navPhrasebook: 'الفاظ و جملے',
  navAudio: 'آڈیو',
  navProgress: 'پیش رفت',
  navHelp: 'مدد',
  practicePrayer: 'نماز کی مشق کریں',
  lessonBtnPrefix: 'سبق',
  offlineBanner: 'آف لائن · فون میں محفوظ ہو رہا ہے',

  heroKicker: 'قبلہ · مکہ مکرمہ · انگریزی اور اردو',
  heroTitleDone: 'ماشاءاللہ! آپ نے تمام اسباق مکمل کر لیے',
  heroTitleNext: 'اگلا سبق',
  heroLearnedLine: (m, t, r) => `${t} میں سے ${m} جملے سیکھے · ${r} باقی`,
  overallProgress: (pct) => `مجموعی پیش رفت · ${pct}% مکمل`,
  lessonsCountLine: (d, t) => `${d} / ${t} اسباق`,
  remainingAllDone: 'تمام ۶ حصے دہرائی کے لیے کھلے ہیں',
  remainingLessons: (c) => `مکمل نماز سیکھنے میں ${c} اسباق باقی ہیں`,
  startLesson1: 'سبق ۱ شروع کریں',
  reviewLesson: 'سبق دہرائیں',
  continueLearning: 'سیکھنا جاری رکھیں',
  translationLanguage: 'ترجمے کی زبان',
  langEnglish: 'English',
  langUrdu: 'اردو',
  langBoth: 'دونوں',
  dailyStreak: 'روزانہ سلسلہ',
  todaysGoal: 'آج کا ہدف',
  dayWord: () => 'دن',
  unitLabel: (o, d, t) => `حصہ ${o} · ${t} میں سے ${d} مکمل`,
  completedBadge: 'مکمل',
  phrasesMeta: (c) => `${c} جملے`,
  masteredLabel: 'مہارت حاصل',
  readyLabel: 'تیار',
  completePrevFirst: (o) => `پہلے سبق ${o} مکمل کریں`,
  reviewBtn: 'دہرائیں',
  startBtn: 'شروع کریں',
  dailyGoal: 'روزانہ ہدف',
  totalEarned: (xp) => `کل پوائنٹس: ${xp} XP`,
  bestStreak: (d) => `بہترین سلسلہ: ${d} دن`,
  learningSummary: 'تعلیمی خلاصہ',
  phrasesMastered: 'سیکھے گئے جملے',
  phrasesRemaining: 'باقی جملے',
  lessonsRemaining: 'باقی اسباق',
  cloudSyncActive: 'کلاؤڈ سنک فعال ہے',
  syncAcrossDevices: 'تمام آلات پر محفوظ کریں',
  savingLatest: 'تازہ پیش رفت محفوظ ہو رہی ہے...',
  savedLocallyTap: 'فون میں محفوظ · سائن ان کریں',

  lessonComplete: 'سبق مکمل ہو گیا',
  xpEarned: 'ملنے والے XP',
  dayStreakShort: 'دن کا سلسلہ',
  accuracy: 'درستگی',
  continuePath: 'آگے بڑھیں',
  practiceAgain: 'دوبارہ مشق کریں',
  closeLesson: 'سبق بند کریں',
  newPhrase: 'نیا جملہ',
  listenLearnHeading: 'سنیں اور معنی سمجھیں',
  listen: 'سنیں',
  slow: 'آہستہ',
  playSlowly: 'آہستہ سنیں',
  playing: 'چل رہا ہے...',
  tapWordHint: 'تلفظ سننے کے لیے کسی بھی لفظ پر ٹیپ کریں',
  listenMatch: 'سنیں اور پہچانیں',
  whatPhraseMean: 'نماز کے اس جملے کا کیا مطلب ہے؟',
  translationCheck: 'ترجمے کی آزمائش',
  selectTranslation: 'درست ترجمہ منتخب کریں',
  hearArabic: 'عربی سنیں',
  buildMeaning: 'ترجمہ بنائیں',
  arrangeWords: 'الفاظ کو درست ترتیب میں رکھیں',
  tapTilesPlaceholder: 'ترجمہ بنانے کے لیے نیچے دیے گئے الفاظ پر ٹیپ کریں',
  quickMatch: 'تیز جوڑ ملائیں',
  tapMatchingPairs: 'عربی اور اس کے درست ترجمے کو جوڑیں',
  correctFeedback: 'ماشاءاللہ! بالکل درست',
  wrongFeedback: 'درست نہیں — صحیح معنی دیکھیں:',
  stepOf: (c, t) => `مرحلہ ${c} از ${t}`,
  finishLesson: 'سبق مکمل کریں',
  continueBtn: 'آگے بڑھیں',
  checkAnswer: 'جواب چیک کریں',

  phrasebookTitle: 'نماز کے الفاظ و جملے',
  phrasebookSubtitle: (m, t) => `${t} میں سے ${m} جملے مکمل · عربی تلفظ سننے کے لیے ٹیپ کریں`,
  listMode: 'فہرست',
  flashcardsMode: 'فلیش کارڈز',
  searchPlaceholder: 'عربی، انگریزی یا اردو میں تلاش کریں...',
  filterAll: 'سب',
  filterMastered: 'سیکھے ہوئے',
  noMatchingTitle: 'کوئی مماثل جملہ نہیں ملا',
  noMatchingMastered: 'سیکھے ہوئے جملوں کے لیے پہلے ایک سبق مکمل کریں۔',
  noMatchingSearch: 'تلاش صاف کریں یا دوسرا حصہ منتخب کریں۔',
  cardOf: (c, t) => `کارڈ ${c} از ${t}`,
  tapToReveal: 'ترجمہ دیکھنے کے لیے کارڈ پر ٹیپ کریں',
  prev: 'پچھلا',
  next: 'اگلا',
  play: 'چلائیں',

  guidedAudioTitle: 'رہنمائی کے ساتھ نماز آڈیو',
  guidedAudioSubtitle: 'تکبیر سے سلام تک ہر رکن کی تلاوت ترجمے کے ساتھ سنیں۔',
  loop: 'دہرائیں',
  completeSequence: 'مکمل نماز کی ترتیب',

  progressTitle: 'پیش رفت اور سنک',
  progressSubtitle: 'اپنی نماز سیکھنے کی پیش رفت دیکھیں، زبان بدلیں اور ڈیٹا محفوظ رکھیں۔',
  overallLearned: 'مجموعی مکمل',
  remainingLabel: 'باقی',
  currentStreak: 'موجودہ سلسلہ',
  totalXpLabel: 'کل XP',
  lessonsLeft: (n) => `${n} اسباق باقی`,
  todayXpSub: (c, g) => `آج ${c}/${g}`,
  crossDeviceSync: 'کلاؤڈ سنک (تمام آلات کے لیے)',
  crossDeviceSyncDesc: 'گوگل سے سائن ان کریں تاکہ آپ کی پیش رفت، سلسلہ اور اسباق ہر فون اور کمپیوٹر پر خودکار محفوظ رہیں۔',
  signedInFallback: 'سائن ان',
  statusSyncing: 'سنک ہو رہا ہے...',
  statusOffline: 'آف لائن',
  statusRetry: 'دوبارہ کوشش کریں',
  statusSynced: 'محفوظ شدہ',
  syncNow: 'ابھی سنک کریں',
  signOut: 'سائن آؤٹ',
  signInGoogleSync: 'سنک کے لیے گوگل سے سائن ان کریں',
  localBackupTitle: 'فون اسٹوریج اور بیک اپ فائل',
  localBackupDesc: 'ہر مکمل سبق فوری طور پر اس ڈیوائس میں محفوظ ہوتا ہے تاکہ آف لائن بھی چل سکے۔ آپ JSON بیک اپ فائل کبھی بھی ڈاؤن لوڈ یا امپورٹ کر سکتے ہیں۔',
  exportBackup: 'بیک اپ ڈاؤن لوڈ کریں',
  importBackup: 'بیک اپ لوڈ کریں',
  backupDownloaded: 'بیک اپ فائل ڈاؤن لوڈ ہو گئی۔',
  backupBadFile: 'فائل پڑھی نہیں جا سکی۔ درست SalahPath JSON فائل منتخب کریں۔',
  backupRestored: 'بیک اپ کامیابی سے بحال ہو گیا۔',
  backupImportFail: 'فائل امپورٹ نہیں ہو سکی۔',
  weekStreakTitle: 'اس ہفتے کا سلسلہ',
  dailyXpGoal: 'روزانہ XP ہدف',
  appLanguageTitle: 'ایپ کی زبان',
  appLanguageDesc: 'اس سے ایپ کے تمام مینو، بٹن اور ہدایات انگریزی یا اردو میں بدل جاتی ہیں۔',
  defaultTranslationTitle: 'ترجمے کی بنیادی زبان',
  installOnDevice: 'موبائل میں ایپ انسٹال کریں',
  addToIphone: 'آئی فون ہوم اسکرین پر شامل کریں',
  iosModalTitle: 'ہوم اسکرین پر شامل کریں',
  iosModalStep1: '۱۔ سفاری میں Share بٹن پر ٹیپ کریں۔',
  iosModalStep2: '۲۔ نیچے جا کر Add to Home Screen منتخب کریں۔',
  gotIt: 'سمجھ گیا',
  resetLocalProgress: 'مقامی پیش رفت ری سیٹ کریں',
  resetConfirmText: 'تمام XP، سلسلہ اور مکمل اسباق ختم کر دیں؟',
  cancel: 'منسوخ کریں',
  reset: 'ری سیٹ',
  progressByUnit: 'ہر حصے کی پیش رفت',
  learnedRemainingMeta: (d, l) => `${d} مکمل · ${l} باقی`,

  feedbackTitle: 'رائے دیں یا غلطی کی اطلاع دیں',
  feedbackDesc: 'کوئی ترجمے کی غلطی، آڈیو مسئلہ یا تجویز ہو تو براہ راست ہمیں بھیجیں۔',
  feedbackCategoryLabel: 'موضوع',
  feedbackCategories: {
    bug: 'تکنیکی خرابی',
    improvement: 'تجویز',
    content: 'ترجمہ / آڈیو',
    other: 'دیگر',
  },
  feedbackPlaceholder: 'لکھیں کہ کیا مسئلہ پیش آیا یا کیا بہتری لائی جا سکتی ہے...',
  feedbackEmailLabel: 'آپ کا ای میل (اختیاری)',
  feedbackEmailPlaceholder: 'تاکہ ضرورت پر رابطہ کیا جا سکے',
  feedbackSendBtn: 'پیغام بھیجیں',
  feedbackSending: 'بھیجا جا رہا ہے...',
  feedbackSentSuccess: 'جزاک اللہ خیر! آپ کا پیغام رازداری کے ساتھ صلاۃ پاتھ ٹیم کو موصول ہو گیا ہے۔',
  feedbackSignInNote: 'ایپ کے اندر نجی طور پر رائے یا خرابی کی اطلاع بھیجنے کے لیے گوگل سے سائن ان کریں۔ آپ کا پیغام کسی عوامی ای میل کے بغیر محفوظ طریقے سے ٹیم تک پہنچ جائے گا۔',
  feedbackTooShort: 'براہ کرم کم از کم ۵ حروف لکھیں۔',
  feedbackFailed: 'پیغام بھیجا نہیں جا سکا۔ براہ کرم انٹرنیٹ چیک کر کے دوبارہ کوشش کریں۔',

  helpPageTitle: 'مدد، تعارف اور حوالہ جات',
  helpPageSubtitle: 'عربی متن، تراجم اور آڈیو کے ذرائع جانیں یا نجی طور پر اپنا پیغام بھیجیں۔',
  aboutSectionTitle: 'صلاۃ پاتھ کا تعارف اور ذرائع',
  aboutMissionTitle: 'ایپ کا مقصد',
  aboutMissionBody: 'صلاۃ پاتھ کا مقصد مسلمانوں کو روزانہ کی نماز کے ہر لفظ اور دعا کا مفہوم انگریزی اور اردو میں قدم بہ قدم، لفظ بہ لفظ اور آڈیو رہنمائی کے ساتھ آسانی سے سمجھانا ہے۔',
  sourceArabicTitle: 'عربی متن کا ماخذ',
  sourceArabicBody: 'قرآنی آیات (سورۃ الفاتحہ، سورۃ الإخلاص اور سورۃ البقرۃ کی آیت ۲۰۱ ربنا آتنا) مکمل اعراب کے ساتھ معیاری عثمانی رسم الخط کے مطابق ہیں۔ نماز کے دیگر اذکار (تکبیر، ثناء، رکوع و سجود کی تسبیحات، تشہد، درودِ ابراہیم اور سلام) صحیح بخاری، صحیح مسلم اور مستند کتبِ حدیث کی مشہور و صحیح روایات سے لیے گئے ہیں۔',
  sourceTranslationTitle: 'انگریزی اور اردو تراجم',
  sourceTranslationBody: 'انگریزی مفہوم مستند تراجم جیسے Sahih International اور معروف نماز گائیڈز کی روشنی میں آسان الفاظ میں پیش کیا گیا ہے۔ اردو ترجمہ برصغیر کی مستند اور عام فہم علمی روایت (قرآنی آیات کے لیے مولانا فتح محمد جالندھری و مفتی محمد شفیعؒ کے اسلوب اور مستند نماز کتب) سے ہم آہنگ ہے۔ مختلف مستند تراجم میں معمولی لفظی فرق ہو سکتا ہے۔',
  sourceAudioTitle: 'آڈیو تلفظ کا ذریعہ',
  sourceAudioBody: 'آڈیو تلاوت سیکھنے اور یاد کرنے کی آسانی کے لیے نارمل اور آہستہ رفتار میں تیار کی گئی ہے، اور آف لائن ہونے پر ڈیوائس کی اسپیچ سہولت استعمال ہوتی ہے۔ چونکہ یہ آڈیو مشق کے لیے ہے، اس لیے درست تجوید اور مخارج کے لیے کسی مستند قاری یا امام صاحب سے سیکھنے کی ترغیب دی جاتی ہے۔',
  sourcePrivacyTitle: 'ڈیٹا اسٹوریج اور رازداری',
  sourcePrivacyBody: 'آپ کی پیش رفت آپ کے فون میں محفوظ رہتی ہے تاکہ آف لائن مطالعہ ممکن ہو۔ اختیاری گوگل سائن ان صرف آپ کی سیکھنے کی پیش رفت کو آپ کے نجی کلاؤڈ اکاؤنٹ میں سنک کرتا ہے۔ آپ کے بھیجے گئے پیغامات مکمل طور پر نجی رہتے ہیں اور صرف منتظمِ ایپ انہیں دیکھ سکتے ہیں۔',
  teacherNote: 'اگر آپ کو کسی عربی اعراب، انگریزی مفہوم یا اردو ترجمے میں کوئی غلطی نظر آئے تو براہ کرم اوپر دیے گئے فارم سے اطلاع دیں تاکہ فوری اصلاح کی جا سکے۔',
  introGuideTitle: 'تعارفی اور انسٹال گائیڈ (PDF)',
  introGuideBody: 'خاندان اور دوستوں کے ساتھ شیئر کرنے کے لیے ایک صفحے کی اردو و انگریزی گائیڈ، ایپ لنک اور فون انسٹال طریقہ کے ساتھ۔',
  introGuideBtn: 'PDF گائیڈ ڈاؤن لوڈ کریں',

  ownerDashboardTitle: 'صاحبِ ایپ کے اعداد و شمار اور پیغامات',
  ownerDashboardDesc: 'یہ حصہ صرف آپ کو نظر آتا ہے۔ سنک شدہ صارفین اور پیغامات کی تفصیل یہاں ہے۔',
  ownerRefresh: 'تازہ کریں',
  ownerLearners: 'سنک شدہ صارفین',
  ownerActive7d: 'فعال (۷ دن)',
  ownerTotalCompletions: 'مکمل اسباق',
  ownerOpenFeedback: 'نئے پیغامات',
  ownerPopularLessons: 'سب سے زیادہ پڑھے گئے اسباق',
  ownerLanguageSplit: 'پسندیدہ ایپ زبان',
  ownerFeedbackInbox: 'صارفین کے پیغامات',
  ownerNoFeedback: 'ابھی کوئی پیغام موصول نہیں ہوا۔',
  ownerNoLearners: 'ابھی کوئی سنک شدہ صارف موجود نہیں۔',
  ownerAuthNote: 'صرف آف لائن استعمال کرنے والوں کا ڈیٹا ان کے اپنے فون میں رہتا ہے۔ مکمل اکاؤنٹس کے لیے Firebase Console دیکھیں۔',
  ownerDelete: 'حذف کریں',
  ownerStatusLabels: {
    new: 'نیا',
    reviewed: 'دیکھا گیا',
    resolved: 'حل شدہ',
  },
  ownerMarkReviewed: 'دیکھا گیا کریں',
  ownerMarkResolved: 'حل شدہ کریں',
};

export function getStrings(appLanguage: AppLanguage): UIStrings {
  return appLanguage === 'ur' ? UR : EN;
}
