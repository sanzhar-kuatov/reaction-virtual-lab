import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { completeExperiment, go } from '../e2e/helpers';
import { TEACHER_LOGIN, TEACHER_PW } from './global-setup';

const MOCK = 'http://localhost:54329';

/** Every new browser context is a separate device. */
async function device(browser: Browser) {
  const ctx = await browser.newContext();
  return { ctx, page: await ctx.newPage() };
}

async function teacherLogin(page: Page, pw = TEACHER_PW, login = TEACHER_LOGIN) {
  await go(page, '/teacher');
  await page.getByTestId('teacher-login').fill(login);
  await page.getByTestId('teacher-password').fill(pw);
  await page.getByTestId('enter-teacher').click();
}

const SHOTS = process.env.CLOUD_SHOTS;
async function axe(page: Page, label: string) {
  const r = await new AxeBuilder({ page }).analyze();
  const bad = r.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious').map((v) => `${label}: ${v.id} — ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`);
  expect(bad, bad.join('\n')).toEqual([]);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${label}.png`, fullPage: false });
}

const outboxEmpty = (page: Page) =>
  expect.poll(() => page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('reaction-lab.outbox') ?? '{}')).length), { timeout: 20_000 }).toBe(0);

test.describe.configure({ mode: 'serial' });

let classCode = '';

test('тек мұғалім кіреді: қате құпиясөз өтпейді, сынып және код құрылады', async ({ browser }) => {
  const { ctx, page } = await device(browser);
  await go(page, '/teacher');
  await expect(page.getByTestId('teacher-login')).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Матрица' })).toHaveCount(0);
  // No local "set a password" screen in server mode
  await expect(page.getByTestId('teacher-setup')).toHaveCount(0);
  await axe(page, 'cloud-login');

  await teacherLogin(page, 'дұрыс-емес-құпиясөз');
  await expect(page.getByRole('alert')).toContainText('Логин немесе құпиясөз қате');
  await expect(page.getByRole('tab', { name: 'Матрица' })).toHaveCount(0);

  await teacherLogin(page);
  await expect(page.getByRole('tab', { name: 'Матрица' })).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: 'Сервер · логин:' })).toContainText(TEACHER_LOGIN);

  await page.getByRole('tab', { name: 'Оқушылар' }).click();
  await page.getByLabel('Жаңа сынып').fill('8 «Б»');
  await page.getByRole('button', { name: 'Сынып құру' }).click();
  classCode = (await page.getByTestId('class-code-value').first().textContent())!.trim();
  expect(classCode).toMatch(/^[A-Z0-9]{6}$/);
  await axe(page, 'cloud-classes');
  await ctx.close();
});

test('оқушы кодпен қосылады, жұмысы мұғалімге жетеді, баға оқушыға қайтады', async ({ browser }) => {
  // Student device
  const s = await device(browser);
  await go(s.page, '/');
  await s.page.getByTestId('profile-button').click();
  await s.page.getByLabel('Аты-жөні').fill('Айгерім Сәрсен');
  await s.page.getByTestId('class-code').fill('WRONG1');
  await s.page.getByRole('button', { name: 'Сыныпқа қосылу' }).click();
  await expect(s.page.getByRole('alert')).toContainText('Мұндай сынып коды жоқ');
  await axe(s.page, 'cloud-join');
  await s.page.getByTestId('class-code').fill(classCode.toLowerCase());
  await s.page.getByRole('button', { name: 'Сыныпқа қосылу' }).click();
  await expect(s.page.getByTestId('profile-button')).toContainText('Айгерім Сәрсен');
  await completeExperiment(s.page, 'e02', { optionIndex: 0, confidence: 3 });
  await outboxEmpty(s.page);

  // The student device cannot read the server tables or open the cabinet
  const direct = await s.page.evaluate(async (url) => {
    const r = await fetch(`${url}/rest/v1/attempts?select=data`, { headers: { apikey: 'test-anon-key', Authorization: 'Bearer test-anon-key' } });
    return r.status;
  }, MOCK);
  expect(direct).toBe(403);
  await go(s.page, '/teacher');
  await expect(s.page.getByTestId('teacher-login')).toBeVisible();

  // Teacher on another device sees the work and grades it
  const t = await device(browser);
  await teacherLogin(t.page);
  await t.page.getByRole('tab', { name: 'Матрица' }).click();
  await expect(t.page.getByTestId('count-misconception')).toHaveText('1');
  await expect(t.page.getByTestId('quadrant-misconception')).toContainText('Айгерім Сәрсен');
  await t.page.getByRole('tab', { name: 'Бағалау' }).click();
  await t.page.getByRole('main').getByRole('button', { name: /Айгерім Сәрсен/ }).click();
  for (const name of ['r-predict', 'r-observe', 'r-compare', 'r-justify']) await t.page.locator(`input[name="${name}"]`).first().check();
  await t.page.locator('input[name="r-model"]').nth(1).check();
  await t.page.locator('#t-comment').fill('Бақылау өте мұқият жүргізілген.');
  await t.page.getByRole('button', { name: 'Бағаны сақтау' }).click();
  await expect(t.page.getByText('9 / 10 — «Зерттеуші»')).toBeVisible();

  // Nothing from the server is stored in the teacher's browser storage
  const dbs = await t.page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name));
  expect(dbs).not.toContain('reaction-lab-cloud');

  // Back on the student device: the grade arrives
  await s.page.reload();
  await go(s.page, '/results');
  await expect(s.page.getByTestId('attempt-row')).toContainText('Мұғалім: 9/10', { timeout: 20_000 });

  // A third device: teacher signs in again and sees the same grade (data lives on the server)
  const t2 = await device(browser);
  await teacherLogin(t2.page);
  await t2.page.getByRole('tab', { name: 'Оқушылар' }).click();
  await expect(t2.page.getByRole('main')).toContainText('Айгерім Сәрсен');
  await expect(t2.page.getByTestId('class-list')).toContainText('оқушы: 1');

  await Promise.all([s.ctx.close(), t.ctx.close(), t2.ctx.close()]);
});

test('офлайн жұмыс кезекте сақталады және интернет қосылғанда жіберіледі', async ({ browser }) => {
  const s = await device(browser);
  await go(s.page, '/');
  await s.page.getByTestId('profile-button').click();
  await s.page.getByLabel('Аты-жөні').fill('Диас Нұрлан');
  await s.page.getByTestId('class-code').fill(classCode);
  await s.page.getByRole('button', { name: 'Сыныпқа қосылу' }).click();
  await expect(s.page.getByTestId('profile-button')).toContainText('Диас Нұрлан');
  await go(s.page, '/experiments');
  await s.ctx.setOffline(true);
  await completeExperiment(s.page, 'e12');
  await s.page.waitForTimeout(3500);
  const pending = await s.page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('reaction-lab.outbox') ?? '{}')).length);
  expect(pending).toBeGreaterThan(0);
  await s.ctx.setOffline(false);
  await s.page.evaluate(() => window.dispatchEvent(new Event('online')));
  await outboxEmpty(s.page);

  const t = await device(browser);
  await teacherLogin(t.page);
  await t.page.getByRole('tab', { name: 'Оқушылар' }).click();
  await expect(t.page.getByRole('main')).toContainText('Диас Нұрлан');
  await expect(t.page.getByRole('main')).toContainText(/Диас Нұрлан[\s\S]*1 зерттеу/);
  await Promise.all([s.ctx.close(), t.ctx.close()]);
});

test('тек әкімші мұғалім тіркелгісін құрады; мұғалім әкімші бола алмайды', async ({ browser }) => {
  const a = await device(browser);
  await teacherLogin(a.page);
  await a.page.getByRole('tab', { name: 'Мұғалімдер' }).click();
  await expect(a.page.getByTestId('teacher-list')).toContainText(TEACHER_LOGIN);
  await expect(a.page.getByTestId('teacher-list')).toContainText('әкімші');
  await axe(a.page, 'cloud-teachers');
  // The admin cannot be deleted
  await expect(a.page.getByRole('button', { name: `«${TEACHER_LOGIN}» тіркелгісін жою` })).toHaveCount(0);

  await a.page.getByTestId('new-teacher-login').fill('Aigul');
  await a.page.getByTestId('new-teacher-password').fill('qysqa');
  await a.page.getByTestId('new-teacher-password2').fill('qysqa');
  await a.page.getByRole('button', { name: 'Тіркелгі құру' }).click();
  await expect(a.page.getByRole('alert')).toContainText('кемінде 8');
  await a.page.getByTestId('new-teacher-password').fill('Aigul-2026!');
  await a.page.getByTestId('new-teacher-password2').fill('Aigul-2026!');
  await a.page.getByRole('button', { name: 'Тіркелгі құру' }).click();
  await expect(a.page.getByTestId('teacher-list')).toContainText('aigul');
  // Same login twice is refused
  await a.page.getByTestId('new-teacher-login').fill('aigul');
  await a.page.getByTestId('new-teacher-password').fill('Aigul-2026!');
  await a.page.getByTestId('new-teacher-password2').fill('Aigul-2026!');
  await a.page.getByRole('button', { name: 'Тіркелгі құру' }).click();
  await expect(a.page.getByRole('alert')).toContainText('Мұндай логин бар');

  // The new teacher signs in with username + password, sees the shared data, but cannot manage accounts
  const b = await device(browser);
  await teacherLogin(b.page, 'Aigul-2026!', 'aigul');
  await expect(b.page.getByRole('tab', { name: 'Матрица' })).toBeVisible();
  await expect(b.page.getByRole('tab', { name: 'Мұғалімдер' })).toHaveCount(0);
  await b.page.getByRole('tab', { name: 'Оқушылар' }).click();
  await expect(b.page.getByRole('main')).toContainText('Айгерім Сәрсен');
  const status = await b.page.evaluate(async () => {
    const token = JSON.parse(sessionStorage.getItem('reaction-lab.auth') ?? '{}').access_token;
    const r = await fetch('/api/teachers', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ action: 'create', login: 'hacker', password: 'hacker-2026' }) });
    return r.status;
  });
  expect(status).toBe(403);
  // Without any sign-in the function refuses too
  const anon = await b.page.evaluate(async () => (await fetch('/api/teachers', { method: 'POST', body: '{"action":"list"}' })).status);
  expect(anon).toBe(401);
  await b.ctx.close();

  // Admin resets the password: the old one stops working
  await a.page.getByRole('button', { name: 'Құпиясөз' }).nth(1).click();
  await a.page.getByLabel('Жаңа құпиясөз: aigul').fill('Jana-parol-2026');
  await a.page.getByRole('button', { name: 'Сақтау' }).click();
  await expect(a.page.getByText('«aigul» құпиясөзі өзгертілді')).toBeVisible();
  const c = await device(browser);
  await teacherLogin(c.page, 'Aigul-2026!', 'aigul');
  await expect(c.page.getByRole('alert')).toContainText('Логин немесе құпиясөз қате');
  await teacherLogin(c.page, 'Jana-parol-2026', 'aigul');
  await expect(c.page.getByRole('tab', { name: 'Матрица' })).toBeVisible();
  await c.ctx.close();

  // Admin deletes the account: it can no longer sign in
  await a.page.getByRole('button', { name: '«aigul» тіркелгісін жою' }).click();
  await a.page.getByRole('dialog').getByRole('button', { name: 'Жою' }).click();
  await expect(a.page.getByTestId('teacher-list')).not.toContainText('aigul');
  const d = await device(browser);
  await teacherLogin(d.page, 'Jana-parol-2026', 'aigul');
  await expect(d.page.getByRole('alert')).toContainText('Логин немесе құпиясөз қате');
  await Promise.all([a.ctx.close(), d.ctx.close()]);
});

test('шыққаннан кейін кабинет жабылады; жаңа бетте қайта кіру керек', async ({ browser }) => {
  const t = await device(browser);
  await teacherLogin(t.page);
  await expect(t.page.getByRole('tab', { name: 'Матрица' })).toBeVisible();
  // A new tab on the same device does not inherit the sign-in
  const other = await t.ctx.newPage();
  await go(other, '/teacher');
  await expect(other.getByTestId('teacher-login')).toBeVisible();
  await other.close();

  await t.page.getByRole('button', { name: 'Режимнен шығу' }).click();
  await expect(t.page.getByTestId('teacher-login')).toBeVisible();
  const leftovers = await t.page.evaluate(() => ({ session: Object.keys(sessionStorage), local: Object.keys(localStorage) }));
  expect(leftovers.session.filter((k) => k.includes('auth') || k.includes('cloudTeacher'))).toEqual([]);
  expect(leftovers.local.filter((k) => k.includes('auth'))).toEqual([]);
  await t.ctx.close();
});
