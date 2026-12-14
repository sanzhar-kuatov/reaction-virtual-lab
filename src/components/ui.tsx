import { X } from 'lucide-react';
import { createContext, forwardRef, useCallback, useContext, useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactNode, type TextareaHTMLAttributes, type InputHTMLAttributes } from 'react';
import { tr } from '@/i18n';

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');
export { cx };

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'teal';
const variants: Record<Variant, string> = {
  primary: 'bg-navy text-white hover:bg-navy-700 disabled:bg-navy-200',
  teal: 'bg-teal text-white hover:bg-teal-600 disabled:bg-teal-100 disabled:text-teal-700/50',
  secondary: 'bg-white text-navy border border-line hover:border-navy-200 hover:bg-navy-50 disabled:text-slate-400',
  ghost: 'text-navy hover:bg-navy-50 disabled:text-slate-400',
  danger: 'bg-red-700 text-white hover:bg-red-800 disabled:bg-red-200',
};

export const Button = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' | 'lg'; icon?: ReactNode }>(
  function Button({ variant = 'primary', size = 'md', icon, className, children, type = 'button', ...rest }, ref) {
    const sizes = { sm: 'min-h-8 px-3 py-1 text-sm gap-1.5', md: 'min-h-10 px-4 py-1.5 text-[15px] gap-2', lg: 'min-h-12 px-6 py-2 text-base gap-2.5' };
    return (
      <button
        ref={ref}
        type={type}
        className={cx('inline-flex items-center justify-center rounded-lg font-semibold transition-colors disabled:cursor-not-allowed text-center leading-tight', variants[variant], sizes[size], className)}
        {...rest}
      >
        {icon}
        {children}
      </button>
    );
  },
);

export function Card({ className, children, ...rest }: { className?: string; children: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cx('card', className)} {...rest}>
      {children}
    </div>
  );
}

export function Chip({ children, color = '#0B2545', soft, className }: { children: ReactNode; color?: string; soft?: string; className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold', className)} style={{ color, background: soft ?? `${color}14` }}>
      {children}
    </span>
  );
}

const LEVEL_COLORS = { A: ['#15803D', '#ECF8F0'], B: ['#B45309', '#FEF6E7'], C: ['#B91C1C', '#FDECEC'] } as const;
export function LevelChip({ level }: { level: 'A' | 'B' | 'C' }) {
  const [c, s] = LEVEL_COLORS[level];
  const label = { A: tr("Жеңіл"), B: tr("Орташа"), C: tr("Күрделі") }[level];
  return (
    <Chip color={c} soft={s}>
      {level} · {label}
    </Chip>
  );
}

export function SimBadge({ className }: { className?: string }) {
  return (
    <span title={tr("Бұл — виртуалды модельдің иллюстрациялық мәндері, нақты зертхана өлшемі емес.")} className={cx('inline-flex items-center gap-1 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-600', className)}>
      {tr("Модельдік деректер")}
    </span>
  );
}

export function Field({ label, hint, children, htmlFor }: { label: ReactNode; hint?: ReactNode; children: ReactNode; htmlFor?: string }) {
  return (
    <div>
      <label className="label" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {hint && <p className="hint mt-1">{hint}</p>}
    </div>
  );
}

export function TextArea({ label, hint, className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: ReactNode; hint?: ReactNode }) {
  const id = useId();
  return (
    <Field label={label} hint={hint} htmlFor={rest.id ?? id}>
      <textarea id={rest.id ?? id} rows={3} className={cx('input resize-y', className)} {...rest} />
    </Field>
  );
}

export function TextInput({ label, hint, className, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: ReactNode; hint?: ReactNode }) {
  const id = useId();
  return (
    <Field label={label} hint={hint} htmlFor={rest.id ?? id}>
      <input id={rest.id ?? id} className={cx('input', className)} {...rest} />
    </Field>
  );
}

