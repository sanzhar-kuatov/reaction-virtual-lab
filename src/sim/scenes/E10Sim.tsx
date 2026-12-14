import { useEffect, useState } from 'react';
import { Button, Segmented, Tabs } from '@/components/ui';
import { Backdrop, Beaker, Bubbles, Readout, SceneSvg } from '@/components/lab/equipment';
import { CO2_SOLUBILITY, E10, e10GasReleased, SALT_SOLUBILITY, saltSolubility, SUGAR_SOLUBILITY, sugarSolubility } from '../engines/e10';
import { RecordButton, SimControls } from '../SimControls';
import { SimChart } from '../SimChart';
import type { SimProps } from '../types';
import { useSimClock } from '../useSimClock';
import { tr } from '@/i18n';

function Bottle({ x, label, T, t, open }: { x: number; label: string; T: number; t: number; open: boolean }) {
  const released = e10GasReleased(t, T);
  const max = 900;
  const intensity = open ? Math.min(1, (e10GasReleased(t + 1, T) - released) / 12) : 0;
  return (
    <g transform={`translate(${x} 0)`}>
      <path d="M -40 320 V 170 q 0 -30 25 -45 V 95 h 30 v 30 q 25 15 25 45 V 320 z" fill={T < 10 ? '#DBEAFE' : '#E6F4EA'} stroke="#7B93AD" strokeWidth="2" />
      {!open && <rect x="-18" y="84" width="36" height="14" rx="3" fill="#0E9F8E" />}
      <Bubbles x={-35} y={150} w={70} h={165} intensity={intensity} seed={T} />
      {/* collected gas balloon */}
      {open && <ellipse cx="0" cy={88 - Math.min(40, released / 25)} rx={8 + Math.min(34, released / 30)} ry={8 + Math.min(40, released / 25)} fill="#FDE68A" stroke="#D97706" opacity="0.85" />}
      <text y="345" textAnchor="middle" fontSize="13" fontWeight="700" fill="#1A3A66">{label}</text>
      <text y="362" textAnchor="middle" fontSize="11" fill="#64748B">{T} °C</text>
      <rect x="-40" y="320" width={80 * Math.min(1, released / max)} height="4" fill="#D97706" />
    </g>
  );
}

