import { useEffect, useState } from 'react';
import { Segmented } from '@/components/ui';
import { Backdrop, Beaker, Bubbles, Flask, GasSyringe, Readout, SceneSvg, Thermometer, Tube } from '@/components/lab/equipment';
import { E05, e05k, e05Volume } from '../engines/rate';
import { RecordButton, SimControls } from '../SimControls';
import { SimChart, sample } from '../SimChart';
import type { SimProps } from '../types';
import { useSimClock } from '../useSimClock';
import { tr } from '@/i18n';

const STOPS = [10, 20, 30, 60];
const COLORS: Record<number, string> = { 20: '#2563EB', 30: '#0E9F8E', 40: '#DC2626' };

export function E05Sim({ measurements, record, logRun }: SimProps) {
  const [T, setT] = useState(20);
  const [done, setDone] = useState<number[]>([]);
  const clock = useSimClock({ duration: 60, speed: 2, stops: STOPS, onFinish: () => { setDone((d) => [...new Set([...d, T])]); logRun(`${T} °C`); } });
  useEffect(() => { clock.reset(); }, [T]); // eslint-disable-line react-hooks/exhaustive-deps
  const started = clock.status !== 'idle';
  const v = started ? e05Volume(clock.t, T) : 0;
  const rate = started && clock.status === 'running' ? (E05.vMax * e05k(T) * Math.exp(-e05k(T) * clock.t)) / (E05.vMax * e05k(40)) : 0;
  const stop = STOPS.find((s) => Math.abs(clock.t - s) < 0.01);
  const recordable = (T === 20 || T === 40) && stop !== undefined && clock.status !== 'running';
  const fid = stop !== undefined ? `c${T}_${stop}` : '';
  const series = [20, 30, 40].filter((x) => done.includes(x) || (x === T && started)).map((x) => ({
    name: `${x} °C`, color: COLORS[x], points: sample((t) => e05Volume(t, x), x === T && !done.includes(x) ? clock.t : 60, 60),
  }));
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm font-semibold text-navy">{tr("Су моншасының температурасы:")}</span>
        <Segmented label={tr("Температура")} options={[20, 30, 40].map((x) => ({ value: x, label: `${x} °C` }))} value={T} onChange={setT} disabled={clock.status === 'running'} />
      </div>
      <div className="overflow-hidden rounded-xl border border-line">
        <SceneSvg label={tr("Мырыш тұз қышқылында, {0} градус. Шприцте {1} мл газ.", T, v)}>
          <Backdrop />
          <Beaker x={170} y={330} w={190} h={110} liquid={0.75} color={T >= 40 ? '#FBD5C8' : T >= 30 ? '#FDE7D6' : '#DCEBF7'} label={tr("Су моншасы {0} °C", T)} />
          <Flask x={170} y={318} scale={0.9} liquid={0.35} color="#EAF3F8" stopper>
            <Bubbles x={-40} y={150} w={80} h={110} intensity={rate} seed={T} />
            {[...Array(5)].map((_, i) => <rect key={i} x={-30 + i * 13} y={250} width="9" height="7" rx="2" fill="#9AA5B1" />)}
          </Flask>
          <Thermometer x={300} y={300} value={T} min={0} max={50} height={170} />
          <Tube d="M 170 170 V 120 H 360" />
          <GasSyringe x={360} y={120} volume={v} max={80} length={240} label={tr("Газ шприці, мл")} />
          <text x="20" y="30" fontSize="14" fontWeight="700" fill="#0B2545">{tr("Zn + тұз қышқылы → сутек (H₂)")}</text>
        </SceneSvg>
      </div>
      <SimControls status={clock.status} t={clock.t} onPlay={clock.play} onPause={clock.pause} onReset={clock.reset} onFinish={clock.finish} playLabel={tr("Мырышты салу")} speed={clock.speed} onSpeed={clock.setSpeed} />
      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <Readout label={tr("Бөлінген газ көлемі")} value={v.toFixed(1)} unit={tr("мл")} big />
        <div className="flex flex-col justify-center gap-1.5">
          <RecordButton disabled={!recordable} done={!!measurements[fid]} onClick={() => record(fid, v.toFixed(1))}>
            {stop !== undefined ? tr("{0} с көрсеткішін кестеге жазу", stop) : tr("Өлшеу нүктесін күт (10/20/30/60 с)")}
          </RecordButton>
          {T === 30 && <span className="text-xs text-ink-mute">{tr("30 °C — қосымша зерттеу (кестеде жоқ)")}</span>}
        </div>
      </div>
      <p className="text-xs text-ink-mute">{tr("Модель 10, 20, 30 және 60 секундта өзі тоқтайды — көрсеткішті жазып, «Жалғастыру» бас.")}</p>
      <SimChart series={series} xLabel={tr("уақыт, с")} yLabel={tr("газ көлемі, мл")} xDomain={[0, 60]} yDomain={[0, 80]} />
    </div>
  );
}
