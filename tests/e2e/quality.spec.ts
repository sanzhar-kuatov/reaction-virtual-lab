import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { createProfile, enterTeacher, go, predict } from './helpers';

const PAGES = ['/', '/experiments', '/results', '/my-scenario', '/about', '/demo'];

test('axe: беттерде күрделі/маңызды қолжетімділік қателері жоқ', async ({ page }) => {
  await go(page, '/');
  await createProfile(page, 'Axe Тест');
  const report: string[] = [];
  const scan = async (label: string) => {
    const r = await new AxeBuilder({ page }).analyze();
    for (const v of r.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious'))
      report.push(`${label}: ${v.id} (${v.impact}) — ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`);
  };
  for (const p of PAGES) {
    await go(page, p);
    await page.waitForTimeout(400);
    await scan(p);
  }
  await go(page, '/lab/e02');
  await scan('/lab/e02 (болжа)');
  await predict(page);
  await scan('/lab/e02 (бақыла)');
  await enterTeacher(page);
  await page.getByRole('tab', { name: 'Деректер' }).click();
  await page.getByRole('button', { name: 'Демо деректерді жүктеу' }).click();
  for (const t of ['Шолу', 'Оқушылар', 'Матрица', 'Бағалау', 'Кілт', 'Мониторинг', 'Деректер', 'Баптаулар']) {
    await page.getByRole('tab', { name: t }).click();
    await page.waitForTimeout(300);
    await scan(`/teacher ${t}`);
  }
  expect(report, report.join('\n')).toEqual([]);
});

test('қазақ әріптері кірістірілген Inter қарпімен көрсетіледі', async ({ page }) => {
  await go(page, '/');
  await page.evaluate(() => document.fonts.ready);
  const ok = await page.evaluate(() => document.fonts.check('16px Inter', 'ӘәҒғҚқҢңӨөҰұҮүІіҺһ'));
  expect(ok).toBe(true);
  const family = await page.locator('h1').first().evaluate((el) => getComputedStyle(el).fontFamily);
  expect(family).toContain('Inter');
});

for (const width of [375, 768, 1280]) {
  test(`бейімделгіш макет: ${width}px — көлденең жылжу жоқ`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await go(page, '/');
    await createProfile(page, 'Экран Тест');
    for (const p of ['/', '/experiments', '/lab/e05', '/results', '/about', '/teacher']) {
      await go(page, p);
      await page.waitForTimeout(300);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `${p} @ ${width}px`).toBeLessThanOrEqual(1);
    }
  });
}

test('офлайн: бірінші жүктеуден кейін желісіз жұмыс істейді', async ({ page, context }) => {
  await go(page, '/');
  await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready;
    return !!reg.active;
  });
  await page.reload(); // service worker басқаруына өту
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText('Офлайн режим')).toBeVisible();
  await createProfile(page, 'Офлайн Оқушы');
  await go(page, '/lab/e02');
  await predict(page);
  await expect(page.getByTestId('sim-play')).toBeVisible();
  await go(page, '/about');
  await expect(page.locator('h1')).toBeVisible();
  await context.setOffline(false);
});
