import { expect, type Page } from '@playwright/test';
import type { ExperimentId } from '../../src/content/types';

export const go = (page: Page, route: string) => page.goto(`./#${route}`);

export async function createProfile(page: Page, name: string, classGroup = '') {
  await page.getByTestId('profile-button').click();
  await page.getByLabel('Аты-жөні').fill(name);
  if (classGroup) await page.getByLabel('Сынып').fill(classGroup);
  await page.getByRole('button', { name: 'Профиль құру' }).click();
  await expect(page.getByTestId('profile-button')).toContainText(name);
}

const sheet = (page: Page) => page.locator('section[aria-label="Зерттеу парағы"]');

/** Chooses the first option in every prediction part, writes a reason, marks confidence and locks. */
export async function predict(page: Page, opts: { confidence?: 1 | 2 | 3; optionIndex?: number } = {}) {
  await expect(page.getByTestId('lock-prediction')).toBeDisabled();
  const groups = sheet(page).locator('fieldset [role=radiogroup]:has(label)');
  const n = await groups.count();
  for (let i = 0; i < n; i++) await groups.nth(i).locator('label').nth(opts.optionIndex ?? 0).click();
  await page.getByTestId('reasoning').fill('Менің ойымша солай болады, өйткені бұрын осындай құбылысты көргенмін.');
  await page.getByTestId(`confidence-${opts.confidence ?? 2}`).click();
  await expect(page.getByTestId('lock-prediction')).toBeEnabled();
  await page.getByTestId('lock-prediction').click();
  await page.getByRole('button', { name: 'Бекіту және бастау' }).click();
  await expect(page.getByTestId('model-locked')).toHaveCount(0);
}

/** Runs the experiment's model once so that a run is logged. */
export async function runSim(page: Page, id: ExperimentId) {
  const lab = page.locator('section[aria-label="Виртуалды зертхана"]');
  if (id === 'e04') {
    await lab.getByRole('button', { name: 'Барлығын әрекеттестіру' }).click();
    return;
  }
  if (id === 'e09') {
    await lab.getByRole('button', { name: '+100 мл су' }).click();
    return;
  }
  await lab.getByTestId('sim-play').click();
  await lab.getByTestId('sim-finish').click();
}

async function fillEmpty(page: Page) {
  const fields = sheet(page).locator('textarea:enabled, input:enabled:not([type=radio]):not([type=checkbox])');
  const n = await fields.count();
  for (let i = 0; i < n; i++) {
    const f = fields.nth(i);
    if (!(await f.isVisible()) || (await f.inputValue()) !== '') continue;
    const numeric = (await f.getAttribute('inputmode')) === 'decimal';
    if ((await f.getAttribute('placeholder')) === 'Оқушының аты') continue;
    await f.fill(numeric ? '1,5' : 'Модельде байқалған өзгеріс жазылды.');
  }
}

export async function observeAndFinish(page: Page) {
  await expect(page.getByTestId('to-compare')).toBeVisible();
  await fillEmpty(page);
  await expect(page.getByTestId('to-compare')).toBeEnabled();
  await page.getByTestId('to-compare').click();
  await sheet(page).getByRole('radiogroup', { name: 'Болжамның расталуы' }).locator('label').first().click();
  await page.getByTestId('difference').fill('Нәтиже болжамыммен салыстырылды, айырмашылығы жазылды.');
  await page.getByTestId('to-justify').click();
  await expect(page.getByTestId('finish')).toBeVisible(); // «Негізде» панелі көрсетілді
  await fillEmpty(page);
  await expect(page.getByTestId('finish')).toBeEnabled();
  await page.getByTestId('finish').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Аяқтау' }).click();
  await expect(page.getByTestId('explanation')).toBeVisible();
}

export async function completeExperiment(page: Page, id: ExperimentId, opts: { confidence?: 1 | 2 | 3; optionIndex?: number } = {}) {
  await go(page, `/lab/${id}`);
  await predict(page, opts);
  await runSim(page, id);
  await observeAndFinish(page);
}

export const TEACHER_PASSWORD = 'Мұғалім-2026!';

/** Opens the teacher area: sets the password on a fresh device, otherwise logs in. */
export async function enterTeacher(page: Page) {
  await go(page, '/teacher');
  const setup = page.getByTestId('teacher-setup');
  const login = page.getByTestId('teacher-password');
  await expect(setup.or(login)).toBeVisible();
  if (await setup.isVisible()) {
    await page.getByTestId('teacher-new-password').fill(TEACHER_PASSWORD);
    await page.getByTestId('teacher-new-password2').fill(TEACHER_PASSWORD);
    await setup.click();
    await expect(page.getByTestId('recovery-code')).toBeVisible();
    await page.getByTestId('recovery-saved').check();
    await page.getByTestId('recovery-continue').click();
  } else {
    await login.fill(TEACHER_PASSWORD);
    await page.getByTestId('enter-teacher').click();
  }
  await expect(page.getByRole('tab', { name: 'Матрица' })).toBeVisible();
}
