import { expect, test } from '@playwright/test';
import { go } from './helpers';

test('демонстрация режимі: міндетті болжам → жабық → ашық → заң → қайта бастау', async ({ page }) => {
  await go(page, '/demo');
  await expect(page.getByTestId('fullscreen')).toBeVisible();
  await page.getByTestId('demo-next').click();
  await expect(page.getByTestId('demo-next')).toBeDisabled();
  await page.getByRole('radio', { name: 'өзгермейді' }).click();
  await page.getByRole('radio', { name: /Сенімдімін/ }).click();
  await page.getByTestId('demo-lock').click();
  await page.getByTestId('demo-next').click();
  await page.getByRole('button', { name: 'Соңына дейін' }).click();
  await expect(page.getByText('152.40 г').nth(1)).toBeVisible();
  await page.getByTestId('demo-next').click();
  await page.getByRole('button', { name: 'Соңына дейін' }).click();
  await page.getByTestId('demo-next').click();
  await expect(page.getByText('Массаның сақталу заңы').first()).toBeVisible();
  await expect(page.getByText('БОЛЖАМ РАСТАЛДЫ', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Қайта бастау' }).click();
  await expect(page.getByTestId('demo-lock')).toHaveCount(0);
});
