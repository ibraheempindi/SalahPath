import { useState } from 'react';
import { BookOpenCheck, FileDown, Headphones, Info, ShieldCheck, Languages } from 'lucide-react';
import { getStrings } from '../data/i18n';
import { AppLanguage } from '../types/app';
import { FeedbackCard } from './FeedbackCard';

interface HelpAboutViewProps {
  appLanguage: AppLanguage;
  userEmail: string | null;
  onSignIn: () => void;
}

export function HelpAboutView({ appLanguage, userEmail, onSignIn }: HelpAboutViewProps) {
  const t = getStrings(appLanguage);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    setPdfError(null);
    try {
      let res = await fetch('/api/intro-guide.pdf', { cache: 'no-store' });
      if (!res.ok) {
        res = await fetch('/SalahPath-Intro-Guide.pdf', { cache: 'no-store' });
      }
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const buffer = await res.arrayBuffer();
      const header = new TextDecoder().decode(buffer.slice(0, 5));
      if (!header.startsWith('%PDF-')) {
        throw new Error('Response is not a valid PDF');
      }
      const blob = new Blob([buffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'SalahPath-Intro-Guide.pdf';
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (err) {
      console.error('PDF download error:', err);
      setPdfError(
        appLanguage === 'ur'
          ? 'PDF ڈاؤن لوڈ نہیں ہو سکی۔ براہ کرم تھوڑی دیر بعد دوبارہ کوشش کریں۔'
          : 'Could not download the PDF right now. Please try again in a moment.'
      );
    } finally {
      setDownloadingPdf(false);
    }
  };

  const sources = [
    {
      Icon: BookOpenCheck,
      title: t.sourceArabicTitle,
      body: t.sourceArabicBody,
      accentBg: 'bg-[#E8F3EE]',
      accentText: 'text-[#0D6B4F]',
    },
    {
      Icon: Languages,
      title: t.sourceTranslationTitle,
      body: t.sourceTranslationBody,
      accentBg: 'bg-[#FEF3C7]',
      accentText: 'text-[#D97706]',
    },
    {
      Icon: Headphones,
      title: t.sourceAudioTitle,
      body: t.sourceAudioBody,
      accentBg: 'bg-[#E8F3EE]',
      accentText: 'text-[#0D6B4F]',
    },
    {
      Icon: ShieldCheck,
      title: t.sourcePrivacyTitle,
      body: t.sourcePrivacyBody,
      accentBg: 'bg-[#F2EFE8]',
      accentText: 'text-[#17211F]',
    },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 pb-28 pt-5 sm:px-6 lg:pb-12 lg:pt-8 space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#17211F]">
          {t.helpPageTitle}
        </h1>
        <p className="text-sm text-[#52635E]">{t.helpPageSubtitle}</p>
      </div>

      {/* Bilingual Intro & Install PDF Guide */}
      <section className="rounded-3xl border border-[#E4DFD5] bg-white p-6 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E8F3EE] text-[#0D6B4F] shrink-0">
              <FileDown className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-bold text-[#17211F]">{t.introGuideTitle}</h2>
              <p className="text-sm text-[#52635E]">{t.introGuideBody}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={downloadingPdf}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl btn-tactile-emerald px-5 text-sm font-bold whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <FileDown className="h-4 w-4 shrink-0" />
            {downloadingPdf
              ? appLanguage === 'ur'
                ? 'ڈاؤن لوڈ ہو رہا ہے...'
                : 'Downloading...'
              : t.introGuideBtn}
          </button>
        </div>
        {pdfError && <p className="text-xs font-medium text-[#991B1B]">{pdfError}</p>}
      </section>

      {/* Private Feedback / Bug Report Form */}
      <FeedbackCard
        appLanguage={appLanguage}
        userEmail={userEmail}
        onSignIn={onSignIn}
      />

      {/* About SalahPath & Sources */}
      <section className="rounded-3xl border border-[#E4DFD5] bg-white p-6 space-y-6">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E8F3EE] text-[#0D6B4F] shrink-0">
            <Info className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-[#17211F]">{t.aboutSectionTitle}</h2>
            <p className="text-sm font-semibold text-[#0D6B4F]">{t.aboutMissionTitle}</p>
            <p className="text-sm text-[#52635E]">{t.aboutMissionBody}</p>
          </div>
        </div>

        <div className="divide-y divide-[#F2EFE8] border-t border-[#F2EFE8]">
          {sources.map(({ Icon, title, body, accentBg, accentText }) => (
            <article key={title} className="flex items-start gap-4 py-5 first:pt-5 last:pb-1">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-xl shrink-0 ${accentBg} ${accentText}`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <div className="space-y-1.5 min-w-0 flex-1">
                <h3 className="text-base font-bold text-[#17211F]">{title}</h3>
                <p className="text-sm text-[#52635E]">{body}</p>
              </div>
            </article>
          ))}
        </div>

        <p className="rounded-2xl bg-[#FAF8F4] border border-[#EFEBE3] p-4 text-xs text-[#52635E]">
          {t.teacherNote}
        </p>
      </section>
    </div>
  );
}
