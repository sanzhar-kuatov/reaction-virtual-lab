import { useEffect, useState } from 'react';
import { Segmented } from '@/components/ui';
import { Backdrop, Beaker, Bubbles, Readout, SceneSvg } from '@/components/lab/equipment';
import { e07Bubbling, e07DissolveTime, e07Remaining } from '../engines/e07';
import { RecordButton, SimControls } from '../SimControls';
import { SimChart, sample } from '../SimChart';
import type { SimProps } from '../types';
import { useSimClock } from '../useSimClock';
import { tr } from '@/i18n';

type S = 'dilute' | 'conc';
const NAME: Record<S, string> = { dilute: tr("Сұйылтылған"), conc: tr("Концентрациясы жоғары") };

export function E07Sim({ measurements, record, logRun }: SimProps) {
  const [s, setS] = useState<S>('dilute');
  const [done, setDone] = useState<S[]>([]);
  const clock = useSimClock({ duration: e07DissolveTime(s), speed: 2, onFinish: () => { setDone((d) => [...new Set([...d, s])]); logRun(NAME[s]); } });
  useEffect(() => { clock.reset(); }, [s]); // eslint-disable-line react-hooks/exhaustive-deps
  const started = clock.status !== 'idle';
  const rem = started ? e07Remaining(clock.t, s) : 1;
  const particles = s === 'conc' ? 26 : 9;
  const series = (['dilute', 'conc'] as S[]).filter((x) => done.includes(x) || (x === s && started)).map((x) => ({
    name: NAME[x], color: x === 'dilute' ? '#2563EB' : '#DC2626',
    points: sample((t) => e07Remaining(t, x) * 100, x === s && !done.includes(x) ? clock.t : e07DissolveTime(x), 40),
  }));
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm font-semibold text-navy">{tr("Қышқыл:")}</span>
        <Segmented label={tr("Қышқыл концентрациясы")} options={[{ value: 'dilute', label: tr("Сұйылтылған") }, { value: 'conc', label: tr("Концентрациясы жоғары") }]} value={s} onChange={(x) => setS(x as S)} disabled={clock.status === 'running'} />
      </div>
      <div className="overflow-hidden rounded-xl border border-line">
        <SceneSvg label={tr("Магний таспасы, {0} қышқыл. Қалғаны {1} пайыз.", NAME[s], Math.round(rem * 100))}>
          <Backdrop />
          <Beaker x={210} y={330} w={170} h={170} liquid={0.7} color="#E7F1F7">
            <Bubbles x={-60} y={-110} w={120} h={100} intensity={started && clock.status !== 'finished' ? e07Bubbling(clock.t, s) : 0} seed={s === 'conc' ? 4 : 9} />
            {rem > 0 && <rect x={-50 * rem} y={-30} width={100 * rem} height="6" rx="2" fill="#B9C2CC" stroke="#7D8A9B" />}
          </Beaker>
          {/* particle-level inset: acid particles per unit volume */}
          <g transform="translate(400 70)">
            <rect width="200" height="150" rx="12" fill="#fff" stroke="#CBD5E1" />
            <text x="100" y="22" textAnchor="middle" fontSize="12" fontWeight="700" fill="#1A3A66">{tr("Бөлшектер деңгейі (бірлік көлем)")}</text>
            {[...Array(particles)].map((_, i) => <circle key={i} cx={18 + ((i * 47) % 165)} cy={40 + ((i * 31) % 95)} r="5" fill="#F87171" />)}
            <text x="100" y="168" textAnchor="middle" fontSize="11" fill="#64748B">{tr("● қышқыл бөлшектері")}</text>
          </g>
          <text x="20" y="30" fontSize="14" fontWeight="700" fill="#0B2545">{tr("Mg + тұз қышқылы → сутек")}</text>
          <text x="20" y="50" fontSize="11" fill="#B91C1C">{tr("Тек виртуалды тәжірибе")}</text>
        </SceneSvg>
      </div>
      <SimControls status={clock.status} t={clock.t} onPlay={clock.play} onPause={clock.pause} onReset={clock.reset} onFinish={clock.finish} playLabel={tr("Магнийді салу")} speed={clock.speed} onSpeed={clock.setSpeed} />
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <Readout label={tr("Секундомер")} value={clock.t.toFixed(0)} unit={tr("с")} big />
        <Readout label={tr("Магнийдің қалғаны")} value={String(Math.round(rem * 100))} unit="%" />
        <div className="flex items-center">
          <RecordButton disabled={clock.status !== 'finished'} done={!!measurements[`time_${s}`]} onClick={() => record(`time_${s}`, clock.t.toFixed(0))}>
            {tr("Уақытты кестеге жазу")}
          </RecordButton>
        </div>
      </div>
      <p className="text-xs text-ink-mute">{tr("Секундомер магний толық еріген сәтте өзі тоқтайды.")}</p>
      <SimChart series={series} xLabel={tr("уақыт, с")} yLabel={tr("магнийдің қалғаны, %")} xDomain={[0, 100]} yDomain={[0, 100]} />
    </div>
  );
}