export function E10Sim({ measurements, record, logRun }: SimProps) {
  const [tab, setTab] = useState<'gas' | 'solid'>('gas');
  const clock = useSimClock({ duration: 60, speed: 2, onFinish: () => logRun(tr("Газдалған су: суық және жылы")) });
  const opened = clock.status !== 'idle';
  const cold = opened ? e10GasReleased(clock.t, E10.cold) : 0;
  const warm = opened ? e10GasReleased(clock.t, E10.warm) : 0;

  const [sub, setSub] = useState<'sugar' | 'salt'>('sugar');
  const [temp, setTemp] = useState<'cold' | 'warm'>('cold');
  const [spoons, setSpoons] = useState(0);
  const T = temp === 'cold' ? E10.waterCold : E10.waterWarm;
  const sol = sub === 'sugar' ? sugarSolubility(T) : saltSolubility(T);
  const step = sub === 'sugar' ? 20 : 4;
  const added = spoons * step;
  const dissolved = Math.min(added, sol);
  const saturated = added > sol;
  useEffect(() => { setSpoons(0); }, [sub, temp]);
  const fid = `${sub}_${temp}`;

  return (
    <div className="space-y-3">
      <Tabs label={tr("Тәжірибе бөлімі")} value={tab} onChange={setTab} tabs={[{ id: 'gas', label: tr("1. Газдалған су") }, { id: 'solid', label: tr("2. Қант пен ас тұзы") }]} />
      {tab === 'gas' ? (
        <>
          <div className="overflow-hidden rounded-xl border border-line">
            <SceneSvg label={tr("Суық бөтелкеден {0} мл, жылы бөтелкеден {1} мл газ бөлінді.", cold, warm)}>
              <Backdrop />
              <Bottle x={210} label={tr("Суық (тоңазытқыштан)")} T={E10.cold} t={clock.t} open={opened} />
              <Bottle x={430} label={tr("Жылы (бөлмеде)")} T={E10.warm} t={clock.t} open={opened} />
              <text x="20" y="30" fontSize="14" fontWeight="700" fill="#0B2545">{tr("Екі бөтелкені бір мезетте ашамыз")}</text>
              <text x="20" y="50" fontSize="11" fill="#64748B">{tr("Шар — бөлінген көмірқышқыл газын жинайды")}</text>
            </SceneSvg>
          </div>
          <SimControls status={clock.status} t={clock.t} onPlay={clock.play} onPause={clock.pause} onReset={clock.reset} onFinish={clock.finish} playLabel={tr("Бөтелкелерді ашу")} />
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Readout label={tr("Суық: бөлінген газ")} value={cold.toFixed(0)} unit={tr("мл")} />
              <RecordButton disabled={clock.status !== 'finished'} done={!!measurements.gas_cold} onClick={() => record('gas_cold', cold.toFixed(0))}>{tr("60 с мәнін жазу")}</RecordButton>
            </div>
            <div className="space-y-1.5">
              <Readout label={tr("Жылы: бөлінген газ")} value={warm.toFixed(0)} unit={tr("мл")} />
              <RecordButton disabled={clock.status !== 'finished'} done={!!measurements.gas_warm} onClick={() => record('gas_warm', warm.toFixed(0))}>{tr("60 с мәнін жазу")}</RecordButton>
            </div>
          </div>
          <SimChart series={[{ name: tr("CO₂ ерігіштігі"), color: '#2563EB', points: CO2_SOLUBILITY.map(([x, y]) => ({ x, y })) }]} xLabel={tr("температура, °C")} yLabel={tr("ерігіштік, г/л")} xDomain={[0, 60]} yDomain={[0, 3.5]} />
        </>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <Segmented label={tr("Зат")} options={[{ value: 'sugar', label: tr("Қант") }, { value: 'salt', label: tr("Ас тұзы") }]} value={sub} onChange={(v) => setSub(v as 'sugar' | 'salt')} />
            <Segmented label={tr("Су")} options={[{ value: 'cold', label: tr("Суық су ({0} °C)", E10.waterCold) }, { value: 'warm', label: tr("Жылы су ({0} °C)", E10.waterWarm) }]} value={temp} onChange={(v) => setTemp(v as 'cold' | 'warm')} />
          </div>
          <div className="overflow-hidden rounded-xl border border-line">
            <SceneSvg label={tr("{0}, {1} градус суда. {2} грамм қосылды.", sub === 'sugar' ? tr("Қант") : tr("Ас тұзы"), T, added)}>
              <Backdrop />
              <Beaker x={260} y={330} w={200} h={200} liquid={0.6} color={temp === 'cold' ? '#DBEAFE' : '#FEE2D5'} label={tr("100 г су, {0} °C", T)}>
                {saturated && [...Array(Math.min(30, Math.round((added - sol) / step) * 4 + 4))].map((_, i) => <rect key={i} x={-85 + ((i * 23) % 170)} y={-10 - (i % 3) * 5} width="7" height="7" fill="#fff" stroke="#94A3B8" />)}
              </Beaker>
              <g transform="translate(430 120)">
                <text fontSize="13" fontWeight="700" fill="#1A3A66">{tr("Қосылды:")} {added} {tr("г")}</text>
                <text y="22" fontSize="13" fill="#1A3A66">{tr("Еріді:")} {dissolved.toFixed(1)} {tr("г")}</text>
                <text y="48" fontSize="13" fontWeight="700" fill={saturated ? '#B91C1C' : '#15803D'}>{saturated ? tr("Қаныққан: енді ерімейді") : tr("Әлі ериді")}</text>
              </g>
              <text x="20" y="30" fontSize="14" fontWeight="700" fill="#0B2545">{tr("Ерігіштікті анықтау: қаныққанша қосамыз")}</text>
            </SceneSvg>
          </div>
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-white px-3 py-2">
            <Button size="sm" variant="teal" disabled={saturated} onClick={() => { setSpoons((s) => s + 1); if (spoons === 0) logRun(`${sub === 'sugar' ? tr("Қант") : tr("Тұз")}, ${T} °C`); }}>+{step} {tr("г қосып араластыру")}</Button>
            <Button size="sm" variant="secondary" disabled={saturated} onClick={() => { setSpoons(Math.ceil(sol / step) + 1); logRun(`${sub === 'sugar' ? tr("Қант") : tr("Тұз")}, ${T} °C`); }}>{tr("Қаныққанша қосу")}</Button>
            <Button size="sm" variant="secondary" onClick={() => setSpoons(0)}>{tr("Қайталау")}</Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
            <Readout label={tr("Ерігіштік (100 г суда)")} value={saturated ? sol.toFixed(1) : '—'} unit={tr("г")} big />
            <div className="flex items-center">
              <RecordButton disabled={!saturated} done={!!measurements[fid]} onClick={() => record(fid, sol.toFixed(1))}>{tr("Ерігіштікті кестеге жазу")}</RecordButton>
            </div>
          </div>
          <SimChart
            series={[
              { name: tr("Қант"), color: '#7C3AED', points: SUGAR_SOLUBILITY.map(([x, y]) => ({ x, y })) },
              { name: tr("Ас тұзы"), color: '#0E9F8E', points: SALT_SOLUBILITY.map(([x, y]) => ({ x, y })) },
            ]}
            xLabel={tr("температура, °C")} yLabel={tr("ерігіштік, г/100 г су")} xDomain={[0, 80]} yDomain={[0, 380]}
          />
        </>
      )}
      <p className="text-xs text-ink-mute">{tr("Ерігіштік мәндері — оқулықтағы шамамен алынған анықтамалық мәндер; газ көлемі — иллюстрациялық модель.")}</p>
    </div>
  );
}
