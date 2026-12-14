import { beforeEach, describe, expect, it } from 'vitest';
import { LockedPredictionError } from '@/data/DataStore';
import { DexieStore } from '@/data/dexieStore';
import { makeAttempt, makeStudent } from '@/data/factories';
import { seedDemo } from '@/data/demoSeed';
import { applyImport, buildExport, parseImport, toCsv } from '@/lib/exchange';

let store: DexieStore;
let n = 0;
beforeEach(() => {
  store = new DexieStore(`test-${++n}`);
});

describe('Деректер қоймасы', () => {
  it('бекітілген болжамды өзгертуге тыйым салады', async () => {
    const st = makeStudent('Әлия');
    await store.saveStudent(st);
    const a = makeAttempt(st.id, 'e02', 1);
    a.prediction = { ...a.prediction, answers: { main: 'down' }, reasoning: 'өйткені газ шығады', confidence: 3, lockedAt: '2026-01-01T00:00:00Z' };
    await store.saveAttempt(a);
    // Бақылау деректерін өзгертуге болады
    await store.saveAttempt({ ...a, observation: { ...a.observation, noticed: 'көпіршіктер' } });
    // Болжамды өзгертуге болмайды
    await expect(store.saveAttempt({ ...a, prediction: { ...a.prediction, answers: { main: 'same' } } })).rejects.toBeInstanceOf(LockedPredictionError);
    expect((await store.getAttempt(a.id))!.prediction.answers.main).toBe('down');
  });

  it('оқушыны жойғанда оның нәтижелері де жойылады, басқалары қалады', async () => {
    const s1 = makeStudent('Бір'), s2 = makeStudent('Екі');
    await store.saveStudent(s1); await store.saveStudent(s2);
    await store.saveAttempt(makeAttempt(s1.id, 'e01', 1));
    await store.saveAttempt(makeAttempt(s2.id, 'e01', 1));
    await store.deleteStudent(s1.id);
    expect(await store.listStudents()).toHaveLength(1);
    expect(await store.listAttempts()).toHaveLength(1);
  });

  it('демо деректер белгіленеді және тек солар жойылады', async () => {
    const real = makeStudent('Нақты');
    await store.saveStudent(real);
    await seedDemo(store);
    const students = await store.listStudents();
    expect(students.filter((s) => s.isDemo).length).toBeGreaterThan(0);
    expect((await store.listAttempts()).every((a) => a.isDemo)).toBe(true);
    await store.clearDemo();
    expect(await store.listStudents()).toEqual([real]);
  });
});

describe('Экспорт / импорт', () => {
  it('JSON экспорт → тазалау → импорт деректерді толық қалпына келтіреді', async () => {
    const st = makeStudent('Ерлан', '8 Б');
    await store.saveStudent(st);
    const a = makeAttempt(st.id, 'e05', 1);
    a.prediction = { ...a.prediction, answers: { main: 't40' }, reasoning: 'өйткені бөлшектер тезірек қозғалады', confidence: 2, lockedAt: '2026-01-01T00:00:00Z' };
    await store.saveAttempt(a);
    await store.saveAssessment({ attemptId: a.id, scores: { predict: 2, observe: 1, compare: 2, justify: 1, model: 0 }, comment: 'Жақсы', assessedAt: '2026-01-02T00:00:00Z', isDemo: false });
    const text = JSON.stringify(await buildExport(store));
    await store.clearAll();
    const parsed = parseImport(text);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const sum = await applyImport(store, parsed.data);
    expect(sum).toMatchObject({ studentsAdded: 1, attemptsAdded: 1, assessments: 1 });
    expect((await store.getAttempt(a.id))!.prediction).toEqual(a.prediction);
    expect((await store.getAssessment(a.id))!.comment).toBe('Жақсы');
  });

  it('қайта импорт бекітілген болжамды өзгертпейді және көшірме жасамайды', async () => {
    const st = makeStudent('Дана');
    await store.saveStudent(st);
    const a = makeAttempt(st.id, 'e02', 1);
    a.prediction = { ...a.prediction, answers: { main: 'down' }, reasoning: 'өйткені газ шығады', confidence: 3, lockedAt: '2026-01-01T00:00:00Z' };
    await store.saveAttempt(a);
    const file = await buildExport(store);
    const tampered = structuredClone(file);
    tampered.attempts[0].prediction.answers = { main: 'same' };
    tampered.attempts[0].updatedAt = '2099-01-01T00:00:00Z';
    const sum = await applyImport(store, tampered);
    expect(sum.attemptsSkipped).toBe(1);
    expect((await store.getAttempt(a.id))!.prediction.answers.main).toBe('down');
    expect(await store.listAttempts()).toHaveLength(1);
  });

  it('басқа құрылғыдан келген бірдей оқушы біріктіріледі', async () => {
    const st = makeStudent('Арман', '8 А');
    await store.saveStudent(st);
    const other = new DexieStore(`other-${n}`);
    const st2 = makeStudent('Арман', '8 А');
    await other.saveStudent(st2);
    await other.saveAttempt(makeAttempt(st2.id, 'e01', 1));
    const sum = await applyImport(store, await buildExport(other));
    expect(sum.studentsMerged).toBe(1);
    expect(await store.listStudents()).toHaveLength(1);
    expect((await store.listAttempts())[0].studentId).toBe(st.id);
  });

  it('жарамсыз файлдар қазақша түсінікті қатемен қабылданбайды', () => {
    expect(parseImport('{бұзылған')).toMatchObject({ ok: false });
    expect(parseImport(JSON.stringify({ app: 'other' }))).toMatchObject({ ok: false, error: expect.stringContaining('экспорты емес') });
    expect(parseImport(JSON.stringify({ app: 'reaktsiyaga-deiin-oilan', schemaVersion: 99 }))).toMatchObject({ ok: false, error: expect.stringContaining('жаңарақ') });
    expect(parseImport(JSON.stringify({ app: 'reaktsiyaga-deiin-oilan', schemaVersion: 1, students: 'x' }))).toMatchObject({ ok: false });
  });
});

describe('CSV', () => {
  it('UTF-8 BOM қосылады және арнайы таңбалар экрандалады', () => {
    const csv = toCsv([['Аты', 'Пікір'], ['Әсел "Ү"', 'бір, екі\nүш']]);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain('"Әсел ""Ү"""');
    expect(csv).toContain('"бір, екі\nүш"');
  });
});
