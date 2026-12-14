import { useEffect, useState } from 'react';
import { Button, Segmented } from '@/components/ui';
import { Backdrop, Bubbles, DigitalScale, Flask, GasSyringe, Readout, SceneSvg, Tube } from '@/components/lab/equipment';
import { E08, e08CatalystMassAfter, e08Volume } from '../engines/rate';
import { RecordButton, SimControls } from '../SimControls';
import { SimChart, sample } from '../SimChart';
import type { SimProps } from '../types';
import { useSimClock } from '../useSimClock';
import { tr } from '@/i18n';

export function E08Sim({ measurements, record, logRun }: SimProps) {
  const [cat, setCat] = useState(false);
  const [done, setDone] = useState<boolean[]>([]);
  const [splint, setSplint] = useState<null | 'bright' | 'weak'>(null);
  const [filtered, setFiltered] = useState(false);
  const clock = useSimClock({ duration: 90, speed: 3, stops: [30], onFinish: () => { setDone((d) => [...new Set([...d, cat])]); logRun(cat ? tr("MnO₂-мен") : tr("MnO₂-сіз")); } });
  useEffect(() => { clock.reset(); setSplint(null); setFiltered(false); }, [cat]); // eslint-disable-line react-hooks/exhaustive-deps
  const started = clock.status !== 'idle';
  const v = started ? e08Volume(clock.t, cat) : 0;
  const k = cat ? E08.kWith : E08.kWithout;
  const intensity = clock.status === 'running' ? Math.min(1, (E08.vMax * k * Math.exp(-k * clock.t)) / (E08.vMax * E08.kWith) + (cat ? 0.05 : 0.04)) : 0;
  const at30 = Math.abs(clock.t - 30) < 0.01 && clock.status === 'paused';
  const fid = cat ? 'o2_with' : 'o2_without';
  const series = [false, true].filter((c) => done.includes(c) || (c === cat && started)).map((c) => ({
    name: c ? tr("MnO₂-мен") : tr("MnO₂-сіз"), color: c ? '#7C3AED' : '#64748B', points: sample((t) => e08Volume(t, c), c === cat && !done.includes(c) ? clock.t : 90, 60),
  }));
  const scaleValue = cat ? (filtered ? e08CatalystMassAfter(E08.mno2) : !started ? E08.mno2 : 0) : 0;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm font-semibold text-navy">{tr("Катализатор:")}</span>
        <Segmented label={tr("Катализатор")} options={[{ value: 'no', label: tr("MnO₂-сіз") }, { value: 'yes', label: tr("MnO₂-мен") }]} value={cat ? 'yes' : 'no'} onChange={(x) => setCat(x === 'yes')} disabled={clock.status === 'running'} />
      </div>
      <div className="overflow-hidden rounded-xl border border-line">
        <SceneSvg label={tr("Сутек асқын тотығы {0}. Оттек {1} мл.", cat ? tr("марганец оксидімен") : tr("катализаторсыз"), v)}>
          <Backdrop />
          <Flask x={170} y={330} liquid={0.4} color="#EEF6FA" stopper>
            <Bubbles x={-45} y={150} w={90} h={115} intensity={intensity} seed={cat ? 5 : 1} />
            {cat && started && <ellipse cx="0" cy="258" rx="26" ry="4" fill="#2B2B2B" />}
          </Flask>
          <Tube d="M 170 180 V 110 H 300" />
          <GasSyringe x={300} y={110} volume={v} max={50} length={240} label={tr("Оттек (O₂), мл")} />
          {cat && (
            <g>
              <text x="470" y="200" textAnchor="middle" fontSize="12" fontWeight="700" fill="#1A3A66">{filtered ? tr("Сүзілген, кептірілген MnO₂") : !started ? tr("MnO₂ (реакцияға дейін)") : tr("MnO₂ колбада")}</text>
              {(filtered || !started) && <ellipse cx="470" cy="258" rx="22" ry="6" fill="#2B2B2B" />}
              <DigitalScale x={470} y={264} value={scaleValue} width={170} />
            </g>
          )}
          {splint && (
            <g transform="translate(110 70)">
              <path d="M 0 0 L 60 40" stroke="#8B5E34" strokeWidth="4" strokeLinecap="round" />
              <ellipse cx="62" cy="42" rx={splint === 'bright' ? 9 : 4} ry={splint === 'bright' ? 14 : 5} fill={splint === 'bright' ? '#F59E0B' : '#B45309'} style={{ animation: 'flicker .4s infinite', transformBox: 'fill-box', transformOrigin: 'center' }} />
              <text x="80" y="20" fontSize="12" fontWeight="700" fill={splint === 'bright' ? '#B45309' : '#64748B'}>{splint === 'bright' ? tr("Шырпы жарқырап тұтанды!") : tr("Шырпы әлсіз бықсиды")}</text>
            </g>
          )}
          <text x="20" y="30" fontSize="14" fontWeight="700" fill="#0B2545">2H₂O₂ → 2H₂O + O₂</text>
        </SceneSvg>
      </div>
      <SimControls status={clock.status} t={clock.t} onPlay={clock.play} onPause={clock.pause} onReset={() => { clock.reset(); setSplint(null); setFiltered(false); }} onFinish={clock.finish} playLabel={cat ? tr("MnO₂ қосу") : tr("Бастау")} speed={clock.speed} onSpeed={clock.setSpeed} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Readout label={tr("Бөлінген оттек")} value={v.toFixed(1)} unit={tr("мл")} big />
        <div className="flex flex-col gap-1.5">
          <RecordButton disabled={!at30} done={!!measurements[fid]} onClick={() => record(fid, v.toFixed(1))}>{tr("30 с көрсеткішін жазу")}</RecordButton>
          <Button size="sm" variant="secondary" disabled={!started} onClick={() => setSplint(v > 10 ? 'bright' : 'weak')}>{tr("Бықсып тұрған шырпымен тексеру")}</Button>
          {cat && (
            <>
              <RecordButton disabled={started} done={!!measurements.mno2_before} onClick={() => record('mno2_before', E08.mno2.toFixed(2))}>{tr("MnO₂ «дейін» массасын жазу")}</RecordButton>
              <Button size="sm" variant="secondary" disabled={clock.status !== 'finished' || filtered} onClick={() => setFiltered(true)}>{tr("Сүзу және кептіру, таразыға қою")}</Button>
              <RecordButton disabled={!filtered} done={!!measurements.mno2_after} onClick={() => record('mno2_after', scaleValue.toFixed(2))}>{tr("MnO₂ «кейін» массасын жазу")}</RecordButton>
            </>
          )}
        </div>
      </div>
      <SimChart series={series} xLabel={tr("уақыт, с")} yLabel={tr("оттек көлемі, мл")} xDomain={[0, 90]} yDomain={[0, 50]} />
    </div>
  );
}
