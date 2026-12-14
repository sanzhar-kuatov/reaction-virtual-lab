/**
 * №4 Артық қалатын зат — exact particle model of 2H₂ + O₂ → 2H₂O.
 */
export interface E04Result {
  water: number;
  leftH2: number;
  leftO2: number;
  atomsBefore: { H: number; O: number };
  atomsAfter: { H: number; O: number };
  limiting: 'H2' | 'O2' | 'none';
}

export function e04React(h2: number, o2: number): E04Result {
  const pairs = Math.min(Math.floor(h2 / 2), o2); // each "event" uses 2 H₂ + 1 O₂
  const water = pairs * 2;
  const leftH2 = h2 - pairs * 2;
  const leftO2 = o2 - pairs;
  return {
    water,
    leftH2,
    leftO2,
    atomsBefore: { H: 2 * h2, O: 2 * o2 },
    atomsAfter: { H: 2 * water + 2 * leftH2, O: water + 2 * leftO2 },
    limiting: leftH2 === 0 && leftO2 === 0 ? 'none' : leftO2 > 0 ? 'H2' : 'O2',
  };
}

/** Step-by-step: state after `events` reaction events (2 H₂ + 1 O₂ → 2 H₂O). */
export function e04Step(h2: number, o2: number, events: number) {
  const max = Math.min(Math.floor(h2 / 2), o2);
  const e = Math.max(0, Math.min(events, max));
  return { h2: h2 - 2 * e, o2: o2 - e, water: 2 * e, done: e >= max, maxEvents: max };
}
