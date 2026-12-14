import { useEffect, useState } from 'react';
import { Segmented } from '@/components/ui';
import { Backdrop, Bubbles, Flask, GasSyringe, Readout, SceneSvg, Tube } from '@/components/lab/equipment';
import { E06, e06EndTime, e06Volume } from '../engines/rate';
import { RecordButton, SimControls } from '../SimControls';
import { SimChart, sample } from '../SimChart';
import type { SimProps } from '../types';
import { useSimClock } from '../useSimClock';
import { tr } from '@/i18n';

type Form = 'lump' | 'powder';
const NAME: Record<Form, string> = { lump: tr("Кесек"), powder: tr("Ұнтақ") };

export function E06Sim({ measurements, record, logRun }: SimProps) {
  const [form, setForm] = useState<Form>('lump');
  const [done, setDone] = useState<Form[]>([]);
  const end = Math.max(e06EndTime(form), 61);
  const clock = useSimClock({ duration: end, speed: 3, stops: [30, 60], onFinish: () => { setDone((d) => [...new Set([...d, form])]); logRun(NAME[form]); } });
  useEffect(() => { clock.reset(); }, [form]); // eslint-disable-line react-hooks/exhaustive-deps
  const started = clock.status !== 'idle';
  const v = started ? e06Volume(clock.t, form) : 0;
  const k = form === 'lump' ? E06.kLump : E06.kPowder;
  const intensity = clock.status === 'running' ? Math.min(1, Math.exp(-k * clock.t) * (form === 'powder' ? 1 : 0.35)) : 0;
  const remain = started ? 1 - v / E06.vMax : 1;
  const at = clock.status === 'finished' ? 'end' : [30, 60].find((s) => Math.abs(clock.t - s) < 0.01 && clock.status === 'paused');
  const fid = at ? `${form}_${at}` : '';
  const series = (['lump', 'powder'] as Form[]).filter((f) => done.includes(f) || (f === form && started)).map((f) => ({
    name: NAME[f], color: f === 'lump' ? '#B45309' : '#2563EB', points: sample((t) => e06Volume(t, f), f === form && !done.includes(f) ? Math.min(clock.t, 240) : 240, 80),
  }));
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm font-semibold text-navy">{tr("Бордың пішіні:")}</span>
        <Segmented label={tr("Бордың пішіні")} options={[{ value: 'lump', label: tr("Кесек") }, { value: 'powder', label: tr("Ұнтақ") }]} value={form} onChange={(x) => setForm(x as Form)} disabled={clock.status === 'running'} />
        <span className="text-xs text-ink-mute">{tr("Масса бірдей · қышқыл артық · температура тұрақты")}</span>
      </div>
      <div className="overflow-hidden rounded-xl border border-line">
        <SceneSvg label={tr("{0} бор қышқылда. Газ {1} мл.", NAME[form], v)}>
          <Backdrop />
          <Flask x={200} y={330} liquid={0.4} color="#EEF4F8" stopper>
            <Bubbles x={-45} y={150} w={90} h={115} intensity={intensity} seed={form === 'lump' ? 2 : 7} />
            {form === 'lump' ? (
              <path d={`M ${-22 * remain - 4} 262 q 6 ${-26 * remain - 4} ${26 * remain + 4} ${-22 * remain - 4} q 18 6 ${20 * remain + 2} ${22 * remain + 4} z`} fill="#F4F1EA" stroke="#B8B2A5" />
            ) : (
              [...Array(Math.round(26 * remain))].map((_, i) => <circle key={i} cx={-40 + ((i * 29) % 80)} cy={258 - ((i * 7) % 8)} r="2.4" fill="#F4F1EA" stroke="#B8B2A5" strokeWidth="0.6" />)
            )}
          </Flask>
          <Tube d="M 200 180 V 120 H 330" />
          <GasSyringe x={330} y={120} volume={v} max={60} length={260} label={tr("Газ шприці (CO₂), мл")} />
          <text x="20" y="30" fontSize="14" fontWeight="700" fill="#0B2545">{tr("CaCO₃ + тұз қышқылы → көмірқышқыл газы")}</text>
        </SceneSvg>
      </div>
      <SimControls status={clock.status} t={clock.t} onPlay={clock.play} onPause={clock.pause} onReset={clock.reset} onFinish={clock.finish} playLabel={tr("Борды салу")} speed={clock.speed} onSpeed={clock.setSpeed} />
      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <Readout label={tr("Газ көлемі")} value={v.toFixed(1)} unit={tr("мл")} big />
        <div className="flex flex-col justify-center gap-1.5">
          <RecordButton disabled={!at} done={!!measurements[fid]} onClick={() => record(fid, v.toFixed(1))}>
            {at === 'end' ? tr("«Соңында» кестеге жазу") : at ? tr("{0} с көрсеткішін жазу", at) : tr("Өлшеу нүктесін күт (30 с, 60 с, соңы)")}
          </RecordButton>
        </div>
      </div>
      <p className="text-xs text-ink-mute">{tr("Модель 30 және 60 секундта тоқтайды. «Соңында» мәні — реакция толық аяқталғандағы көлем («Соңына дейін» батырмасы).")}</p>
      <SimChart series={series} xLabel={tr("уақыт, с")} yLabel={tr("газ көлемі, мл")} xDomain={[0, 240]} yDomain={[0, 50]} />
    </div>
  );
}
