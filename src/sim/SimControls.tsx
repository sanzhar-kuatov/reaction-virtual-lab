import { FastForward, Pause, Play, RotateCcw } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui';
import type { ClockStatus } from './useSimClock';
import { tr } from '@/i18n';

export function SimControls({
  status,
  t,
  onPlay,
  onPause,
  onReset,
  onFinish,
  playLabel = tr("Бастау"),
  children,
  speed,
  onSpeed,
}: {
  status: ClockStatus;
  t: number;
  onPlay: () => void;
  onPause: () => void;
  onReset: () => void;
  onFinish?: () => void;
  playLabel?: string;
  children?: ReactNode;
  speed?: number;
  onSpeed?: (s: number) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-white px-3 py-2" data-testid="sim-controls">
      {status === 'running' ? (
        <Button variant="secondary" size="sm" onClick={onPause} icon={<Pause size={16} />}>
          {tr("Кідірту")}
        </Button>
      ) : (
        <Button variant="teal" size="sm" onClick={onPlay} disabled={status === 'finished'} icon={<Play size={16} />} data-testid="sim-play">
          {status === 'paused' ? tr("Жалғастыру") : playLabel}
        </Button>
      )}
      <Button variant="secondary" size="sm" onClick={onReset} icon={<RotateCcw size={16} />} data-testid="sim-reset">
        {tr("Қайталау")}
      </Button>
      {onFinish && (
        <Button variant="ghost" size="sm" onClick={onFinish} disabled={status === 'finished'} icon={<FastForward size={16} />} data-testid="sim-finish">
          {tr("Соңына дейін")}
        </Button>
      )}
      {onSpeed && speed !== undefined && (
        <label className="flex items-center gap-1.5 text-xs font-semibold text-ink-soft">
          {tr("Жылдамдық")}
          <select className="rounded-md border border-line bg-white px-1.5 py-1 text-xs" value={speed} onChange={(e) => onSpeed(Number(e.target.value))}>
            {[1, 2, 5, 10].map((s) => (
              <option key={s} value={s}>
                ×{s}
              </option>
            ))}
          </select>
        </label>
      )}
      <span className="ml-auto num text-sm font-semibold text-navy" aria-live="off">
        {tr("Модель уақыты:")} {t.toFixed(0)} {tr("с")}
      </span>
      {children}
    </div>
  );
}

export function RecordButton({ onClick, children, disabled, done }: { onClick: () => void; children: ReactNode; disabled?: boolean; done?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex items-center gap-1.5 rounded-lg border border-stage-observe/40 bg-[#FEF6E7] px-2.5 py-1.5 text-xs font-semibold text-[#8A4B08] hover:bg-[#FDECC8] disabled:cursor-not-allowed disabled:opacity-50"
    >
      {done ? '✓ ' : '✎ '}
      {children}
    </button>
  );
}
