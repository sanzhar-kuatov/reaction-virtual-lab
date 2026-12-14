import { useEffect, useState } from 'react';
import { Segmented } from '@/components/ui';
import { Backdrop, Bubbles, DigitalScale, Flask, Readout, SceneSvg } from '@/components/lab/equipment';
import { E02, e02Gas, e02Mass, e02Pressure, e02Reading } from '../engines/e02';
import { RecordButton, SimControls } from '../SimControls';
import { SimChart, sample } from '../SimChart';
import type { SimProps } from '../types';
import { useSimClock } from '../useSimClock';
import { tr } from '@/i18n';

type Cond = 'closed' | 'open';

export function E02Scene({ open, t, mixed, big }: { open: boolean; t: number; mixed: boolean; big?: boolean }) {
  const gasRate = mixed ? E02.co2Total * E02.genRate * Math.exp(-E02.genRate * t) : 0;
  const intensity = Math.min(1, gasRate / (E02.co2Total * E02.genRate));
  const pressure = mixed ? e02Pressure(t, open) : 0;
  const mass = e02Reading(mixed ? t : 0, open);
  const capsuleY = mixed ? Math.min(-20, -110 + t * 90) : -110;
  return (
    <SceneSvg label={tr("{0} колба таразының үстінде. Таразы {1} грамм көрсетіп тұр.", open ? tr("Ашық") : tr("Жабық"), mass.toFixed(2))}>
      <Backdrop />
      <g transform="translate(320 0)">
        {/* Flask with vinegar; soda capsule hanging inside, dropped when mixing */}
        <Flask x={0} y={262} scale={1.25} liquid={0.42} color={mixed ? '#CFE3EF' : '#DCE9F2'} stopper={!open}>
          <Bubbles x={-48} y={160} w={96} h={100} intensity={intensity} seed={3} />
          {mixed && t > 0.5 && <ellipse cx="0" cy="255" rx={40 * Math.max(0.15, 1 - e02Gas(t) / E02.co2Total)} ry="5" fill="#FFFFFF" stroke="#C9D3DE" />}
        </Flask>
        {!mixed || capsuleY < -25 ? (
          <g transform={`translate(0 ${262 + capsuleY})`}>
            {!mixed && <path d="M0 -40 V -10" stroke="#5B4636" strokeWidth="1.5" />}
            <rect x="-11" y="-10" width="22" height="16" rx="5" fill="#FFFFFF" stroke="#9AA8B8" />
            <text y="2" textAnchor="middle" fontSize="7.5" fill="#4C6A96" fontWeight="700">
              {tr("сода")}
            </text>
          </g>
        ) : null}
        {/* closed: pressure arrows; open: escaping gas */}
        {mixed && !open && pressure > 0.05 && (
          <g opacity={Math.min(1, pressure + 0.2)}>
            {[-1, 1].map((d) => (
              <path key={d} d={`M ${d * 40} 200 l ${d * 22} 0 m ${-d * 6} -6 l ${d * 6} 6 l ${-d * 6} 6`} stroke="#B45309" strokeWidth="2.2" fill="none" />
            ))}
            <text x="105" y="120" fontSize={big ? 15 : 12} fontWeight="700" fill="#B45309">
              <tspan x="105">{tr("CO₂ колбаның")}</tspan>
              <tspan x="105" dy="1.25em">{tr("ішінде қалады,")}</tspan>
              <tspan x="105" dy="1.25em">{tr("қысым артады")}</tspan>
            </text>
          </g>
        )}
        {mixed && open && intensity > 0.03 &&
          Array.from({ length: Math.round(intensity * 10) + 2 }, (_, i) => (
            <circle key={i} cx={-8 + ((i * 37) % 16)} cy={70} r="3.2" fill="#94A3B8" style={{ animation: `rise ${1.6 + (i % 3) * 0.4}s linear ${-i * 0.3}s infinite` }} />
          ))}
        {mixed && open && (
          <text x="105" y="120" fontSize={big ? 15 : 12} fontWeight="700" fill="#475569">
            <tspan x="105">{tr("CO₂ ауаға")}</tspan>
            <tspan x="105" dy="1.25em">{tr("ұшып кетеді")}</tspan>
          </text>
        )}
        <DigitalScale x={0} y={264} value={mass} width={240} />
      </g>
      <text x="20" y="30" fontSize={big ? 18 : 14} fontWeight="700" fill="#0B2545">
        {open ? tr("Ашық колба") : tr("Жабық колба")}
      </text>
      <text x="20" y="50" fontSize="11" fill="#64748B">
        {tr("Ас содасы + сірке суы → көмірқышқыл газы (CO₂) бөлінеді")}
      </text>
    </SceneSvg>
  );
}

