import { expect, test } from '@playwright/test';
import { completeExperiment, createProfile, go } from './helpers';

const IDS = ['e01', 'e02', 'e03', 'e04', 'e05', 'e06', 'e07', 'e08', 'e09', 'e10', 'e11', 'e12'] as const;

for (const id of IDS) {
  test(`${id}: төрт кезеңнің барлығы аяқталады`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await go(page, '/');
    await createProfile(page, `Оқушы ${id}`);
    await completeExperiment(page, id);
    await go(page, '/results');
    await expect(page.getByText('Аяқталды').first()).toBeVisible();
    expect(errors).toEqual([]);
  });
}
