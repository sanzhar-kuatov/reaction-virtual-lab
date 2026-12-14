import { expect, test } from '@playwright/test';
import { createProfile, go } from './helpers';

test('тілді ауыстыру: орыс тіліне және қайта қазақ тіліне; жазылған жоба сақталады', async ({ page }) => {
  await go(page, '/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'kk');
  await createProfile(page, 'Тіл Тестов');

  // Start writing a prediction, then switch the language mid-way
  await go(page, '/lab/e02');
  const reason = 'Колба жабық, сондықтан масса өзгермейді деп ойлаймын.';
  await page.getByTestId('reasoning').fill(reason);
  await expect(page.getByTestId('lang-kk')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('lang-ru').click();

  await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
  await expect(page.getByRole('link', { name: 'Опыты' }).first()).toBeVisible();
  await expect(page.getByTestId('lang-ru')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('reasoning')).toHaveValue(reason);
  await expect(page.getByRole('link', { name: 'Тәжірибелер' })).toHaveCount(0);

  // The choice survives a reload
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru');

  // Back to Kazakh
  await page.getByTestId('lang-kk').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'kk');
  await expect(page.getByRole('link', { name: 'Тәжірибелер' }).first()).toBeVisible();
  await expect(page.getByTestId('reasoning')).toHaveValue(reason);
});
