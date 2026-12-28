import { useState } from 'react';
import { Loader2, Turtle, Volume2 } from 'lucide-react';
import { playPhraseAudio } from '../services/audio';

interface AudioButtonProps {
  text: string;
  lang?: 'ar' | 'en' | 'ur';
  variant?: 'primary' | 'subtle' | 'slow';
  label?: string;
  className?: string;
  onStart?: () => void;
  onEnd?: () => void;
}

export function AudioButton({
  text,
  lang = 'ar',
  variant = 'primary',
  label,
  className = '',
  onStart,
  onEnd,
}: AudioButtonProps) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'playing'>('idle');
  const isSlow = variant === 'slow';

  const handleClick = async () => {
    if (status === 'loading') return;
    setStatus('loading');
    onStart?.();
    try {
      const playPromise = playPhraseAudio(text, { lang, slow: isSlow });
      // Transition cleanly from loading to playing while audio runs
      const t = window.setTimeout(() => {
        setStatus((prev) => (prev === 'loading' ? 'playing' : prev));
      }, 280);
      await playPromise;
      window.clearTimeout(t);
    } finally {
      setStatus('idle');
      onEnd?.();
    }
  };

  if (variant === 'subtle') {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-label={label || 'Play audio'}
        className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#E4DFD5] bg-white px-3 text-sm font-medium text-[#0D6B4F] transition-colors hover:border-[#0D6B4F] hover:bg-[#E8F3EE] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D6B4F] whitespace-nowrap shrink-0 ${className}`}
      >
        {status === 'loading' ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Volume2 className={`h-4 w-4 ${status === 'playing' ? 'scale-110' : ''}`} />
        )}
        {label ? <span>{label}</span> : null}
      </button>
    );
  }

  if (variant === 'slow') {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-label={label || 'Play slowly'}
        className={`min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#E4DFD5] bg-[#FAF8F4] px-4 text-sm font-semibold text-[#52635E] transition-colors hover:border-[#0D6B4F] hover:text-[#0D6B4F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D6B4F] whitespace-nowrap shrink-0 ${className}`}
      >
        {status === 'loading' ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Turtle className="h-4 w-4" />
        )}
        <span>{label || 'Slow'}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={label || 'Listen'}
      className={`min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl btn-tactile-emerald px-5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D6B4F] whitespace-nowrap shrink-0 ${className}`}
    >
      {status === 'loading' ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Volume2 className="h-5 w-5" />
      )}
      <span>{label || (status === 'playing' ? 'Playing...' : 'Listen')}</span>
    </button>
  );
}
