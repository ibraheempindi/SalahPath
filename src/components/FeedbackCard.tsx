import { useState } from 'react';
import { CheckCircle2, MessageSquare } from 'lucide-react';
import { getStrings } from '../data/i18n';
import { submitFeedbackReport } from '../services/feedbackAndStats';
import { AppLanguage, FeedbackCategory } from '../types/app';

interface FeedbackCardProps {
  appLanguage: AppLanguage;
  userEmail: string | null;
  onSignIn: () => void;
}

export function FeedbackCard({ appLanguage, userEmail, onSignIn }: FeedbackCardProps) {
  const t = getStrings(appLanguage);
  const [category, setCategory] = useState<FeedbackCategory>('bug');
  const [message, setMessage] = useState('');
  const [contactEmail, setContactEmail] = useState(userEmail || '');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const categories: FeedbackCategory[] = ['bug', 'improvement', 'content', 'other'];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSent(false);

    if (message.trim().length < 5) {
      setError(t.feedbackTooShort);
      return;
    }

    setSubmitting(true);
    try {
      await submitFeedbackReport({
        category,
        message,
        contactEmail: contactEmail || userEmail || '',
        appLanguage,
      });
      setSent(true);
      setMessage('');
    } catch (err) {
      console.error('Feedback submit error:', err);
      setError(t.feedbackFailed);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="rounded-3xl border border-[#E4DFD5] bg-white p-6 space-y-5">
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FEF3C7] text-[#D97706] shrink-0">
          <MessageSquare className="h-5 w-5" />
        </div>
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-[#17211F]">{t.feedbackTitle}</h2>
          <p className="text-sm text-[#52635E]">{t.feedbackDesc}</p>
        </div>
      </div>

      {!userEmail ? (
        <div className="space-y-4 rounded-2xl border border-[#E4DFD5] bg-[#FAF8F4] p-5">
          <p className="text-sm text-[#52635E]">{t.feedbackSignInNote}</p>
          <button
            type="button"
            onClick={onSignIn}
            className="min-h-[46px] rounded-xl btn-tactile-emerald px-5 text-sm font-bold"
          >
            {t.signInGoogleSync}
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#52635E]">{t.feedbackCategoryLabel}</p>
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`min-h-[40px] rounded-xl border px-4 py-1 text-xs font-semibold transition-colors ${
                    category === cat
                      ? 'border-[#0D6B4F] bg-[#0D6B4F] text-white'
                      : 'border-[#E4DFD5] bg-[#FAF8F4] text-[#52635E] hover:border-[#0D6B4F]'
                  }`}
                >
                  {t.feedbackCategories[cat]}
                </button>
              ))}
            </div>
          </div>

          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={1000}
            rows={4}
            placeholder={t.feedbackPlaceholder}
            className="w-full rounded-2xl border border-[#E4DFD5] bg-[#FAF8F4] p-4 text-sm text-[#17211F] placeholder:text-[#83918C] focus:border-[#0D6B4F] focus:bg-white focus:outline-none"
          />

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#52635E]">
              {t.feedbackEmailLabel}
            </label>
            <input
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              maxLength={160}
              placeholder={t.feedbackEmailPlaceholder}
              dir="ltr"
              className="h-11 w-full rounded-xl border border-[#E4DFD5] bg-[#FAF8F4] px-3.5 text-sm text-[#17211F] placeholder:text-[#83918C] focus:border-[#0D6B4F] focus:bg-white focus:outline-none"
            />
          </div>

          {error && <p className="text-xs font-medium text-[#991B1B]">{error}</p>}
          {sent && (
            <div className="flex items-center gap-2 rounded-xl bg-[#E8F3EE] px-4 py-3 text-xs font-semibold text-[#0D6B4F]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{t.feedbackSentSuccess}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="min-h-[46px] rounded-xl btn-tactile-emerald px-6 text-sm font-bold disabled:opacity-50"
          >
            {submitting ? t.feedbackSending : t.feedbackSendBtn}
          </button>
        </form>
      )}
    </section>
  );
}
