import { useRef, useState } from 'react';
import {
  Check,
  Cloud,
  Download,
  Flame,
  Globe,
  HardDrive,
  LogOut,
  RefreshCw,
  Smartphone,
  Upload,
} from 'lucide-react';
import { LESSONS, UNITS } from '../data/curriculum';
import { getDayLabel, getStrings } from '../data/i18n';
import { usePWAInstall } from '../hooks/usePWA';
import {
  buildBackupPayload,
  computeOverallStats,
  getLastSevenDays,
  parseBackupFile,
} from '../services/progress';
import { AppLanguage, LanguageMode, SyncStatus, UserProgressData } from '../types/app';
import { OwnerInsightsPanel } from './OwnerInsightsPanel';

interface ProfileSyncViewProps {
  progress: UserProgressData;
  syncStatus: SyncStatus;
  userEmail: string | null;
  userDisplayName: string | null;
  isOwner: boolean;
  syncError: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onForceSync: () => void;
  onUpdateSettings: (
    patch: Partial<Pick<UserProgressData, 'language' | 'appLanguage' | 'dailyGoalXp'>>
  ) => void;
  onImportProgress: (data: UserProgressData) => void;
  onResetProgress: () => void;
}

export function ProfileSyncView({
  progress,
  syncStatus,
  userEmail,
  userDisplayName,
  isOwner,
  syncError,
  onSignIn,
  onSignOut,
  onForceSync,
  onUpdateSettings,
  onImportProgress,
  onResetProgress,
}: ProfileSyncViewProps) {
  const t = getStrings(progress.appLanguage);
  const isUrduUI = progress.appLanguage === 'ur';
  const stats = computeOverallStats(progress);
  const week = getLastSevenDays();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const handleExport = () => {
    const payload = buildBackupPayload(progress);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `salahpath-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupNotice(t.backupDownloaded);
  };

  const handleImport = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseBackupFile(text);
      if (!parsed) {
        setBackupNotice(t.backupBadFile);
        return;
      }
      onImportProgress(parsed);
      setBackupNotice(t.backupRestored);
    } catch {
      setBackupNotice(t.backupImportFail);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 pb-28 pt-5 sm:px-6 lg:pb-12 lg:pt-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#17211F]">
          {t.progressTitle}
        </h1>
        <p className="mt-1 text-sm text-[#52635E]">{t.progressSubtitle}</p>
      </div>

      {/* Top Metrics Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-[#E4DFD5] bg-white p-5">
          <p className="text-xs font-medium text-[#52635E]">{t.overallLearned}</p>
          <p className="mt-1 text-2xl font-bold text-[#0D6B4F] tabular-nums">
            {stats.percentPhrases}%
          </p>
          <p className="text-xs text-[#6B7A75] tabular-nums">
            {stats.masteredPhrasesCount}/{stats.totalPhrases}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E4DFD5] bg-white p-5">
          <p className="text-xs font-medium text-[#52635E]">{t.remainingLabel}</p>
          <p className="mt-1 text-2xl font-bold text-[#17211F] tabular-nums">
            {stats.remainingPhrasesCount}
          </p>
          <p className="text-xs text-[#6B7A75] tabular-nums">
            {t.lessonsLeft(stats.remainingLessonsCount)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E4DFD5] bg-white p-5">
          <p className="text-xs font-medium text-[#52635E]">{t.currentStreak}</p>
          <p className="mt-1 text-2xl font-bold text-[#D97706] tabular-nums">
            {progress.streak}
          </p>
          <p className="text-xs text-[#6B7A75] tabular-nums">
            {t.bestStreak(progress.bestStreak)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E4DFD5] bg-white p-5">
          <p className="text-xs font-medium text-[#52635E]">{t.totalXpLabel}</p>
          <p className="mt-1 text-2xl font-bold text-[#17211F] tabular-nums">{progress.xp}</p>
          <p className="text-xs text-[#6B7A75] tabular-nums">
            {t.todayXpSub(progress.todayXp, progress.dailyGoalXp)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Cloud Sync & Local Storage Card */}
        <section className="rounded-3xl border border-[#E4DFD5] bg-white p-6 space-y-5">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E8F3EE] text-[#0D6B4F] shrink-0">
              <Cloud className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#17211F]">{t.crossDeviceSync}</h2>
              <p className="text-sm text-[#52635E]">{t.crossDeviceSyncDesc}</p>
            </div>
          </div>

          {userEmail ? (
            <div className="space-y-3 rounded-2xl border border-[#E4DFD5] bg-[#FAF8F4] p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#17211F] truncate">
                    {userDisplayName || t.signedInFallback}
                  </p>
                  <p className="text-xs text-[#52635E] truncate" dir="ltr">
                    {userEmail}
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#0D6B4F] whitespace-nowrap">
                  {syncStatus === 'syncing'
                    ? t.statusSyncing
                    : syncStatus === 'offline'
                    ? t.statusOffline
                    : syncStatus === 'error'
                    ? t.statusRetry
                    : t.statusSynced}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={onForceSync}
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-[#E4DFD5] bg-white px-4 text-xs font-bold text-[#0D6B4F] hover:border-[#0D6B4F]"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`}
                  />
                  {t.syncNow}
                </button>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-[#E4DFD5] bg-white px-4 text-xs font-semibold text-[#52635E] hover:text-[#17211F]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  {t.signOut}
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="min-h-[48px] w-full rounded-xl btn-tactile-emerald text-sm font-bold"
            >
              {t.signInGoogleSync}
            </button>
          )}

          {syncError && <p className="text-xs text-[#991B1B]">{syncError}</p>}

          {/* Local Storage & JSON File Backup */}
          <div className="border-t border-[#EFEBE3] pt-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[#17211F]">
              <HardDrive className="h-4 w-4 text-[#52635E]" />
              <span>{t.localBackupTitle}</span>
            </div>
            <p className="text-xs text-[#52635E]">{t.localBackupDesc}</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExport}
                className="min-h-[42px] inline-flex items-center gap-2 rounded-xl btn-tactile-surface px-4 text-xs font-bold"
              >
                <Download className="h-4 w-4 text-[#0D6B4F]" />
                {t.exportBackup}
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[42px] inline-flex items-center gap-2 rounded-xl btn-tactile-surface px-4 text-xs font-bold"
              >
                <Upload className="h-4 w-4 text-[#0D6B4F]" />
                {t.importBackup}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                className="hidden"
                onChange={(e) => handleImport(e.target.files?.[0])}
              />
            </div>
            {backupNotice && <p className="text-xs font-medium text-[#0D6B4F]">{backupNotice}</p>}
          </div>
        </section>

        {/* Preferences, App Language, Streak Calendar & Install */}
        <section className="rounded-3xl border border-[#E4DFD5] bg-white p-6 space-y-6">
          {/* App Interface Language (English / Urdu) */}
          <div>
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-[#0D6B4F]" />
              <p className="text-sm font-bold text-[#17211F]">{t.appLanguageTitle}</p>
            </div>
            <p className="mt-1 text-xs text-[#52635E]">{t.appLanguageDesc}</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'en', label: 'English' },
                  { id: 'ur', label: 'اردو' },
                ] as { id: AppLanguage; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateSettings({ appLanguage: opt.id })}
                  className={`min-h-[44px] rounded-xl text-sm font-bold border transition-colors ${
                    progress.appLanguage === opt.id
                      ? 'border-[#0D6B4F] bg-[#0D6B4F] text-white'
                      : 'border-[#E4DFD5] bg-[#FAF8F4] text-[#17211F] hover:border-[#0D6B4F]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* 7-Day Activity */}
          <div className="border-t border-[#EFEBE3] pt-5">
            <div className="flex items-center gap-2">
              <Flame className="h-5 w-5 text-[#D97706]" />
              <h2 className="text-base font-bold text-[#17211F]">{t.weekStreakTitle}</h2>
            </div>
            <div className="mt-4 grid grid-cols-7 gap-2">
              {week.map((day) => {
                const studied = progress.studyDays.includes(day.key);
                return (
                  <div key={day.key} className="flex flex-col items-center gap-1.5">
                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-xl text-xs font-bold ${
                        studied
                          ? 'bg-[#D97706] text-white'
                          : day.isToday
                          ? 'border-2 border-[#D97706] text-[#D97706]'
                          : 'bg-[#FAF8F4] text-[#83918C]'
                      }`}
                    >
                      {studied ? (
                        <Check className="h-4 w-4 stroke-[2.5]" />
                      ) : (
                        getDayLabel(day.label, progress.appLanguage, true)[0]
                      )}
                    </div>
                    <span className="text-[11px] text-[#52635E]">
                      {getDayLabel(day.label, progress.appLanguage, true)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Daily Goal Picker */}
          <div className="border-t border-[#EFEBE3] pt-5">
            <p className="text-sm font-bold text-[#17211F]">{t.dailyXpGoal}</p>
            <div className="mt-3 grid grid-cols-4 gap-2">
              {[20, 40, 60, 100].map((goal) => (
                <button
                  key={goal}
                  type="button"
                  onClick={() => onUpdateSettings({ dailyGoalXp: goal })}
                  className={`min-h-[44px] rounded-xl text-xs font-bold tabular-nums border transition-colors ${
                    progress.dailyGoalXp === goal
                      ? 'border-[#0D6B4F] bg-[#0D6B4F] text-white'
                      : 'border-[#E4DFD5] bg-[#FAF8F4] text-[#17211F] hover:border-[#0D6B4F]'
                  }`}
                >
                  {goal} XP
                </button>
              ))}
            </div>
          </div>

          {/* Default Prayer Translation Language */}
          <div className="border-t border-[#EFEBE3] pt-5">
            <p className="text-sm font-bold text-[#17211F]">{t.defaultTranslationTitle}</p>
            <div className="mt-3 grid grid-cols-3 gap-2">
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
                  onClick={() => onUpdateSettings({ language: opt.id })}
                  className={`min-h-[44px] rounded-xl text-sm font-semibold border transition-colors ${
                    progress.language === opt.id
                      ? 'border-[#0D6B4F] bg-[#0D6B4F] text-white'
                      : 'border-[#E4DFD5] bg-[#FAF8F4] text-[#17211F] hover:border-[#0D6B4F]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Install Mobile App (PWA) */}
          {!isInstalled && (isInstallable || isIOS) && (
            <div className="border-t border-[#EFEBE3] pt-5">
              <button
                type="button"
                onClick={() => {
                  if (isInstallable) {
                    install();
                  } else {
                    setShowIOSGuide(true);
                  }
                }}
                className="min-h-[46px] w-full inline-flex items-center justify-center gap-2 rounded-xl btn-tactile-surface text-sm font-bold"
              >
                <Smartphone className="h-4 w-4 text-[#0D6B4F]" />
                {isInstallable ? t.installOnDevice : t.addToIphone}
              </button>
            </div>
          )}

          {/* Reset Progress */}
          <div className="border-t border-[#EFEBE3] pt-5">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="text-xs font-semibold text-[#991B1B] hover:underline"
              >
                {t.resetLocalProgress}
              </button>
            ) : (
              <div className="flex items-center justify-between gap-3 rounded-xl bg-[#FEF2F2] p-3">
                <span className="text-xs font-medium text-[#991B1B]">{t.resetConfirmText}</span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-[#52635E]"
                  >
                    {t.cancel}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetProgress();
                      setConfirmReset(false);
                    }}
                    className="rounded-lg bg-[#DC2626] px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    {t.reset}
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Owner-only Usage Analytics & Feedback Inbox */}
      {isOwner && <OwnerInsightsPanel appLanguage={progress.appLanguage} />}

      {/* Unit-by-Unit Progress Breakdown */}
      <section className="rounded-3xl border border-[#E4DFD5] bg-white p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#17211F]">{t.progressByUnit}</h2>
          <span className="text-xs font-semibold text-[#52635E] tabular-nums">
            {t.learnedRemainingMeta(stats.completedLessonsCount, stats.remainingLessonsCount)}
          </span>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {UNITS.map((unit) => {
            const unitLessons = LESSONS.filter((l) => l.unitId === unit.id);
            const doneCount = unitLessons.filter((l) =>
              progress.completedLessons.includes(l.id)
            ).length;
            const pct = Math.round((doneCount / unitLessons.length) * 100);
            return (
              <div key={unit.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-[#17211F]">
                    {isUrduUI ? unit.titleUr : unit.titleEn}
                  </span>
                  <span className="text-xs font-bold text-[#0D6B4F] tabular-nums">
                    {doneCount}/{unitLessons.length}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#EFEBE3]">
                  <div
                    className="h-full rounded-full bg-[#0D6B4F] transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6">
            <h3 className="text-lg font-bold text-[#17211F]">{t.iosModalTitle}</h3>
            <p className="mt-2 text-sm text-[#52635E]">
              {t.iosModalStep1}
              <br />
              {t.iosModalStep2}
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 min-h-[44px] w-full rounded-xl btn-tactile-emerald text-sm font-bold"
            >
              {t.gotIt}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
