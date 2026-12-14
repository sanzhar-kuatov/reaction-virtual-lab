import { describe, expect, it } from 'vitest';
import { E02, e02Mass, e02Reading } from '@/sim/engines/e02';
import { e03Reading } from '@/sim/engines/e03';
import { e04React, e04Step } from '@/sim/engines/e04';
import { e07DissolveTime } from '@/sim/engines/e07';
import { e09Ph, e09PhAtDilution } from '@/sim/engines/e09';
import { co2Solubility, saltSolubility, sugarSolubility, e10GasReleased } from '@/sim/engines/e10';
import { e11State } from '@/sim/engines/e11';
import { e12Reading } from '@/sim/engines/e12';
import { E05, E06, E08, e05Volume, e06Volume, e08CatalystMassAfter, e08Volume } from '@/sim/engines/rate';

const times = Array.from({ length: 46 }, (_, i) => i);

describe('№2 жабық/ашық колба', () => {
  it('жабық колбада масса мүлде өзгермейді', () => {
    for (const t of times) expect(e02Reading(t, false)).toBe(e02Reading(0, false));
  });
  it('ашық колбада масса монотонды азаяды', () => {
    let prev = e02Mass(0, true);
    for (const t of times.slice(1)) {
      const m = e02Mass(t, true);
      expect(m).toBeLessThanOrEqual(prev + 1e-12);
      prev = m;
    }
    expect(e02Reading(E02.duration, true)).toBeLessThan(e02Reading(0, true));
  });
});

describe('№3 темір жүні', () => {
  it('темірдің массасы артады, қағаздікі азаяды', () => {
    expect(e03Reading(30, 'iron')).toBeGreaterThan(e03Reading(0, 'iron'));
    expect(e03Reading(30, 'paper')).toBeLessThan(e03Reading(0, 'paper'));
  });
});

describe('№4 бөлшектер моделі', () => {
  it('барлық бастапқы сандар үшін атомдар саны сақталады', () => {
    for (let h = 1; h <= 8; h++)
      for (let o = 1; o <= 6; o++) {
        const r = e04React(h, o);
        expect(r.atomsAfter).toEqual(r.atomsBefore);
        expect(r.leftH2 >= 0 && r.leftO2 >= 0).toBe(true);
        expect(r.leftH2 > 0 && r.leftO2 >= 1 && r.leftH2 >= 2).toBe(false); // реакция толық жүрді
      }
  });
  it('4 H₂ + 3 O₂ → 4 H₂O және 1 O₂ артық', () => {
    expect(e04React(4, 3)).toMatchObject({ water: 4, leftH2: 0, leftO2: 1, limiting: 'H2' });
  });
  it('қадамдық модель соңында толық есеппен сәйкес', () => {
    const s = e04Step(4, 3, 99);
    expect(s).toMatchObject({ h2: 0, o2: 1, water: 4, done: true });
  });
});

describe('№5, №6, №8 жылдамдық модельдері', () => {
  it('№5: 40 °C-та газ тезірек, бірақ шегі бірдей', () => {
    for (const t of [10, 20, 30, 60]) expect(e05Volume(t, 40)).toBeGreaterThan(e05Volume(t, 20));
    expect(e05Volume(1e5, 20)).toBeCloseTo(E05.vMax, 0);
    expect(e05Volume(1e5, 40)).toBeCloseTo(E05.vMax, 0);
  });
  it('№6: ұнтақ тезірек, ақырғы көлем бірдей', () => {
    for (const t of [30, 60]) expect(e06Volume(t, 'powder')).toBeGreaterThan(e06Volume(t, 'lump'));
    expect(e06Volume(1e5, 'lump')).toBeCloseTo(E06.vMax, 0);
    expect(e06Volume(1e5, 'powder')).toBeCloseTo(E06.vMax, 0);
  });
  it('№8: катализатормен тезірек, MnO₂ массасы өзгермейді', () => {
    expect(e08Volume(30, true)).toBeGreaterThan(e08Volume(30, false));
    expect(e08CatalystMassAfter(E08.mno2)).toBe(E08.mno2);
  });
});

describe('№7 концентрация', () => {
  it('концентрациясы жоғары қышқылда магний тезірек ериді', () => {
    expect(e07DissolveTime('conc')).toBeLessThan(e07DissolveTime('dilute'));
  });
});

describe('№9 қышқылды сұйылту', () => {
  it('pH суды қосқан сайын өседі, бірақ 7-ден аспайды', () => {
    let prev = e09Ph(0);
    for (let v = 10; v <= 1_000_000; v *= 1.5) {
      const ph = e09Ph(v);
      expect(ph).toBeGreaterThanOrEqual(prev - 1e-9);
      expect(ph).toBeLessThan(7);
      prev = ph;
    }
    expect(e09PhAtDilution(1e9)).toBeLessThan(7);
    expect(e09Ph(0)).toBeLessThan(4);
  });
});

describe('№10 ерігіштік', () => {
  it('CO₂ ерігіштігі температурамен азаяды, қант өседі, тұз аз өзгереді', () => {
    for (let T = 0; T < 60; T += 5) {
      expect(co2Solubility(T + 5)).toBeLessThanOrEqual(co2Solubility(T));
      expect(sugarSolubility(T + 5)).toBeGreaterThanOrEqual(sugarSolubility(T));
    }
    expect(Math.abs(saltSolubility(50) - saltSolubility(10))).toBeLessThan(3);
    expect(e10GasReleased(60, 25)).toBeGreaterThan(e10GasReleased(60, 5));
  });
});

describe('№11 металдардың белсенділік қатары', () => {
  it('тек темір мыс тұзымен әрекеттеседі', () => {
    expect(e11State('fe-cuso4', 60).reacts).toBe(true);
    expect(e11State('fe-cuso4', 60).coating).toBeGreaterThan(0.5);
    expect(e11State('cu-feso4', 60)).toMatchObject({ reacts: false, coating: 0 });
  });
});

describe('№12 жылу эффектісі', () => {
  it('А — температура артады, Ә — төмендейді', () => {
    expect(e12Reading(60, 'a')).toBeGreaterThan(e12Reading(0, 'a'));
    expect(e12Reading(60, 'ae')).toBeLessThan(e12Reading(0, 'ae'));
  });
});
