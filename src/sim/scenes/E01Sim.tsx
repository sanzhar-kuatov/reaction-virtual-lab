import { useEffect, useState } from 'react';
import { Button, Segmented } from '@/components/ui';
import { Backdrop, Beaker, SceneSvg } from '@/components/lab/equipment';
import { e01CanReverse, type E01Station } from '../engines/e01';
import { SimControls } from '../SimControls';
import type { SimProps } from '../types';
import { useSimClock } from '../useSimClock';
import { tr } from '@/i18n';

const ST: { id: E01Station; label: string; action: string; reverse: string; timeLabel: (p: number) => string }[] = [
  { id: 'a', label: tr("А) Мұздың еруі"), action: tr("Жылыту"), reverse: tr("Қайта қатыру"), timeLabel: (p) => tr("{0} мин", Math.round(p * 20)) },
  { id: 'ae', label: tr("Ә) Қағаздың жануы"), action: tr("Тұтату"), reverse: tr("Қағазды қайтару"), timeLabel: (p) => tr("{0} с", Math.round(p * 60)) },
  { id: 'b', label: tr("Б) Қанттың суда еруі"), action: tr("Араластыру"), reverse: tr("Суды буландыру"), timeLabel: (p) => tr("{0} мин", Math.round(p * 5)) },
  { id: 'v', label: tr("В) Шегенің таттануы"), action: tr("Уақытты жылдамдату"), reverse: tr("Шегені қайтару"), timeLabel: (p) => tr("{0} күн", Math.round(p * 14)) },
];

function Scene({ s, p, reversed }: { s: E01Station; p: number; reversed: boolean }) {
  const q = reversed ? 0 : p;
  if (s === 'a')
    return (
      <g>
        <Beaker x={320} y={330} w={170} h={150} liquid={0.05 + 0.4 * q} color="#D6ECF7" label={reversed ? tr("Қайта қатырылды: мұз") : q > 0.95 ? tr("Су (сол зат — H₂O)") : tr("Мұз → су")} />
        {[...Array(6)].map((_, i) => {
          const size = 34 * (1 - q * 0.95);
          return size > 2 ? <rect key={i} x={262 + (i % 3) * 40} y={300 - Math.floor(i / 3) * 34 - size + 26} width={size} height={size} rx="5" fill="#EAF6FD" stroke="#9CC9E3" /> : null;
        })}
      </g>
    );
  if (s === 'ae') {
    const w = 140 * (1 - q * 0.8);
    return (
      <g>
        <ellipse cx="320" cy="318" rx="110" ry="14" fill="#E2E8F0" stroke="#94A3B8" />
        <rect x={320 - w / 2} y="300" width={w} height="12" rx="2" fill={q > 0.6 ? '#3F3F46' : q > 0.1 ? '#A16207' : '#F8F5EC'} stroke="#78716C" />
        {q > 0.05 && q < 0.92 && (
          <g style={{ animation: 'flicker .35s infinite', transformBox: 'fill-box', transformOrigin: 'bottom' }}>
            <path d={`M ${300} 300 q 20 -70 22 -90 q 18 40 22 90 z`} fill="#F59E0B" opacity="0.9" />
            <path d={`M ${310} 300 q 10 -40 12 -55 q 10 25 12 55 z`} fill="#FDE68A" />
          </g>
        )}
        {q > 0.05 && [...Array(8)].map((_, i) => <circle key={i} cx={300 + (i % 4) * 14} cy={190} r="7" fill="#94A3B8" opacity="0.5" style={{ animation: `rise ${2 + (i % 3) * 0.5}s linear ${-i * 0.4}s infinite` }} />)}
        {q > 0.6 && <text x="320" y="350" textAnchor="middle" fontSize="12" fill="#1A3A66" fontWeight="600">{tr("Күл қалды; газ бен түтін ұшты")}</text>}
      </g>
    );
  }
  if (s === 'b')
    return (
      <g>
        <Beaker x={320} y={330} w={170} h={150} liquid={reversed ? 0.02 : 0.6} color="#E3F1F8" label={reversed ? tr("Су буланды: қант кристалдары қайта шықты") : tr("Қант + су")} />
        {!reversed && [...Array(5)].map((_, i) => { const sz = 22 * (1 - q); return sz > 1.5 ? <rect key={i} x={265 + i * 24} y={300 - sz} width={sz} height={sz} fill="#fff" stroke="#CBD5E1" /> : null; })}
        {reversed && [...Array(14)].map((_, i) => <rect key={i} x={250 + i * 10} y={316 - (i % 3) * 4} width="7" height="7" fill="#fff" stroke="#94A3B8" transform={`rotate(${i * 23} ${253 + i * 10} ${320})`} />)}
      </g>
    );
  return (
    <g>
      <ellipse cx="320" cy="318" rx="130" ry="16" fill="#E2E8F0" stroke="#94A3B8" />
      <rect x="200" y="300" width="240" height="12" rx="4" fill="#CBD5E1" opacity="0.8" />
      <text x="320" y="345" textAnchor="middle" fontSize="11" fill="#64748B">{tr("дымқыл мата (су + ауадағы оттек)")}</text>
      <rect x="230" y="286" width="170" height="10" rx="2" fill="#9CA3AF" />
      <path d="M 400 280 L 420 291 L 400 302 z" fill="#9CA3AF" />
      <rect x="220" y="280" width="12" height="22" rx="2" fill="#9CA3AF" />
      {[...Array(12)].map((_, i) => <circle key={i} cx={240 + ((i * 37) % 160)} cy={288 + (i % 3) * 3} r={5 + (i % 3) * 2} fill="#B45309" opacity={Math.max(0, q * 1.3 - (i / 12) * 0.5)} />)}
    </g>
  );
}

