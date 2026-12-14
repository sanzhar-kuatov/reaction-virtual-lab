import { useEffect, useState } from 'react';
import { Segmented } from '@/components/ui';
import { Backdrop, DigitalScale, Readout, SceneSvg } from '@/components/lab/equipment';
import { E03, e03Iron, e03Paper, e03Progress, e03Reading } from '../engines/e03';
import { RecordButton, SimControls } from '../SimControls';
import { SimChart, sample } from '../SimChart';
import type { SimProps } from '../types';
import { useSimClock } from '../useSimClock';
import { tr } from '@/i18n';

type M = 'iron' | 'paper';

export function E03Sim({ measurements, record, logRun }: SimProps) {
  const [m, setM] = useState<M>('iron');
  const [done, setDone] = useState<M[]>([]);
  const clock = useSimClock({ duration: E03.duration, speed: 2, onFinish: () => { setDone((d) => [...new Set([...d, m])]); logRun(m === 'iron' ? tr("Темір жүні") : tr("Қағаз")); } });
  useEffect(() => { clock.reset(); }, [m]); // eslint-disable-line react-hooks/exhaustive-deps
  const started = clock.status !== 'idle';
  const t = started ? clock.t : 0;
  const p = e03Progress(t);
  const val = e03Reading(t, m);
  const prefix = m === 'iron' ? 'fe' : 'paper';
  const burning = clock.status === 'running';
  const series = (['iron', 'paper'] as M[]).filter((x) => done.includes(x) || (x === m && started)).map((x) => ({
    name: x === 'iron' ? tr("Темір жүні") : tr("Қағаз"), color: x === 'iron' ? '#1E3A8A' : '#B45309', points: sample(x === 'iron' ? e03Iron : e03Paper, x === m && !done.includes(x) ? clock.t : E03.duration, 40),
  }));
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm font-semibold text-navy">{tr("Зат:")}</span>
        <Segmented label={tr("Жанатын зат")} options={[{ value: 'iron', label: tr("Темір жүні") }, { value: 'paper', label: tr("Қағаз (салыстыру)") }]} value={m} onChange={(x) => setM(x as M)} disabled={burning} />
      </div>
      <div className="overflow-hidden rounded-xl border border-line">
        <SceneSvg label={tr("{0} таразыда, {1} грамм.", m === 'iron' ? tr("Темір жүні") : tr("Қағаз"), val)}>
          <Backdrop />
          <g transform="translate(320 0)">
            <ellipse cx="0" cy="256" rx="90" ry="10" fill="#E2E8F0" stroke="#94A3B8" />
            {m === 'iron' ? (
              [...Array(40)].map((_, i) => (
                <path key={i} d={`M ${-60 + ((i * 13) % 120)} ${250 - ((i * 7) % 30)} q ${10 + (i % 5) * 4} ${-18} ${24 + (i % 4) * 5} ${2}`} fill="none" strokeWidth="1.6"
                  stroke={burning && (i % 3 === 0) ? '#F97316' : p > 0.5 ? (i % 2 ? '#1F2937' : '#334155') : '#9CA3AF'} />
              ))
            ) : (
              <rect x={-70 * (1 - p * 0.75)} y="238" width={140 * (1 - p * 0.75)} height="12" fill={p > 0.6 ? '#3F3F46' : p > 0.1 ? '#A16207' : '#F8F5EC'} stroke="#78716C" />
            )}
            {burning && m === 'paper' && <path d="M -15 238 q 15 -60 17 -80 q 15 40 17 80 z" fill="#F59E0B" style={{ animation: 'flicker .35s infinite', transformBox: 'fill-box', transformOrigin: 'bottom' }} />}
            {burning && m === 'iron' && [...Array(10)].map((_, i) => <circle key={i} cx={-50 + i * 11} cy={225} r="2" fill="#FDBA74" style={{ animation: `rise ${0.8 + (i % 3) * 0.3}s linear ${-i * 0.2}s infinite` }} />)}
            {m === 'iron' && burning && <text x="0" y="140" textAnchor="middle" fontSize="12" fontWeight="700" fill="#1E3A8A">{tr("Ауадағы оттек (O₂) темірге қосылады")}</text>}
            {m === 'paper' && burning && <text x="0" y="140" textAnchor="middle" fontSize="12" fontWeight="700" fill="#475569">{tr("CO₂ мен су буы ауаға ұшады")}</text>}
            <DigitalScale x={0} y={266} value={val} width={240} />
          </g>
          <text x="20" y="30" fontSize="14" fontWeight="700" fill="#0B2545">{m === 'iron' ? tr("Темір жүнінің жануы") : tr("Қағаздың жануы")}</text>
          <text x="20" y="50" fontSize="11" fill="#B91C1C">{tr("Тек виртуалды тәжірибе / мұғалім демонстрациясы")}</text>
        </SceneSvg>
      </div>
      <SimControls status={clock.status} t={clock.t} onPlay={clock.play} onPause={clock.pause} onReset={clock.reset} onFinish={clock.finish} playLabel={tr("Тұтату")} />
      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <Readout label={tr("Таразының көрсеткіші")} value={val.toFixed(2)} unit={tr("г")} big />
        <div className="flex flex-col justify-center gap-1.5">
          <RecordButton disabled={started} done={!!measurements[`${prefix}_before`]} onClick={() => record(`${prefix}_before`, val.toFixed(2))}>{tr("«Дейін» кестеге жазу")}</RecordButton>
          <RecordButton disabled={clock.status !== 'finished'} done={!!measurements[`${prefix}_after`]} onClick={() => record(`${prefix}_after`, val.toFixed(2))}>{tr("«Кейін» кестеге жазу")}</RecordButton>
        </div>
      </div>
      <SimChart series={series} xLabel={tr("уақыт, с")} yLabel={tr("масса, г")} xDomain={[0, E03.duration]} yDomain={[0, 2.6]} />
    </div>
  );
}