export function E02Sim({ measurements, record, logRun, presentation }: SimProps) {
  const [cond, setCond] = useState<Cond>('closed');
  const [done, setDone] = useState<Record<Cond, boolean>>({ closed: false, open: false });
  const open = cond === 'open';
  const clock = useSimClock({
    duration: E02.duration,
    speed: 3,
    onFinish: () => {
      setDone((d) => ({ ...d, [cond]: true }));
      logRun(open ? tr("Ашық колба") : tr("Жабық колба"));
    },
  });
  const mixed = clock.status !== 'idle';
  useEffect(() => { clock.reset(); }, [cond]); // eslint-disable-line react-hooks/exhaustive-deps

  const reading = e02Reading(mixed ? clock.t : 0, open);
  const series = (['closed', 'open'] as Cond[])
    .filter((c) => done[c] || (c === cond && mixed))
    .map((c) => ({
      name: c === 'closed' ? tr("Жабық колба") : tr("Ашық колба"),
      color: c === 'closed' ? '#2563EB' : '#B45309',
      points: sample((t) => e02Mass(t, c === 'open'), c === cond && !done[c] ? clock.t : E02.duration, 50),
    }));

  const prefix = cond === 'closed' ? 'closed' : 'open';
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm font-semibold text-navy">{tr("Колбаның аузы:")}</span>
        <Segmented
          label={tr("Колбаның аузы")}
          options={[
            { value: 'closed', label: tr("Жабық (тығынмен)") },
            { value: 'open', label: tr("Ашық") },
          ]}
          value={cond}
          onChange={(v) => setCond(v as Cond)}
          disabled={clock.status === 'running'}
        />
      </div>
      <div className="overflow-hidden rounded-xl border border-line">
        <E02Scene open={open} t={clock.t} mixed={mixed} big={presentation} />
      </div>
      <SimControls status={clock.status} t={clock.t} onPlay={clock.play} onPause={clock.pause} onReset={clock.reset} onFinish={clock.finish} playLabel={tr("Араластыру")} />
      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <Readout label={tr("Таразының көрсеткіші")} value={reading.toFixed(2)} unit={tr("г")} big />
        <div className="flex flex-col justify-center gap-1.5">
          <RecordButton onClick={() => record(`${prefix}_before`, e02Reading(0, open).toFixed(2))} disabled={mixed} done={!!measurements[`${prefix}_before`]}>
            {tr("«Дейін» кестеге жазу")}
          </RecordButton>
          <RecordButton onClick={() => record(`${prefix}_after`, reading.toFixed(2))} disabled={clock.status !== 'finished'} done={!!measurements[`${prefix}_after`]}>
            {tr("«Кейін» кестеге жазу")}
          </RecordButton>
        </div>
      </div>
      <p className="text-xs text-ink-mute">
        {tr("Қадамдар: 1) колба түрін таңда; 2) реакцияға дейінгі массаны жаз; 3) «Араластыру»; 4) реакция біткен соң «кейін» массасын жаз; 5) екінші жағдайды да тексер.")}
      </p>
      <SimChart series={series} xLabel={tr("уақыт, с")} yLabel={tr("масса, г")} xDomain={[0, E02.duration]} yDomain={[151.6, 152.6]} />
    </div>
  );
}
