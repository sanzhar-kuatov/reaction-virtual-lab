import { LANG, LANGS, setLang, tr } from '@/i18n';
import { cx } from './ui';

/** ҚАЗ / РУС switch. Changing the language saves pending work and reloads the page. */
export function LanguageSwitch({ className, dark }: { className?: string; dark?: boolean }) {
  return (
    <div role="group" aria-label={tr("Интерфейс тілі")} className={cx('inline-flex rounded-lg border p-0.5', dark ? 'border-white/30' : 'border-line bg-white', className)} data-testid="lang-switch">
      {LANGS.map((l) => (
        <button
          key={l.value}
          type="button"
          lang={l.value}
          title={l.label}
          aria-pressed={LANG === l.value}
          onClick={() => void setLang(l.value)}
          className={cx(
            'rounded-md px-2 py-1 text-xs font-bold tracking-wide transition-colors',
            LANG === l.value ? (dark ? 'bg-white text-navy' : 'bg-navy text-white') : dark ? 'text-white/80 hover:text-white' : 'text-ink-soft hover:text-navy',
          )}
          data-testid={`lang-${l.value}`}
        >
          {l.short}
          <span className="sr-only"> — {l.label}</span>
        </button>
      ))}
    </div>
  );
}