export function EmptyState({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-card border border-dashed border-navy-200 bg-white/60 px-6 py-12 text-center">
      {icon && <div className="mb-3 text-navy-400">{icon}</div>}
      <h3 className="text-lg font-semibold">{title}</h3>
      {text && <p className="mt-1 max-w-md text-sm text-ink-soft">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Dialog({ open, onClose, title, children, footer, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const node = ref.current;
    const focusables = () => node?.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    (focusables()?.[1] ?? focusables()?.[0])?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab') {
        const f = focusables();
        if (!f || !f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/50 p-4 no-print" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={titleId} className={cx('card max-h-[90vh] w-full overflow-auto animate-fade-up', wide ? 'max-w-3xl' : 'max-w-lg')}>
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <h2 id={titleId} className="text-lg font-bold">
            {title}
          </h2>
          <button onClick={onClose} className="rounded-md p-1 text-ink-mute hover:bg-slate-100" aria-label={tr("Жабу")}>
            <X size={20} />
          </button>
        </div>
        <div className="px-5 py-4">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

/* ---------- Confirm dialog (promise based) ---------- */
interface ConfirmOpts {
  title: string;
  text: ReactNode;
  confirmLabel?: string;
  danger?: boolean;
}
const ConfirmCtx = createContext<(o: ConfirmOpts) => Promise<boolean>>(async () => false);
export const useConfirm = () => useContext(ConfirmCtx);

/* ---------- Toasts ---------- */
type Toast = { id: number; text: string; tone: 'success' | 'error' | 'info' };
const ToastCtx = createContext<(text: string, tone?: Toast['tone']) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [confirm, setConfirm] = useState<(ConfirmOpts & { resolve: (v: boolean) => void }) | null>(null);
  const push = useCallback((text: string, tone: Toast['tone'] = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);
  const ask = useCallback((o: ConfirmOpts) => new Promise<boolean>((resolve) => setConfirm({ ...o, resolve })), []);
  const close = (v: boolean) => {
    confirm?.resolve(v);
    setConfirm(null);
  };
  return (
    <ToastCtx.Provider value={push}>
      <ConfirmCtx.Provider value={ask}>
        {children}
        <Dialog
          open={!!confirm}
          onClose={() => close(false)}
          title={confirm?.title ?? ''}
          footer={
            <>
              <Button variant="secondary" onClick={() => close(false)}>
                {tr("Бас тарту")}
              </Button>
              <Button variant={confirm?.danger ? 'danger' : 'primary'} onClick={() => close(true)}>
                {confirm?.confirmLabel ?? tr("Растау")}
              </Button>
            </>
          }
        >
          <div className="text-[15px] text-ink-soft">{confirm?.text}</div>
        </Dialog>
        <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex flex-col gap-2 no-print" role="status" aria-live="polite">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={cx(
                'pointer-events-auto max-w-sm rounded-lg px-4 py-3 text-sm font-medium text-white shadow-lift animate-fade-up',
                t.tone === 'success' && 'bg-teal-700',
                t.tone === 'error' && 'bg-red-700',
                t.tone === 'info' && 'bg-navy',
              )}
            >
              {t.text}
            </div>
          ))}
        </div>
      </ConfirmCtx.Provider>
    </ToastCtx.Provider>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange, label }: { tabs: { id: T; label: string; icon?: ReactNode }[]; value: T; onChange: (t: T) => void; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="flex gap-1 overflow-x-auto rounded-xl bg-white p-1 shadow-card border border-line/70">
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={cx(
            'inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors',
            value === t.id ? 'bg-navy text-white' : 'text-ink-soft hover:bg-navy-50 hover:text-navy',
          )}
        >
          {t.icon}
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function Segmented<T extends string | number>({ options, value, onChange, label, disabled }: { options: { value: T; label: ReactNode }[]; value: T | null | undefined; onChange: (v: T) => void; label: string; disabled?: boolean }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
      {options.map((o) => (
        <button
          key={String(o.value)}
          role="radio"
          aria-checked={value === o.value}
          disabled={disabled}
          onClick={() => onChange(o.value)}
          className={cx(
            'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed',
            value === o.value ? 'bg-white text-navy shadow-sm' : 'text-ink-soft hover:text-navy',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function PageHeader({ eyebrow, title, text, actions }: { eyebrow?: string; title: string; text?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="eyebrow mb-1 text-teal-700">{eyebrow}</p>}
        <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
        {text && <p className="mt-1.5 max-w-2xl text-ink-soft">{text}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function ProgressBar({ value, max, color = '#0E9F8E', label }: { value: number; max: number; color?: string; label: string }) {
  const p = max ? Math.round((value / max) * 100) : 0;
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
      <div className="h-full rounded-full transition-all" style={{ width: `${p}%`, background: color }} />
    </div>
  );
}
