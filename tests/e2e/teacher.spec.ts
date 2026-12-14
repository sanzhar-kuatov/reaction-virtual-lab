import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { completeExperiment, createProfile, enterTeacher, go } from './helpers';

test('мұғалім бағалайды → есепте көрінеді; матрица нақты деректен есептеледі', async ({ page }) => {
  await go(page, '/');
  await createProfile(page, 'Бағалау Оқушы', '8 А');
  // e02 key = «өзгермейді» (3rd option); confident and wrong → «Қате түсінік»
  await completeExperiment(page, 'e02', { optionIndex: 0, confidence: 3 });
  await enterTeacher(page);

  await page.getByRole('tab', { name: 'Матрица' }).click();
  await expect(page.getByTestId('count-misconception')).toHaveText('1');
  await expect(page.getByTestId('count-strong')).toHaveText('0');
  await expect(page.getByTestId('quadrant-misconception')).toContainText('Бағалау Оқушы');

  await page.getByRole('tab', { name: 'Бағалау' }).click();
  await page.getByRole('main').getByRole('button', { name: /Бағалау Оқушы/ }).click();
  for (const name of ['r-predict', 'r-observe', 'r-compare', 'r-justify']) await page.locator(`input[name="${name}"]`).first().check();
  await page.locator('input[name="r-model"]').nth(1).check(); // 1 балл
  await page.locator('#t-comment').fill('Бақылау өте мұқият жүргізілген.');
  await page.getByRole('button', { name: 'Бағаны сақтау' }).click();
  await expect(page.getByText('9 / 10 — «Зерттеуші»')).toBeVisible();

  await go(page, '/results');
  await expect(page.getByTestId('attempt-row')).toContainText('Мұғалім: 9/10');
  await page.getByRole('link', { name: 'Есеп' }).click();
  await expect(page.getByText('Бақылау өте мұқият жүргізілген.')).toBeVisible();
  await expect(page.getByText('Барлығы: 9 / 10 — «Зерттеуші»')).toBeVisible();
});

test('JSON экспорт → барлығын жою → импорт; CSV жүктеледі', async ({ page }) => {
  await go(page, '/');
  await createProfile(page, 'Экспорт Оқушы', '8 Б');
  await completeExperiment(page, 'e12');
  await enterTeacher(page);
  await page.getByRole('tab', { name: 'Деректер' }).click();

  const [json] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Толық JSON көшірме' }).click()]);
  const jsonPath = await json.path();
  const parsed = JSON.parse(await readFile(jsonPath!, 'utf8'));
  expect(parsed.app).toBe('reaktsiyaga-deiin-oilan');
  expect(parsed.students[0].name).toBe('Экспорт Оқушы');

  const [csv] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Зерттеулер CSV (Excel)' }).click()]);
  const csvText = await readFile((await csv.path())!, 'utf8');
  expect(csvText.charCodeAt(0)).toBe(0xfeff);
  expect(csvText).toContain('Экспорт Оқушы');

  await page.getByRole('button', { name: 'Барлығын жою' }).click();
  await page.getByRole('button', { name: 'Иә, жалғастыру' }).click();
  await page.getByRole('button', { name: 'Біржола жою' }).click();
  await page.getByRole('tab', { name: 'Шолу' }).click();
  await expect(page.getByText('Әзірге нәтиже жоқ')).toBeVisible();

  await page.getByRole('tab', { name: 'Деректер' }).click();
  await page.getByTestId('import-input').setInputFiles(jsonPath!);
  await expect(page.getByRole('status').filter({ hasText: 'оқушы: +1' })).toBeVisible();
  await page.getByRole('tab', { name: 'Оқушылар' }).click();
  await expect(page.getByText('Экспорт Оқушы').first()).toBeVisible();

  await page.getByRole('tab', { name: 'Деректер' }).click();
  await page.getByTestId('import-input').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{"app":"basqa"}') });
  await expect(page.getByText('экспорты емес')).toBeVisible();
});

test('демо деректер белгіленеді және бір әрекетпен жойылады', async ({ page }) => {
  await enterTeacher(page);
  await page.getByRole('tab', { name: 'Деректер' }).click();
  await page.getByRole('button', { name: 'Демо деректерді жүктеу' }).click();
  await expect(page.getByText('Демонстрациялық деректер жүктелген.')).toBeVisible();
  await page.getByRole('tab', { name: 'Матрица' }).click();
  await expect(page.getByTestId('matrix')).toBeVisible();
  await page.getByRole('tab', { name: 'Деректер' }).click();
  await page.getByRole('button', { name: 'Демо деректерді жою' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Жою' }).click();
  await expect(page.getByText('Демонстрациялық деректер жүктелген.')).toHaveCount(0);
});
