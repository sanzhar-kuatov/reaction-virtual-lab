import { expect, test } from '@playwright/test';
import { KEYS } from '../../src/content/keys';
import { completeExperiment, createProfile, go, predict, runSim } from './helpers';

test('модель болжам бекітілмейінше іске қосылмайды және нәтиже көрсетілмейді', async ({ page }) => {
  await go(page, '/');
  await createProfile(page, 'Гейт Тест');
  await go(page, '/lab/e02');
  await expect(page.getByTestId('model-locked')).toBeVisible();
  await expect(page.getByTestId('sim-play')).toHaveCount(0);
  await expect(page.getByTestId('lock-prediction')).toBeDisabled();
  const body = (await page.locator('body').textContent()) ?? '';
  expect(body).not.toContain(KEYS.e02.explanation.slice(0, 40));
  expect(body).not.toContain(KEYS.e02.law.slice(0, 30));
  await expect(page.getByTestId('explanation')).toHaveCount(0);
  await expect(page.getByTestId('step-observe')).toBeDisabled();
});

test('қайта жүктегенде зерттеу сол кезеңнен жалғасады, болжам өзгермейді', async ({ page }) => {
  await go(page, '/');
  await createProfile(page, 'Жалғастыру Тест');
  await go(page, '/lab/e05');
  await predict(page, { confidence: 3 });
  await runSim(page, 'e05');
  await page.waitForTimeout(800); // autosave debounce
  await page.reload();
  await expect(page.getByTestId('observation-table')).toBeVisible();
  await expect(page.getByTestId('lock-prediction')).toHaveCount(0);
  await expect(page.getByTestId('sim-play')).toBeVisible();
  await page.getByTestId('step-predict').click();
  await expect(page.getByTestId('prediction-summary')).toContainText('Сенімдімін');
  await expect(page.getByTestId('reasoning')).toHaveCount(0);
});

test('жаңа зерттеу алғашқысын өшірмейді; екі профиль бөлек сақталады', async ({ page }) => {
  await go(page, '/');
  await createProfile(page, 'Бірінші Оқушы');
  await completeExperiment(page, 'e02', { optionIndex: 0, confidence: 3 });
  await page.getByTestId('new-attempt').click();
  await expect(page.getByTestId('lock-prediction')).toBeVisible();
  await predict(page, { optionIndex: 2, confidence: 1 });
  await go(page, '/results');
  await expect(page.getByTestId('attempt-row')).toHaveCount(2);
  await expect(page.getByText('1-зерттеу')).toBeVisible();
  await expect(page.getByTestId('attempt-row').filter({ hasText: '1-зерттеу' })).toContainText('Аяқталды');
  await expect(page.getByTestId('attempt-row').filter({ hasText: '1-зерттеу' })).toContainText('Сенімділік: 3');

  await createProfile(page, 'Екінші Оқушы');
  await go(page, '/results');
  await expect(page.getByText('Әзірге зерттеу жоқ')).toBeVisible();
});
