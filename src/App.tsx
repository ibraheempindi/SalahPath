/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  BookOpen,
  Compass,
  Flame,
  Headphones,
  Heart,
  HelpCircle,
  User as UserIcon,
  WifiOff,
} from 'lucide-react';
import { AudioCompanionView } from './components/AudioCompanionView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HelpAboutView } from './components/HelpAboutView';
import { LearnPathView } from './components/LearnPathView';
import { LessonPlayer } from './components/LessonPlayer';
import { ProfileSyncView } from './components/ProfileSyncView';
import { ReviewView } from './components/ReviewView';
import { getPhrasesForLesson } from './data/curriculum';
import { getStrings } from './data/i18n';
import { useOnlineStatus } from './hooks/usePWA';
import { prefetchAudioQueue } from './services/audio';
import { fetchCloudProgress, saveCloudProgress } from './services/cloudSync';
import { checkIsAppOwner } from './services/feedbackAndStats';
import { auth, googleProvider } from './services/firebase';
import {
  applyLessonCompletion,
  computeOverallStats,
  createInitialProgress,
  loadLocalProgress,
  mergeProgress,
  saveLocalProgress,
} from './services/progress';
import {
  ActiveTab,
  AppLanguage,
  LanguageMode,
  SyncStatus,
  UserProgressData,
} from './types/app';

