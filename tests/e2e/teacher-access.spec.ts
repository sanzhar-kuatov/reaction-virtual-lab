import { expect, test } from '@playwright/test';
import { go, TEACHER_PASSWORD } from './helpers';

test('мұғалім кабинеті құпиясөзсіз ашылмайды; қате әрекеттер бұғатталады; қалпына келтіру коды жұмыс істейді', async ({ page }) => {
  // Fresh device: no way in without first setting a password
  await go(page, '/teacher');
  await expect(page.getByTestId('teacher-setup')).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Кілт' })).toHaveCount(0);
  await page.getByTestId('teacher-new-password').fill('qysqa');
  await page.getByTestId('teacher-new-password2').fill('qysqa');
  await page.getByTestId('teacher-setup').click();
  await expect(page.getByRole('alert')).toContainText('кемінде 8');

  await page.getByTestId('teacher-new-password').fill(TEACHER_PASSWORD);
  await page.getByTestId('teacher-new-password2').fill(TEACHER_PASSWORD);
  await page.getByTestId('teacher-setup').click();
  await expect(page.getByTestId('recovery-code')).toHaveText(/^[A-Z0-9]{4}(-[A-Z0-9]{4}){3}$/);
  await expect(page.getByTestId('recovery-continue')).toBeDisabled();
  await page.getByTestId('recovery-saved').check();
  await page.getByTestId('recovery-continue').click();
  await expect(page.getByRole('tab', { name: 'Кілт' })).toBeVisible();

  // Leaving the mode locks it again; reload in a new tab requires the password
  await page.getByRole('button', { name: 'Режимнен шығу' }).click();
  await expect(page.getByTestId('teacher-password')).toBeVisible();
  const other = await page.context().newPage();
  await go(other, '/teacher');
  await expect(other.getByTestId('teacher-password')).toBeVisible();
  await other.close();

  // Wrong passwords: 5 attempts → locked
  for (let i = 0; i < 4; i++) {
    await page.getByTestId('teacher-password').fill(`qate-${i}-password`);
    await page.getByTestId('enter-teacher').click();
    await expect(page.getByRole('alert')).toContainText(`Қалған әрекет: ${4 - i}`);
  }
  await page.getByTestId('teacher-password').fill('qate-last-password');
  await page.getByTestId('enter-teacher').click();
  await expect(page.getByRole('alert')).toContainText('бұғатталды');
  await page.getByTestId('teacher-password').fill(TEACHER_PASSWORD);
  await page.getByTestId('enter-teacher').click();
  await expect(page.getByRole('alert')).toContainText('бұғатталды');
  await expect(page.getByRole('tab', { name: 'Кілт' })).toHaveCount(0);
});

test('қалпына келтіру коды арқылы жаңа құпиясөз орнатылады', async ({ page }) => {
  await go(page, '/teacher');
  await page.getByTestId('teacher-new-password').fill(TEACHER_PASSWORD);
  await page.getByTestId('teacher-new-password2').fill(TEACHER_PASSWORD);
  await page.getByTestId('teacher-setup').click();
  const code = (await page.getByTestId('recovery-code').textContent())!.trim();
  await page.getByTestId('recovery-saved').check();
  await page.getByTestId('recovery-continue').click();
  await page.getByRole('button', { name: 'Режимнен шығу' }).click();

  await page.getByRole('button', { name: 'Құпиясөзді ұмыттым' }).click();
  await page.getByLabel('Қалпына келтіру коды').fill(code.toLowerCase());
  await page.getByLabel('Жаңа құпиясөз').fill('jana-qupiyasoz-1');
  await page.getByLabel('Құпиясөзді қайталаңыз').fill('jana-qupiyasoz-1');
  await page.getByRole('button', { name: 'Жаңа құпиясөзді орнату' }).click();
  await expect(page.getByTestId('recovery-code')).not.toHaveText(code);
  await page.getByTestId('recovery-saved').check();
  await page.getByTestId('recovery-continue').click();
  await expect(page.getByRole('tab', { name: 'Кілт' })).toBeVisible();
  await page.getByRole('button', { name: 'Режимнен шығу' }).click();
  await page.getByTestId('teacher-password').fill(TEACHER_PASSWORD);
  await page.getByTestId('enter-teacher').click();
  await expect(page.getByRole('alert')).toContainText('қате');
  await enterTeacherWith(page, 'jana-qupiyasoz-1');
});

async function enterTeacherWith(page: import('@playwright/test').Page, pw: string) {
  await page.getByTestId('teacher-password').fill(pw);
  await page.getByTestId('enter-teacher').click();
  await expect(page.getByRole('tab', { name: 'Кілт' })).toBeVisible();
}
