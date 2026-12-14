import type { ReactNode } from 'react';
import { SimBadge } from '@/components/ui';
import { tr } from '@/i18n';

/** Shared SVG laboratory equipment. All coordinates are in the parent SVG's user space. */

/** Shared SVG laboratory equipment. All coordinates are in the parent SVG's user space. */

const GLASS = '#E9F2F8';
const GLASS_STROKE = '#7B93AD';

export function Defs() {
  return (
    <defs>
      <linearGradient id="glass" x1="0" x2="1">
        <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.9" />
        <stop offset="0.5" stopColor={GLASS} stopOpacity="0.55" />
        <stop offset="1" stopColor="#FFFFFF" stopOpacity="0.8" />
      </linearGradient>
      <linearGradient id="bench" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#D9E1EE" />
        <stop offset="1" stopColor="#C3CEDF" />
      </linearGradient>
      <linearGradient id="metal" x1="0" x2="1">
        <stop offset="0" stopColor="#8A97A8" />
        <stop offset="0.5" stopColor="#D3DAE3" />
        <stop offset="1" stopColor="#7D8A9B" />
      </linearGradient>
      <pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse">
        <path d="M24 0H0V24" fill="none" stroke="#E5EBF3" strokeWidth="1" />
      </pattern>
    </defs>
  );
}

export function Backdrop({ w = 640, h = 400, benchY = 330 }: { w?: number; h?: number; benchY?: number }) {
  return (
    <g>
      <rect width={w} height={h} fill="#F8FAFD" />
      <rect width={w} height={benchY} fill="url(#grid)" />
      <rect y={benchY} width={w} height={h - benchY} fill="url(#bench)" />
      <rect y={benchY} width={w} height="3" fill="#AEBBD0" />
    </g>
  );
}

/** Erlenmeyer flask. Origin = bottom centre. */
/** Erlenmeyer flask. Origin = bottom centre. */
export function Flask({ x, y, scale = 1, liquid = 0.35, color = '#BFE3F2', stopper = false, children }: { x: number; y: number; scale?: number; liquid?: number; color?: string; stopper?: boolean; children?: ReactNode }) {
  const w = 120;
  const h = 150;
  const neck = 26;
  const body = `M ${-neck / 2} ${-h} L ${-neck / 2} ${-h + 50} L ${-w / 2} -10 Q ${-w / 2} 0 ${-w / 2 + 10} 0 L ${w / 2 - 10} 0 Q ${w / 2} 0 ${w / 2} -10 L ${neck / 2} ${-h + 50} L ${neck / 2} ${-h} Z`;
  const ly = -10 - liquid * (h - 60);
  const halfAt = (yy: number) => neck / 2 + ((w / 2 - neck / 2) * (yy - (-h + 50))) / (-10 - (-h + 50));
  const lw = halfAt(ly);
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <clipPath id={`fl-${x}-${y}`}>
        <path d={body} />
      </clipPath>
      <path d={body} fill="url(#glass)" />
      <g clipPath={`url(#fl-${x}-${y})`}>
        <path d={`M ${-lw} ${ly} L ${lw} ${ly} L ${w / 2} 0 L ${-w / 2} 0 Z`} fill={color} opacity="0.85" />
        <rect x={-w / 2} y={ly - 1} width={w} height="3" fill="#fff" opacity="0.5" />
        {children}
      </g>
      <path d={body} fill="none" stroke={GLASS_STROKE} strokeWidth="2.2" strokeLinejoin="round" />
      <path d={`M ${-neck / 2 - 4} ${-h} h ${neck + 8}`} stroke={GLASS_STROKE} strokeWidth="3" strokeLinecap="round" />
      <path d={`M ${-w / 2 + 14} -18 L ${-neck / 2 - 2} ${-h + 58}`} stroke="#fff" strokeWidth="3" opacity="0.7" strokeLinecap="round" />
      {stopper && <rect x={-neck / 2 - 3} y={-h - 18} width={neck + 6} height="22" rx="4" fill="#5B4636" />}
    </g>
  );
}

