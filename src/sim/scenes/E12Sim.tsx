import { useEffect, useState } from 'react';
import { Segmented } from '@/components/ui';
import { Backdrop, Beaker, Bubbles, Readout, SceneSvg, Thermometer } from '@/components/lab/equipment';
import { E12, e12Reading, e12Temp } from '../engines/e12';
import { RecordButton, SimControls } from '../SimControls';
import { SimChart, sample } from '../SimChart';
import type { SimProps } from '../types';
import { useSimClock } from '../useSimClock';
import { tr } from '@/i18n';

type W = 'a' | 'ae';
const NAME: Record<W, string> = { a: tr("А) Mg + тұз қышқылы"), ae: tr("Ә) ас содасы + лимон қышқылы") };

export function E12Sim({ measurements, record, logRun }: SimProps) {
  const [w, setW] = useState<W>('a');
  const [done, setDone] = useState<W[]>([]);
  const clock = useSimClock({ duration: E12.duration, speed: 2, onFinish: () => { setDone((d) => [...new Set([...d, w])]); logRun(NAME[w]); } });
  useEffect(() => { clock.reset(); }, [w]); // eslint-disable-line react-hooks/exhaustive-deps
  const started = clock.status !== 'idle';
  const T = e12Reading(started ? clock.t : 0, w);
  const series = (['a', 'ae'] as W[]).filter((x) => done.includes(x) || (x === w && started)).map((x) => ({
    name: x === 'a' ? tr("А") : tr("Ә"), color: x === 'a' ? '#DC2626' : '#2563EB', points: sample((t) => e12Temp(t, x), x === w && !done.includes(x) ? clock.t : E12.duration, 50),
  }));
  const warm = T - E12.start;
  return (
    <div className="space-y-3">
      <Segmented label={tr("Тәжірибе")} options={[{ value: 'a', label: NAME.a }, { value: 'ae', label: NAME.ae }]} value={w} onChange={(x) => setW(x as W)} disabled={clock.status === 'running'} />
      <div className="overflow-hidden rounded-xl border border-line">
        <SceneSvg label={tr("{0}. Температура {1} градус.", NAME[w], T)}>
          <Backdrop />
          <Beaker x={260} y={330} w={190} h={170} liquid={0.6} color={warm > 1 ? '#FDE2D6' : warm < -1 ? '#D9E8FB' : '#EAF2F8'}>
            <Bubbles x={-70} y={-110} w={140} h={95} intensity={clock.status === 'running' ? 0.7 : 0} seed={w === 'a' ? 2 : 8} />
          </Beaker>
          <Thermometer x={420} y={310} value={T} min={10} max={35} height={220} />
          <text x="470" y="140" fontSize="28" fontWeight="800" fill={warm > 1 ? '#DC2626' : warm < -1 ? '#2563EB' : '#0B2545'} className="num">{T.toFixed(1)} °C</text>
          {started && Math.abs(warm) > 1 && (
            <g>
              {[...Array(4)].map((_, i) => (
                <path key={i} d={warm > 0 ? `M ${190 + i * 45} 150 q 8 -14 0 -28 q -8 -14 0 -28` : `M ${190 + i * 45} 110 q 8 14 0 28 q -8 14 0 28`} fill="none" stroke={warm > 0 ? '#F97316' : '#60A5FA'} strokeWidth="3" opacity={Math.min(1, Math.abs(warm) / 5)} />
              ))}
              <text x="260" y="70" textAnchor="middle" fontSize="13" fontWeight="700" fill={warm > 0 ? '#C2410C' : '#1D4ED8'}>{warm > 0 ? tr("Жылу ерітіндіге бөлінеді") : tr("Жылу ерітіндіден сіңіріледі")}</text>
            </g>
          )}
          <text x="20" y="30" fontSize="14" fontWeight="700" fill="#0B2545">{NAME[w]}</text>
        </SceneSvg>
      </div>
      <SimControls status={clock.status} t={clock.t} onPlay={clock.play} onPause={clock.pause} onReset={clock.reset} onFinish={clock.finish} playLabel={tr("Араластыру")} />
      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <Readout label={tr("Термометр")} value={T.toFixed(1)} unit="°C" big />
        <div className="flex flex-col justify-center gap-1.5">
          <RecordButton disabled={started} done={!!measurements[`${w}_before`]} onClick={() => record(`${w}_before`, T.toFixed(1))}>{tr("«Дейін» кестеге жазу")}</RecordButton>
          <RecordButton disabled={clock.status !== 'finished'} done={!!measurements[`${w}_after`]} onClick={() => record(`${w}_after`, T.toFixed(1))}>{tr("«Кейін» кестеге жазу")}</RecordButton>
        </div>
      </div>
      <SimChart series={series} xLabel={tr("уақыт, с")} yLabel={tr("температура, °C")} xDomain={[0, E12.duration]} yDomain={[12, 32]} refY={{ y: E12.start, label: tr("бастапқы") }} />
    </div>
  );
}
