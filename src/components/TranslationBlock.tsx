import { LanguageMode } from '../types/app';

interface TranslationBlockProps {
  en: string;
  ur: string;
  language: LanguageMode;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  align?: 'left' | 'center';
}

export function TranslationBlock({
  en,
  ur,
  language,
  size = 'md',
  className = '',
  align = 'left',
}: TranslationBlockProps) {
  const enClass =
    size === 'lg'
      ? 'text-lg sm:text-xl font-semibold text-[#17211F] leading-snug'
      : size === 'sm'
      ? 'text-sm text-[#17211F] leading-snug'
      : 'text-base font-medium text-[#17211F] leading-relaxed';

  const urClass =
    size === 'lg'
      ? 'font-urdu text-xl sm:text-2xl text-[#0D6B4F]'
      : size === 'sm'
      ? 'font-urdu text-base text-[#0D6B4F]'
      : 'font-urdu text-lg sm:text-xl text-[#0D6B4F]';

  const alignClass = align === 'center' ? 'text-center' : 'text-left';

  return (
    <div className={`space-y-1.5 ${alignClass} ${className}`}>
      {(language === 'en' || language === 'both') && <p className={enClass}>{en}</p>}
      {(language === 'ur' || language === 'both') && (
        <p className={urClass} style={{ textAlign: align === 'center' ? 'center' : 'right' }}>
          {ur}
        </p>
      )}
    </div>
  );
}
