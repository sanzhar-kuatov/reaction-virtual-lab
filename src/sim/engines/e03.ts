import { round } from './common';

/**
 * №3 Темір жүні жанғанда — ILLUSTRATIVE model (virtual only).
 * 2.00 g iron wool gains ≈ +25 % (partial oxidation by oxygen from air).
 * 2.00 g paper loses mass as CO₂ and water vapour leave (ash ≈ 0.15 g).
 */
export const E03 = { start: 2.0, ironGain: 0.5, paperAsh: 0.15, duration: 30 };

export function e03Iron(t: number) {
  return E03.start + E03.ironGain * (1 - Math.exp(-t / 6));
}
export function e03Paper(t: number) {
  return E03.start - (E03.start - E03.paperAsh) * (1 - Math.exp(-t / 5));
}
/** 0..1 burn progress. */
export const e03Progress = (t: number) => Math.min(1, 1 - Math.exp(-t / 6));
export const e03Reading = (t: number, material: 'iron' | 'paper') => round(material === 'iron' ? e03Iron(t) : e03Paper(t), 2);
