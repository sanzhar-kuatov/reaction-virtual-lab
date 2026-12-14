import { Check, Lock } from 'lucide-react';
import { STAGES, type StageId } from '@/content/methodology';
import type { AttemptStage } from '@/data/types';
import { cx } from '@/components/ui';
import { stageIndex } from '@/lib/workflow';
import { tr } from '@/i18n';

export function Stepper({ current, viewing, onSelect }: { current: AttemptStage; viewing: StageId | 'done'; onSelect: (s: StageId) => void }) {
  const ci = stageIndex(current);
  return (
    <nav aria-label={tr("Зерттеу кезеңдері")} className="w-full">
      <ol className="grid grid-cols-4 gap-1.5 sm:gap-2">
        {STAGES.map((s, i) => {
          const reached = i <= ci;
          const done = i < ci;
          const active = viewing === s.id;
          return (
            <li key={s.id}>
              <button
                disabled={!reached}
                onClick={() => onSelect(s.id)}
                aria-current={active ? 'step' : undefined}
                className={cx(
                  'group flex w-full flex-col items-center gap-1 rounded-xl border px-1 py-2 text-center transition-all sm:flex-row sm:gap-2 sm:px-3 sm:text-left',
                  reached ? 'cursor-pointer' : 'cursor-not-allowed opacity-60',
                  active ? 'shadow-card' : 'border-transparent',
                )}
                style={{ borderColor: active ? s.color : undefined, background: active ? s.soft : reached ? '#fff' : '#F1F5F9' }}
                data-testid={`step-${s.id}`}
              >
                <span
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
                  style={{ background: reached ? s.color : '#94A3B8' }}
                >
                  {done ? <Check size={16} /> : reached ? s.number : <Lock size={13} />}
                </span>
                <span className="min-w-0 max-w-full">
                  <span className="block truncate text-[12px] font-bold sm:text-sm" style={{ color: reached ? s.color : '#64748B' }}>
                    {s.name}
                  </span>
                  <span className="hidden text-[11px] text-ink-mute md:block">{done ? tr("Орындалды") : active ? tr("Қазір") : reached ? tr("Ашық") : tr("Жабық")}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
