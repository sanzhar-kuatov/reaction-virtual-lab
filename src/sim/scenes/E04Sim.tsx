import { Minus, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui';
import { Readout, SceneSvg } from '@/components/lab/equipment';
import { e04React, e04Step } from '../engines/e04';
import { RecordButton } from '../SimControls';
import type { SimProps } from '../types';
import { tr } from '@/i18n';

function Stepper({ label, value, set, min, max, disabled }: { label: string; value: number; set: (n: number) => void; min: number; max: number; disabled: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-sm font-semibold text-navy">{label}</span>
      <button className="rounded-md border border-line p-1 disabled:opacity-40" aria-label={tr("{0} азайту", label)} disabled={disabled || value <= min} onClick={() => set(value - 1)}><Minus size={14} /></button>
      <span className="num w-6 text-center font-bold">{value}</span>
      <button className="rounded-md border border-line p-1 disabled:opacity-40" aria-label={tr("{0} арттыру", label)} disabled={disabled || value >= max} onClick={() => set(value + 1)}><Plus size={14} /></button>
    </div>
  );
}

const H = '#E2E8F0';
const O = '#EF4444';

export function E04Sim({ measurements, record, logRun }: SimProps) {
  const [h2, setH2] = useState(4);
  const [o2, setO2] = useState(3);
  const [events, setEvents] = useState(0);
  const s = e04Step(h2, o2, events);
  const final = e04React(h2, o2);
  const base = h2 === 4 && o2 === 3;
  useEffect(() => { if (s.done && events > 0) logRun(`${h2} H₂ + ${o2} O₂`); }, [s.done]); // eslint-disable-line react-hooks/exhaustive-deps
  const molecules: { kind: 'h2' | 'o2' | 'w'; i: number }[] = [
    ...Array.from({ length: s.h2 }, (_, i) => ({ kind: 'h2' as const, i })),
    ...Array.from({ length: s.o2 }, (_, i) => ({ kind: 'o2' as const, i })),
    ...Array.from({ length: s.water }, (_, i) => ({ kind: 'w' as const, i })),
  ];
  const atoms = { H: 2 * s.h2 + 2 * s.water, O: 2 * s.o2 + s.water };
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-4">
        <Stepper label="H₂" value={h2} set={(n) => { setH2(n); setEvents(0); }} min={1} max={8} disabled={events > 0} />
        <Stepper label="O₂" value={o2} set={(n) => { setO2(n); setEvents(0); }} min={1} max={6} disabled={events > 0} />
        <span className="text-xs text-ink-mute">{tr("Бастапқы сандарды тек реакцияға дейін өзгертуге болады.")}</span>
      </div>
      <div className="overflow-hidden rounded-xl border border-line">
        <SceneSvg label={tr("Ыдыста {0} сутек, {1} оттек, {2} су молекуласы.", s.h2, s.o2, s.water)}>
          <rect width="640" height="400" fill="#F8FAFD" />
          <rect x="40" y="60" width="560" height="300" rx="20" fill="#fff" stroke="#7B93AD" strokeWidth="2.5" />
          <text x="40" y="40" fontSize="15" fontWeight="700" fill="#0B2545">{tr("Бөлшектер моделі: 2H₂ + O₂ → 2H₂O")}</text>
          {molecules.map((m, idx) => {
            const cx = 90 + (idx % 8) * 64;
            const cy = 110 + Math.floor(idx / 8) * 70;
            return (
              <g key={`${m.kind}-${m.i}`} transform={`translate(${cx} ${cy})`}>
                <g className="animate-fade-in">
                {m.kind === 'h2' && (<><circle cx="-8" r="11" fill={H} stroke="#94A3B8" /><circle cx="8" r="11" fill={H} stroke="#94A3B8" /><text y="30" textAnchor="middle" fontSize="10" fill="#64748B">H₂</text></>)}
                {m.kind === 'o2' && (<><circle cx="-9" r="13" fill={O} /><circle cx="9" r="13" fill={O} /><text y="30" textAnchor="middle" fontSize="10" fill="#64748B">O₂</text></>)}
                {m.kind === 'w' && (<><circle r="14" fill={O} /><circle cx="-13" cy="10" r="9" fill={H} stroke="#94A3B8" /><circle cx="13" cy="10" r="9" fill={H} stroke="#94A3B8" /><text y="34" textAnchor="middle" fontSize="10" fill="#64748B">H₂O</text></>)}
                </g>
              </g>
            );
          })}
          <text x="320" y="385" textAnchor="middle" fontSize="12" fill="#64748B">{tr("● ақ — сутек атомы (H) · ● қызыл — оттек атомы (O)")}</text>
        </SceneSvg>
      </div>
      <div className="flex flex-wrap gap-2 rounded-xl border border-line bg-white px-3 py-2">
        <Button size="sm" variant="teal" disabled={s.done} onClick={() => setEvents((e) => e + 1)}>{tr("Соқтығыстыру (2H₂ + O₂ → 2H₂O)")}</Button>
        <Button size="sm" variant="secondary" disabled={s.done} onClick={() => setEvents(s.maxEvents)}>{tr("Барлығын әрекеттестіру")}</Button>
        <Button size="sm" variant="secondary" onClick={() => setEvents(0)}>{tr("Қайталау")}</Button>
        {s.done && events > 0 && <span className="self-center text-sm font-semibold text-navy" role="status">{tr("Реакция аяқталды:")} {final.limiting === 'none' ? tr("артық зат жоқ") : tr("артық {0} қалды", final.limiting === 'H2' ? tr("оттек") : tr("сутек"))}.</span>}
      </div>
      <div className="grid gap-3 sm:grid-cols-4">
        <Readout label={tr("H₂ қалды")} value={String(s.h2)} />
        <Readout label={tr("O₂ қалды")} value={String(s.o2)} />
        <Readout label={tr("H₂O түзілді")} value={String(s.water)} />
        <Readout label={tr("Атомдар: H / O")} value={`${atoms.H} / ${atoms.O}`} />
      </div>
      <p className="text-xs text-ink-mute">{tr("Атомдар саны реакцияға дейін: H —")} {final.atomsBefore.H}, O — {final.atomsBefore.O}{tr(". Қазір: H —")} {atoms.H}, O — {atoms.O}.</p>
      <div className="flex flex-wrap gap-1.5">
        <RecordButton disabled={!s.done || !base || events === 0} done={!!measurements.water} onClick={() => { record('water', String(s.water)); record('left_h2', String(s.h2)); record('left_o2', String(s.o2)); }}>
          {base ? tr("Нәтижені (4 H₂ + 3 O₂) кестеге жазу") : tr("Кестедегі жол 4 H₂ + 3 O₂ үшін — басқа сандардың нәтижесін өзің жаз")}
        </RecordButton>
      </div>
    </div>
  );
}