/** Beaker. Origin = bottom centre. */
/** Beaker. Origin = bottom centre. */
export function Beaker({ x, y, w = 110, h = 130, liquid = 0.55, color = '#CFE8F3', children, label }: { x: number; y: number; w?: number; h?: number; liquid?: number; color?: string; children?: ReactNode; label?: string }) {
  const lh = liquid * (h - 14);
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M ${-w / 2} ${-h} L ${-w / 2} -6 Q ${-w / 2} 0 ${-w / 2 + 6} 0 L ${w / 2 - 6} 0 Q ${w / 2} 0 ${w / 2} -6 L ${w / 2} ${-h}`} fill="url(#glass)" />
      <rect x={-w / 2 + 2} y={-lh - 2} width={w - 4} height={lh} rx="4" fill={color} opacity="0.88" />
      {children}
      <path d={`M ${-w / 2 - 6} ${-h} L ${-w / 2} ${-h} L ${-w / 2} -6 Q ${-w / 2} 0 ${-w / 2 + 6} 0 L ${w / 2 - 6} 0 Q ${w / 2} 0 ${w / 2} -6 L ${w / 2} ${-h}`} fill="none" stroke={GLASS_STROKE} strokeWidth="2.2" strokeLinejoin="round" />
      {[0.25, 0.5, 0.75].map((f) => (
        <path key={f} d={`M ${w / 2 - 16} ${-f * h} h 10`} stroke={GLASS_STROKE} strokeWidth="1.2" />
      ))}
      {label && (
        <text y="22" textAnchor="middle" fontSize="13" fontWeight="600" fill="#1A3A66">
          {label}
        </text>
      )}
    </g>
  );
}

/** Rising bubbles inside a region; count ∝ intensity (0..1). Uses CSS animation. */
/** Rising bubbles inside a region; count ∝ intensity (0..1). Uses CSS animation. */
export function Bubbles({ x, y, w, h, intensity, color = '#FFFFFF', seed = 1 }: { x: number; y: number; w: number; h: number; intensity: number; color?: string; seed?: number }) {
  const n = Math.round(Math.max(0, Math.min(1, intensity)) * 18);
  const items = Array.from({ length: n }, (_, i) => {
    const r = ((i * 9301 + seed * 49297) % 233280) / 233280;
    const r2 = ((i * 4271 + seed * 1931) % 1000) / 1000;
    return { cx: x + r * w, r: 2 + r2 * 3.5, delay: -(r2 * 2.4), dur: 1.4 + r * 1.4 };
  });
  return (
    <g aria-hidden="true">
      {items.map((b, i) => (
        <circle
          key={i}
          cx={b.cx}
          cy={y + h}
          r={b.r}
          fill={color}
          stroke="#9FB6CC"
          strokeWidth="0.8"
          style={{ animation: `rise ${b.dur}s linear ${b.delay}s infinite`, transformBox: 'fill-box' }}
        />
      ))}
    </g>
  );
}

/** Digital balance. Origin = top centre of the plate. */
/** Digital balance. Origin = top centre of the plate. */
export function DigitalScale({ x, y, value, unit = tr("г"), width = 200, digits = 2 }: { x: number; y: number; value: number; unit?: string; width?: number; digits?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-width / 2 + 10} y="0" width={width - 20} height="8" rx="3" fill="url(#metal)" />
      <path d={`M ${-width / 2} 8 h ${width} l -8 46 h ${-(width - 16)} z`} fill="#26364D" />
      <rect x={-56} y="18" width="112" height="28" rx="4" fill="#0F1A12" />
      <text x="48" y="39" textAnchor="end" fontSize="19" fontFamily="ui-monospace, Consolas, monospace" fill="#7CFFB2" className="num">
        {value.toFixed(digits)}
      </text>
      <text x={-50} y="39" fontSize="11" fill="#7CFFB2" opacity="0.8">
        {unit}
      </text>
    </g>
  );
}

/** Vertical thermometer. Origin = bulb centre. */
/** Vertical thermometer. Origin = bulb centre. */
export function Thermometer({ x, y, value, min = 0, max = 40, height = 200 }: { x: number; y: number; value: number; min?: number; max?: number; height?: number }) {
  const f = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const ticks = [];
  for (let v = min; v <= max; v += 5) ticks.push(v);
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-9" y={-height} width="18" height={height} rx="9" fill="#fff" stroke={GLASS_STROKE} strokeWidth="2" />
      <rect x="-4" y={-12 - f * (height - 24)} width="8" height={12 + f * (height - 24)} rx="4" fill="#DC2626" />
      <circle r="15" fill="#DC2626" stroke={GLASS_STROKE} strokeWidth="2" />
      {ticks.map((v) => {
        const ty = -12 - ((v - min) / (max - min)) * (height - 24);
        return (
          <g key={v}>
            <path d={`M 10 ${ty} h 7`} stroke="#4C6A96" strokeWidth="1.3" />
            <text x="21" y={ty + 4} fontSize="10" fill="#4C6A96">
              {v}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** Horizontal gas syringe connected by a tube. Origin = left end of barrel. */
/** Horizontal gas syringe connected by a tube. Origin = left end of barrel. */
export function GasSyringe({ x, y, volume, max = 100, length = 220, label }: { x: number; y: number; volume: number; max?: number; length?: number; label?: string }) {
  const f = Math.max(0, Math.min(1, volume / max));
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="0" y="-14" width={length} height="28" rx="4" fill="url(#glass)" stroke={GLASS_STROKE} strokeWidth="2" />
      <rect x="2" y="-12" width={f * (length - 4)} height="24" fill="#E6F6F3" />
      <rect x={2 + f * (length - 4)} y="-12" width="8" height="24" fill="#4C6A96" />
      <rect x={10 + f * (length - 4)} y="-3" width={length * 0.55} height="6" fill="#8A97A8" />
      {ticks.map((tk) => (
        <g key={tk}>
          <path d={`M ${2 + tk * (length - 4)} -14 v 8`} stroke="#4C6A96" strokeWidth="1.3" />
          <text x={2 + tk * (length - 4)} y="-19" textAnchor="middle" fontSize="10" fill="#4C6A96">
            {Math.round(tk * max)}
          </text>
        </g>
      ))}
      {label && (
        <text x={length / 2} y="34" textAnchor="middle" fontSize="12" fontWeight="600" fill="#1A3A66">
          {label}
        </text>
      )}
    </g>
  );
}

export function Tube({ d }: { d: string }) {
  return <path d={d} fill="none" stroke="#7B93AD" strokeWidth="5" strokeLinecap="round" opacity="0.8" />;
}

/** HTML readout card shown beside a simulation. */
/** HTML readout card shown beside a simulation. */
export function Readout({ label, value, unit, tone = '#0B2545', big }: { label: string; value: string; unit?: string; tone?: string; big?: boolean }) {
  return (
    <div className="rounded-xl border border-line bg-white px-3 py-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-ink-mute">{label}</span>
        <SimBadge />
      </div>
      <div className={`num font-bold ${big ? 'text-3xl' : 'text-xl'}`} style={{ color: tone }} aria-live="polite">
        {value}
        {unit && <span className="ml-1 text-sm font-semibold text-ink-mute">{unit}</span>}
      </div>
    </div>
  );
}

export function SceneSvg({ children, label, viewBox = '0 0 640 400', className }: { children: ReactNode; label: string; viewBox?: string; className?: string }) {
  return (
    <svg viewBox={viewBox} role="img" aria-label={label} className={className ?? 'h-auto w-full rounded-xl'} preserveAspectRatio="xMidYMid meet">
      <Defs />
      {children}
    </svg>
  );
}
