import { useState } from 'react';
import { Button } from '@/components/ui';
import { Backdrop, Beaker, Readout, SceneSvg } from '@/components/lab/equipment';
import { ACTIVITY_SERIES, e11State } from '../engines/e11';
import { SimControls } from '../SimControls';
import type { SimProps } from '../types';
import { useSimClock } from '../useSimClock';
import { tr } from '@/i18n';

const mix = (a: [number, number, number], b: [number, number, number], f: number) => `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * f)).join(',')})`;

export function E11Sim({ logRun }: SimProps) {
  const clock = useSimClock({ duration: 60, speed: 3, onFinish: () => logRun(tr("Fe → CuSO₄ және Cu → FeSO₄")) });
  const [zoom, setZoom] = useState(false);
  const started = clock.status !== 'idle';
  const t = started ? clock.t : 0;
  const s1 = e11State('fe-cuso4', t);
  const s2 = e11State('cu-feso4', t);
  const blue = mix([200, 230, 200], [70, 140, 220], s1.blue);
  const nailY = started ? 170 : 60;
  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-xl border border-line">
        <SceneSvg label={tr("1-стақан: темір шеге мыс сульфатында. 2-стақан: мыс сым темір сульфатында. Уақыт {0} мин.", Math.round(t))}>
          <Backdrop />
          <Beaker x={190} y={330} w={160} h={190} liquid={0.7} color={blue} label={tr("1-стақан: CuSO₄")} />
          <g transform={`translate(190 ${nailY})`}>
            <rect x="-6" y="0" width="12" height="140" rx="2" fill="#9CA3AF" />
            <rect x="-14" y="-6" width="28" height="8" rx="2" fill="#9CA3AF" />
            <rect x="-6" y={140 - 115 * s1.coating} width="12" height={115 * s1.coating} rx="2" fill="#C2410C" opacity={0.25 + 0.7 * s1.coating} />
            <path d="M -6 140 l 6 14 l 6 -14 z" fill={s1.coating > 0.3 ? '#C2410C' : '#9CA3AF'} />
          </g>
          <Beaker x={450} y={330} w={160} h={190} liquid={0.7} color="#DDEFD9" label={tr("2-стақан: FeSO₄")} />
          <g transform={`translate(450 ${nailY})`}>
            <path d="M 0 0 v 150" stroke="#C2410C" strokeWidth="5" />
            <path d="M 0 0 q -10 -12 6 -18" stroke="#C2410C" strokeWidth="5" fill="none" />
          </g>
          <g transform="translate(150 22)">
            {ACTIVITY_SERIES.map((m, i) => (
              <g key={m} transform={`translate(${i * 24} 0)`}>
                <rect width="22" height="20" rx="4" fill={m === 'Fe' ? '#1E3A8A' : m === 'Cu' ? '#C2410C' : '#E2E8F0'} />
                <text x="11" y="14" textAnchor="middle" fontSize="10" fontWeight="700" fill={m === 'Fe' || m === 'Cu' ? '#fff' : '#475569'}>{m}</text>
              </g>
            ))}
            <text x="0" y="34" fontSize="10" fill="#64748B">{tr("← белсендірек · металдардың белсенділік қатары · белсенділігі төмен →")}</text>
          </g>
          {zoom && started && (
            <g transform="translate(20 70)">
              <rect width="120" height="120" rx="60" fill="#fff" stroke="#0B2545" strokeWidth="2" />
              <rect x="40" y="10" width="40" height="100" fill={s1.coating > 0.2 ? '#C2410C' : '#9CA3AF'} />
              {s1.coating > 0.2 && [...Array(14)].map((_, i) => <circle key={i} cx={42 + ((i * 11) % 36)} cy={18 + ((i * 17) % 86)} r="3" fill="#EA7A4B" />)}
              <text x="60" y="138" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0B2545">{tr("шегенің беті (үлкейтілген)")}</text>
            </g>
          )}
        </SceneSvg>
      </div>
      <SimControls status={clock.status} t={clock.t} onPlay={clock.play} onPause={clock.pause} onReset={clock.reset} onFinish={clock.finish} playLabel={tr("Металдарды салу")} />
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="secondary" disabled={!started} onClick={() => setZoom((z) => !z)}>{zoom ? tr("Лупаны жабу") : tr("Шегенің бетін лупамен қарау")}</Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Readout label={tr("1-стақан: ерітінді түсінің қанықтығы")} value={`${Math.round(s1.blue * 100)}`} unit={tr("% (бастапқыдан)")} />
        <Readout label={tr("2-стақан: өзгеріс")} value={s2.reacts ? tr("бар") : started ? tr("байқалмайды") : '—'} />
      </div>
      <p className="text-xs text-ink-mute">{tr("Модельде уақыт жылдамдатылған (модель секунды ≈ нақты минут). Бақылағаныңды кестеге өз сөзіңмен жаз: шегенің беті, ерітінді түсі, 2-стақандағы өзгеріс.")}</p>
    </div>
  );
}
