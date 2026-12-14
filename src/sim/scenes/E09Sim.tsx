import { useState } from 'react';
import { Button } from '@/components/ui';
import { Backdrop, Beaker, Readout, SceneSvg } from '@/components/lab/equipment';
import { e09PhAtDilution, e09Reading, indicatorColor } from '../engines/e09';
import { RecordButton } from '../SimControls';
import { SimChart, sample } from '../SimChart';
import type { SimProps } from '../types';
import { tr } from '@/i18n';

const POINTS = [0, 100, 500];

export function E09Sim({ measurements, record, logRun }: SimProps) {
  const [water, setWater] = useState(0);
  const [logged, setLogged] = useState(false);
  const [exp, setExp] = useState(0);
  const ph = e09Reading(water);
  const add = (ml: number) => {
    setWater((w) => Math.min(1000, Math.max(0, w + ml)));
    if (!logged && ml > 0) { logRun(tr("Су қосылды")); setLogged(true); }
  };
  const fid = POINTS.includes(water) ? `ph_${water}` : '';
  const thoughtPh = e09PhAtDilution(10 ** exp);
  const fill = 0.12 + (water / 1000) * 0.78;
  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-xl border border-line">
        <SceneSvg label={tr("Сірке суының ерітіндісі, {0} мл су қосылды, pH {1}.", water, ph)}>
          <Backdrop />
          <Beaker x={250} y={330} w={200} h={250} liquid={fill} color={indicatorColor(ph)} label={tr("50 мл ерітінді + {0} мл су", water)} />
          <g transform="translate(420 90)">
            <rect width="170" height="120" rx="12" fill="#1F2937" />
            <rect x="14" y="14" width="142" height="54" rx="6" fill="#0F1A12" />
            <text x="146" y="54" textAnchor="end" fontSize="30" fontFamily="ui-monospace, Consolas, monospace" fill="#7CFFB2">{ph.toFixed(2)}</text>
            <text x="22" y="34" fontSize="11" fill="#7CFFB2">pH</text>
            <text x="85" y="96" textAnchor="middle" fontSize="12" fill="#E5E7EB" fontWeight="600">{tr("Виртуалды pH-метр")}</text>
            <path d="M 30 120 C 30 180, -110 150, -140 200" fill="none" stroke="#374151" strokeWidth="3" />
          </g>
          <g transform="translate(400 300)">
            {[...Array(14)].map((_, i) => <rect key={i} x={i * 16} y="0" width="16" height="14" fill={indicatorColor(i + 1)} />)}
            <text x="0" y="30" fontSize="10" fill="#64748B">1</text>
            <text x="96" y="30" fontSize="10" fill="#64748B">7</text>
            <text x="208" y="30" fontSize="10" fill="#64748B">14</text>
            <path d={`M ${(ph - 0.5) * 16} -6 l 5 -8 h -10 z`} fill="#0B2545" />
          </g>
          <text x="20" y="30" fontSize="14" fontWeight="700" fill="#0B2545">{tr("Қышқылды сумен сұйылту")}</text>
        </SceneSvg>
      </div>
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-white px-3 py-2">
        <Button size="sm" variant="teal" onClick={() => add(50)} disabled={water >= 1000}>{tr("+50 мл су")}</Button>
        <Button size="sm" variant="teal" onClick={() => add(100)} disabled={water >= 1000}>{tr("+100 мл су")}</Button>
        <label className="flex flex-1 items-center gap-2 text-sm font-semibold text-navy">
          {tr("Су көлемі")}
          <input type="range" min={0} max={1000} step={50} value={water} onChange={(e) => add(Number(e.target.value) - water)} className="flex-1" aria-label={tr("Қосылған су көлемі, мл")} />
          <span className="num w-16 text-right">{water} {tr("мл")}</span>
        </label>
        <Button size="sm" variant="secondary" onClick={() => setWater(0)}>{tr("Қайталау")}</Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <Readout label="pH" value={ph.toFixed(2)} big />
        <div className="flex items-center">
          <RecordButton disabled={!fid} done={!!measurements[fid]} onClick={() => record(fid, ph.toFixed(2))}>
            {fid ? tr("{0} мл үшін pH-ты жазу", water) : tr("Кестеге жазу үшін 0, 100 немесе 500 мл таңда")}
          </RecordButton>
        </div>
      </div>
      <SimChart series={[{ name: 'pH', color: '#B45309', points: sample(e09Reading, Math.max(water, 50), 40) }]} xLabel={tr("қосылған су, мл")} yLabel="pH" yDomain={[0, 14]} refY={{ y: 7, label: tr("бейтарап, pH 7") }} />
      <div className="rounded-xl border border-dashed border-navy-200 bg-[#F7F9FF] p-3">
        <p className="text-sm font-bold text-navy">{tr("Ойша тәжірибе: өте көп сұйылтсақ ше?")}</p>
        <label className="mt-2 flex items-center gap-3 text-sm">
          {tr("Сұйылту:")} <strong className="num">×10<sup>{exp}</sup></strong>
          <input type="range" min={0} max={9} value={exp} onChange={(e) => setExp(Number(e.target.value))} className="flex-1" aria-label={tr("Сұйылту дәрежесі")} />
          <span className="inline-block h-5 w-5 rounded" style={{ background: indicatorColor(thoughtPh) }} />
          <span className="num font-bold">pH {thoughtPh.toFixed(3)}</span>
        </label>
        <p className="mt-1 text-xs text-ink-mute">{tr("Мұндай көлемді нақты стақанға сыйғызу мүмкін емес — бұл модель арқылы ғана тексеріледі.")}</p>
      </div>
    </div>
  );
}