export function E01Sim({ logRun }: SimProps) {
  const [s, setS] = useState<E01Station>('a');
  const [reversed, setReversed] = useState(false);
  const [msg, setMsg] = useState('');
  const st = ST.find((x) => x.id === s)!;
  const clock = useSimClock({ duration: 10, speed: 1, onFinish: () => logRun(st.label) });
  useEffect(() => { clock.reset(); setReversed(false); setMsg(''); }, [s]); // eslint-disable-line react-hooks/exhaustive-deps
  const p = clock.t / 10;
  return (
    <div className="space-y-3">
      <Segmented label={tr("Құбылыс")} options={ST.map((x) => ({ value: x.id, label: x.label }))} value={s} onChange={(x) => setS(x as E01Station)} disabled={clock.status === 'running'} />
      <div className="overflow-hidden rounded-xl border border-line">
        <SceneSvg label={tr("{0}. Модель уақыты {1}.", st.label, st.timeLabel(p))}>
          <Backdrop />
          <Scene s={s} p={p} reversed={reversed} />
          <text x="20" y="30" fontSize="15" fontWeight="700" fill="#0B2545">{st.label}</text>
          <text x="20" y="50" fontSize="12" fill="#64748B">{tr("Уақыт:")} {st.timeLabel(p)} {s === 'v' && tr("(жылдамдатылған)")}</text>
        </SceneSvg>
      </div>
      <SimControls status={clock.status} t={clock.t} onPlay={clock.play} onPause={clock.pause} onReset={() => { clock.reset(); setReversed(false); setMsg(''); }} onFinish={clock.finish} playLabel={st.action} />
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="secondary" disabled={clock.status !== 'finished' || reversed} onClick={() => { if (e01CanReverse(s)) { setReversed(true); setMsg(tr("Бастапқы зат қайтарылды — жаңа зат түзілмеген.")); } else setMsg(tr("Бастапқы затты қайтару мүмкін емес — басқа зат түзілді.")); }}>
          {st.reverse}
        </Button>
        {msg && <span className="text-sm font-semibold text-navy" role="status">{msg}</span>}
      </div>
      <p className="text-xs text-ink-mute">{tr("Әр құбылысты жүргізіп, байқаған белгілерді оң жақтағы кестеде белгіле: түс, газ, жарық пен жылу, жаңа зат, бастапқы затты қайтару мүмкіндігі.")}</p>
    </div>
  );
}