function SalahPathApp() {
  const isOnline = useOnlineStatus();
  const [activeTab, setActiveTab] = useState<ActiveTab>('learn');
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [progress, setProgress] = useState<UserProgressData>(() => loadLocalProgress());

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local-only');
  const [syncError, setSyncError] = useState<string | null>(null);

  const saveTimerRef = useRef<number | null>(null);
  const progressRef = useRef(progress);
  progressRef.current = progress;

  const t = getStrings(progress.appLanguage);
  const isUrduUI = progress.appLanguage === 'ur';

  // Keep <html dir & lang> synced with App Language setting
  useEffect(() => {
    document.documentElement.lang = isUrduUI ? 'ur' : 'en';
    document.documentElement.dir = isUrduUI ? 'rtl' : 'ltr';
  }, [isUrduUI]);

  // Persist locally on every change immediately (offline-first)
  useEffect(() => {
    saveLocalProgress(progress);
  }, [progress]);

  // Debounced cloud sync whenever signed in
  const scheduleCloudSave = useCallback((uid: string, nextData: UserProgressData) => {
    if (!navigator.onLine) {
      setSyncStatus('offline');
      return;
    }
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
    }
    setSyncStatus('syncing');
    saveTimerRef.current = window.setTimeout(async () => {
      try {
        await saveCloudProgress(uid, nextData);
        setSyncStatus('synced');
        setSyncError(null);
      } catch (err) {
        console.error('Cloud save failed:', err);
        setSyncStatus('error');
        setSyncError(
          progressRef.current.appLanguage === 'ur'
            ? 'پیش رفت فون میں محفوظ ہے۔ انٹرنیٹ ملنے پر کلاؤڈ سنک دوبارہ ہوگا۔'
            : 'Progress saved on this device. Cloud sync will retry when connected.'
        );
      }
    }, 1000);
  }, []);

  // Auth listener + initial merge from Firestore
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      setAuthReady(true);

      if (!user) {
        setIsOwner(false);
        setSyncStatus('local-only');
        return;
      }

      if (!navigator.onLine) {
        setIsOwner(false);
        setSyncStatus('offline');
        return;
      }

      checkIsAppOwner().then((ok) => setIsOwner(ok)).catch(() => setIsOwner(false));
      setSyncStatus('syncing');
      try {
        const cloud = await fetchCloudProgress(user.uid);
        if (cloud) {
          const merged = mergeProgress(progressRef.current, cloud);
          setProgress(merged);
          saveLocalProgress(merged);
          await saveCloudProgress(user.uid, merged);
        } else {
          await saveCloudProgress(user.uid, progressRef.current);
        }
        setSyncStatus('synced');
        setSyncError(null);
      } catch (err) {
        console.error('Initial cloud sync failed:', err);
        setSyncStatus('error');
        setSyncError('Signed in, but could not sync right now. Local progress is safe.');
      }
    });

    return () => {
      unsubscribe();
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, []);

  const updateProgress = useCallback(
    (updater: (prev: UserProgressData) => UserProgressData) => {
      setProgress((prev) => {
        const next = updater(prev);
        if (authUser && authReady) {
          scheduleCloudSave(authUser.uid, next);
        }
        return next;
      });
    },
    [authUser, authReady, scheduleCloudSave]
  );

  const handleLessonComplete = useCallback(
    (lessonId: string, phraseIds: string[], xpEarned: number) => {
      updateProgress((prev) => applyLessonCompletion(prev, lessonId, phraseIds, xpEarned));
    },
    [updateProgress]
  );

  const handleLoseHeart = useCallback(() => {
    updateProgress((prev) => ({
      ...prev,
      hearts: Math.max(1, prev.hearts - 1),
      updatedAtMs: Date.now(),
    }));
  }, [updateProgress]);

  const handleChangeLanguage = useCallback(
    (mode: LanguageMode) => {
      updateProgress((prev) => ({ ...prev, language: mode, updatedAtMs: Date.now() }));
    },
    [updateProgress]
  );

  const handleChangeAppLanguage = useCallback(
    (mode: AppLanguage) => {
      updateProgress((prev) => ({ ...prev, appLanguage: mode, updatedAtMs: Date.now() }));
    },
    [updateProgress]
  );

  const handleSignIn = async () => {
    setSyncError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error('Google sign-in error:', err);
      setSyncError('Sign-in was cancelled or blocked. Your local progress remains saved.');
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setSyncError(null);
    } catch (err) {
      console.error('Sign-out error:', err);
    }
  };

  const handleForceSync = async () => {
    if (!authUser) return;
    setSyncStatus('syncing');
    setSyncError(null);
    try {
      const cloud = await fetchCloudProgress(authUser.uid);
      const merged = cloud ? mergeProgress(progress, cloud) : progress;
      setProgress(merged);
      await saveCloudProgress(authUser.uid, merged);
      setSyncStatus('synced');
    } catch (err) {
      console.error('Manual sync error:', err);
      setSyncStatus('error');
      setSyncError('Sync failed. Please check your connection and try again.');
    }
  };

  const handleImportProgress = (imported: UserProgressData) => {
    updateProgress((prev) => mergeProgress(prev, imported));
  };

  const handleResetProgress = () => {
    const fresh = createInitialProgress();
    fresh.appLanguage = progress.appLanguage;
    setProgress(fresh);
    saveLocalProgress(fresh);
    if (authUser) {
      scheduleCloudSave(authUser.uid, fresh);
    }
  };

  const stats = computeOverallStats(progress);

  // Warm the next unlocked lesson's compressed MP3 audio gently in the background
  useEffect(() => {
    if (!isOnline || activeLessonId) return;
    const nextLessonId = stats.nextLesson.id;
    let cancelPrefetch: (() => void) | undefined;
    const timer = window.setTimeout(() => {
      const phrases = getPhrasesForLesson(nextLessonId);
      cancelPrefetch = prefetchAudioQueue(
        phrases.map((p) => ({ text: p.arabic, lang: 'ar' as const, slow: false })),
        2
      );
    }, 1200);
    return () => {
      window.clearTimeout(timer);
      cancelPrefetch?.();
    };
  }, [isOnline, activeLessonId, stats.nextLesson.id]);

  const navItems: { id: ActiveTab; label: string; Icon: typeof Compass }[] = [
    { id: 'learn', label: t.navLearn, Icon: Compass },
    { id: 'review', label: t.navPhrasebook, Icon: BookOpen },
    { id: 'audio', label: t.navAudio, Icon: Headphones },
    { id: 'profile', label: t.navProgress, Icon: UserIcon },
    { id: 'help', label: t.navHelp, Icon: HelpCircle },
  ];

  return (
    <div
      className={`min-h-dvh bg-[#FAF8F4] text-[#17211F] flex flex-col ${
        isUrduUI ? 'app-urdu' : ''
      }`}
    >
      {/* Top Bar — clean 3-zone desktop header / compact 52px mobile header */}
      <header className="sticky top-0 z-30 border-b border-[#E4DFD5] bg-white/95 backdrop-blur-md pt-safe">
        <div className="mx-auto flex h-[54px] lg:h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('learn')}
            className="text-lg font-extrabold tracking-tight text-[#0D6B4F] whitespace-nowrap shrink-0"
          >
            {t.brand}
          </button>

          {/* Zone 2: Desktop Single-Line Navigation Links */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-semibold">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === item.id
                    ? 'border-[#0D6B4F] text-[#0D6B4F]'
                    : 'border-transparent text-[#52635E] hover:text-[#17211F]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Primary Action + Quick App Language Toggle */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleChangeAppLanguage(isUrduUI ? 'en' : 'ur')}
              className="min-h-[36px] rounded-lg border border-[#E4DFD5] bg-[#FAF8F4] px-2.5 text-xs font-bold text-[#0D6B4F] hover:border-[#0D6B4F] whitespace-nowrap shrink-0"
              aria-label="Switch app language"
            >
              {isUrduUI ? 'EN' : 'اردو'}
            </button>

            <div className="flex items-center gap-2.5 text-sm font-bold tabular-nums lg:hidden">
              <span className="inline-flex items-center gap-1 text-[#D97706]">
                <Flame className="h-4 w-4" />
                {progress.streak}
              </span>
              <span className="inline-flex items-center gap-1 text-[#DC2626]">
                <Heart className="h-4 w-4 fill-[#DC2626]" />
                {progress.hearts}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setActiveLessonId(stats.nextLesson.id)}
              className="hidden lg:inline-flex min-h-[40px] items-center rounded-xl btn-tactile-emerald px-5 text-xs font-bold whitespace-nowrap shrink-0"
            >
              {stats.completedLessonsCount === stats.totalLessons
                ? t.practicePrayer
                : `${t.lessonBtnPrefix} ${stats.nextLesson.order}`}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {activeTab === 'learn' && (
          <LearnPathView
            progress={progress}
            syncStatus={syncStatus}
            userEmail={authUser?.email || null}
            onStartLesson={(id) => setActiveLessonId(id)}
            onChangeLanguage={handleChangeLanguage}
            onOpenSync={() => setActiveTab('profile')}
          />
        )}

        {activeTab === 'review' && (
          <ReviewView progress={progress} onChangeLanguage={handleChangeLanguage} />
        )}

        {activeTab === 'audio' && (
          <AudioCompanionView
            language={progress.language}
            appLanguage={progress.appLanguage}
            onChangeLanguage={handleChangeLanguage}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileSyncView
            progress={progress}
            syncStatus={syncStatus}
            userEmail={authUser?.email || null}
            userDisplayName={authUser?.displayName || null}
            isOwner={isOwner}
            syncError={syncError}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onForceSync={handleForceSync}
            onUpdateSettings={(patch) =>
              updateProgress((prev) => ({ ...prev, ...patch, updatedAtMs: Date.now() }))
            }
            onImportProgress={handleImportProgress}
            onResetProgress={handleResetProgress}
          />
        )}

        {activeTab === 'help' && (
          <HelpAboutView
            appLanguage={progress.appLanguage}
            userEmail={authUser?.email || null}
            onSignIn={handleSignIn}
          />
        )}
      </main>

      {/* Mobile Offline Notice */}
      {!isOnline && (
        <div className="fixed bottom-20 left-1/2 z-40 -translate-x-1/2 inline-flex items-center gap-2 rounded-xl bg-[#17211F] px-4 py-2 text-xs font-semibold text-white shadow-md whitespace-nowrap">
          <WifiOff className="h-3.5 w-3.5 text-[#FDE68A]" />
          {t.offlineBanner}
        </div>
      )}

      {/* Mobile Fixed Bottom Navigation (68px height -> generous space for Urdu labels, < 15% of viewport) */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#E4DFD5] bg-white/95 backdrop-blur-md lg:hidden pb-safe"
        aria-label="Primary navigation"
      >
        <div className={`grid ${isUrduUI ? 'h-[70px]' : 'h-16'} grid-cols-5 items-center`}>
          {navItems.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex h-full min-h-[44px] flex-col items-center justify-center px-1 transition-colors ${
                  isUrduUI ? 'gap-0.5 pt-1 pb-1' : 'gap-1'
                } ${active ? 'text-[#0D6B4F]' : 'text-[#6B7A75]'}`}
              >
                <Icon className={`h-5 w-5 shrink-0 ${active ? 'stroke-[2.5]' : 'stroke-[1.9]'}`} />
                <span
                  className={`font-semibold tracking-tight whitespace-nowrap ${
                    isUrduUI ? 'text-[10px] leading-[1.85]' : 'text-[11px]'
                  }`}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Full-Screen Interactive Lesson Modal */}
      {activeLessonId && (
        <LessonPlayer
          lessonId={activeLessonId}
          language={progress.language}
          appLanguage={progress.appLanguage}
          hearts={progress.hearts}
          streak={progress.streak}
          onExit={() => setActiveLessonId(null)}
          onComplete={handleLessonComplete}
          onLoseHeart={handleLoseHeart}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SalahPathApp />
    </ErrorBoundary>
  );
}
