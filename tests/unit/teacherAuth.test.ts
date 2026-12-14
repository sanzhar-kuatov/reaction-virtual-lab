// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { createAuth, passwordProblem, verifyPassword, verifyRecovery } from '@/lib/teacherAuth';

describe('Мұғалім құпиясөзі', () => {
  it('құпиясөз ашық сақталмайды және тек дұрысы қабылданады', async () => {
    const { auth, recoveryCode } = await createAuth('Мұғалім-2026', 1000);
    expect(JSON.stringify(auth)).not.toContain('Мұғалім-2026');
    expect(JSON.stringify(auth)).not.toContain(recoveryCode);
    expect(await verifyPassword(auth, 'Мұғалім-2026')).toBe(true);
    expect(await verifyPassword(auth, 'мұғалім-2026')).toBe(false);
    expect(await verifyPassword(auth, '')).toBe(false);
  });
  it('қалпына келтіру коды регистр мен сызықшаға тәуелсіз тексеріледі', async () => {
    const { auth, recoveryCode } = await createAuth('password123', 1000);
    expect(recoveryCode).toMatch(/^[A-Z2-9]{4}(-[A-Z2-9]{4}){3}$/);
    expect(await verifyRecovery(auth, recoveryCode.toLowerCase().replace(/-/g, ' '))).toBe(true);
    expect(await verifyRecovery(auth, 'AAAA-BBBB-CCCC-DDDD')).toBe(false);
  });
  it('әр орнатуда тұз бен хэш әртүрлі', async () => {
    const a = await createAuth('password123', 1000);
    const b = await createAuth('password123', 1000);
    expect(a.auth.salt).not.toBe(b.auth.salt);
    expect(a.auth.hash).not.toBe(b.auth.hash);
  });
  it('қысқа немесе сәйкес емес құпиясөз қабылданбайды', () => {
    expect(passwordProblem('1234567', '1234567')).toBe('short');
    expect(passwordProblem('12345678', '12345679')).toBe('mismatch');
    expect(passwordProblem('12345678', '12345678')).toBeNull();
  });
});
