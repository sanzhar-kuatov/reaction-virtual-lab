import { describe, expect, it } from 'vitest';
import { KEYS } from '@/content/keys';
import { EXPERIMENTS } from '@/content/experiments';
import { rubricLevel, RUBRIC, RUBRIC_MAX } from '@/content/methodology';
import { makeAttempt, makeStudent } from '@/data/factories';
import type { Attempt } from '@/data/types';
import { totalScore } from '@/lib/assessment';
import { buildMatrix, classify, countQuadrants, isPredictionCorrect } from '@/lib/diagnostics';
import { predictionMissing } from '@/lib/workflow';

const locked = (a: Attempt, answers: Record<string, string>, confidence: 1 | 2 | 3): Attempt => ({
  ...a,
  prediction: { ...a.prediction, answers, confidence, reasoning: 'өйткені газ бөлінеді', lockedAt: '2026-01-01T00:00:00Z' },
});

describe('Болжам сенімділігі матрицасы', () => {
  it('төрт аймақ дереккөздегі ереже бойынша анықталады', () => {
    expect(classify(true, 3)).toBe('strong');
    expect(classify(false, 3)).toBe('misconception');
    expect(classify(true, 2)).toBe('weak');
    expect(classify(true, 1)).toBe('weak');
    expect(classify(false, 2)).toBe('gap');
    expect(classify(false, 1)).toBe('gap');
  });

  it('көп бөлікті болжам барлық бөлігі дұрыс болғанда ғана дұрыс (D1)', () => {
    const st = makeStudent('Тест');
    const a = makeAttempt(st.id, 'e06', 1);
    expect(isPredictionCorrect(locked(a, { speed: 'powder', total: 'same' }, 3))).toBe(true);
    expect(isPredictionCorrect(locked(a, { speed: 'powder', total: 'lump' }, 3))).toBe(false);
  });

  it('әр тәжірибенің кілті бар және кілт нұсқалары болжам нұсқаларының ішінде', () => {
    for (const def of EXPERIMENTS) {
      const key = KEYS[def.id];
      expect(key, def.id).toBeTruthy();
      for (const p of def.parts) expect(p.options.map((o) => o.id), `${def.id}.${p.id}`).toContain(key.correct[p.id]);
    }
  });

  it('алғашқы/соңғы зерттеу негізі және демо сүзгісі', () => {
    const st = makeStudent('Айгерім', '8 А');
    const demo = makeStudent('Демо', '8 А', true);
    const first = locked(makeAttempt(st.id, 'e02', 1), { main: 'down' }, 3);
    const second = locked(makeAttempt(st.id, 'e02', 2), { main: KEYS.e02.correct.main }, 3);
    const d = locked(makeAttempt(demo.id, 'e02', 1, true), { main: KEYS.e02.correct.main }, 1);
    const all = [first, second, d];
    const firstBasis = buildMatrix(all, [st, demo], { includeDemo: false, basis: 'first' });
    expect(firstBasis).toHaveLength(1);
    expect(firstBasis[0].quadrant).toBe(isPredictionCorrect(first) ? 'strong' : 'misconception');
    const latest = buildMatrix(all, [st, demo], { includeDemo: true, basis: 'latest' });
    expect(countQuadrants(latest)).toMatchObject({ strong: 1, weak: 1 });
  });

  it('бекітілмеген болжам матрицаға кірмейді', () => {
    const st = makeStudent('Тест');
    expect(buildMatrix([makeAttempt(st.id, 'e02', 1)], [st], { includeDemo: true, basis: 'first' })).toHaveLength(0);
  });
});

describe('Бағалау рубрикасы', () => {
  it('5 критерий, ең жоғары балл 10', () => {
    expect(RUBRIC).toHaveLength(5);
    expect(RUBRIC_MAX).toBe(10);
    expect(totalScore({ scores: { predict: 2, observe: 2, compare: 1, justify: 2, model: 2 } })).toBe(9);
  });
  it('деңгейлер: 9–10, 6–8, 0–5', () => {
    expect(rubricLevel(10)).toBe('Зерттеуші');
    expect(rubricLevel(9)).toBe('Зерттеуші');
    expect(rubricLevel(8)).toBe('Бақылаушы');
    expect(rubricLevel(6)).toBe('Бақылаушы');
    expect(rubricLevel(5)).toBe('Жаңа бастаған зерттеуші');
    expect(rubricLevel(0)).toBe('Жаңа бастаған зерттеуші');
  });
});

describe('Болжамды бекіту шарттары', () => {
  it('нұсқа, себеп және сенімділік толмайынша бекітуге болмайды', () => {
    const def = EXPERIMENTS.find((e) => e.id === 'e02')!;
    const a = makeAttempt('s', 'e02', 1);
    expect(predictionMissing(def, a)).toHaveLength(3);
    const withAnswer = { ...a, prediction: { ...a.prediction, answers: { main: 'same' } } };
    expect(predictionMissing(def, withAnswer)).toHaveLength(2);
    const withReason = { ...withAnswer, prediction: { ...withAnswer.prediction, reasoning: 'өйткені газ шықпайды' } };
    expect(predictionMissing(def, withReason)).toHaveLength(1);
    expect(predictionMissing(def, { ...withReason, prediction: { ...withReason.prediction, confidence: 2 } })).toHaveLength(0);
  });
});
