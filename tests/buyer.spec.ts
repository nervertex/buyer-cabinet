import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

// Serve the real build under a subpath, with no external network or server in CI.
test.beforeEach(async ({ page }) => {
  if (!process.env.DEMO_URL)
    await page.route('**/*', async (route) => {
      const { origin, pathname } = new URL(route.request().url());
      if (origin !== 'https://example.test' || !pathname.startsWith('/buyer-cabinet/'))
        return route.abort();
      await route.fulfill({
        path: 'dist/' + (pathname.slice('/buyer-cabinet/'.length) || 'index.html'),
      });
    });
});

test('реквизиты, фильтры, поиск, печать и отсутствие нулевой цены', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: /ООО Учебный покупатель Реквизиты плательщика/ }).click();
  await expect(page.getByRole('dialog')).toContainText('0000000000');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await page.getByRole('button', { name: /В подборе/ }).click();
  const rows = page.locator('tbody tr:visible');
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText('DN160/110');
  await expect(rows).not.toContainText('₽');
  await expect(page.getByLabel('Стоимость и счёт')).toContainText(/131\s786/);
  await page.emulateMedia({ media: 'print' });
  await expect(rows).toHaveCount(10);
  await page.emulateMedia({ media: 'screen' });
  await page.getByRole('button', { name: /Подобраны/ }).click();
  await page.getByRole('textbox').fill('demo-008');
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText('5–7');
  await page.getByRole('textbox').fill('zzz');
  await page.getByText('Сбросить фильтры').click();
  await expect(rows).toHaveCount(10);
});
test('сценарии, история и прямые ссылки', async ({ page }) => {
  await page.goto('./?demo=received');
  const select = page.getByRole('combobox');
  await expect(page.getByText('Цена уточняется')).toBeVisible();
  await select.selectOption('matching');
  await expect(page.getByText(/Подобрано 4 из 10 позиций/)).toBeVisible();
  await select.selectOption('completed');
  await page.reload();
  await expect(page.getByText('Готовим новый счёт', { exact: true })).toBeVisible();
  await expect(page.getByText(/Скачать счёт/)).toHaveCount(0);
  await page.goBack();
  await expect(select).toHaveValue('matching');
});
test('скачанный счёт побайтно соответствует вложению', async ({ page }) => {
  await page.goto('./');
  const event = page.waitForEvent('download');
  await page.getByText('Скачать счёт').click();
  const download = await event;
  const bytes = await readFile(await download.path());
  expect(createHash('sha256').update(bytes).digest('hex')).toBe(
    '2ef1a0789df8505bd1e3615409a79b0af3f1978f07ba7931021730a383d8c7fd',
  );
});
test('ошибка файла не ломает заявку', async ({ page }) => {
  await page.route(/\.pdf$/, (route) => route.fulfill({ status: 200, body: '<!doctype html>' }));
  await page.goto('./');
  await page.getByText('Скачать счёт').click();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.locator('tbody tr')).toHaveCount(10);
});
for (const width of [320, 375, 390, 768, 980, 1024, 1180, 1440, 1920]) {
  test('раскладка ' + width, async ({ page }, info) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.setViewportSize({ width, height: width < 600 ? 900 : 1040 });
    await page.goto('./');
    await expect(page.getByRole('heading', { name: /Заявка № 853933/ })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: info.outputPath('screen.png') });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
    expect(
      await page
        .locator(width <= 970 ? 'td,button,section' : 'td,th,button,section')
        .evaluateAll((nodes) =>
          nodes
            .filter((n) => n.scrollWidth > n.clientWidth + 2 && n.clientWidth > 0)
            .map((n) => n.textContent),
        ),
    ).toEqual([]);
    expect(errors).toEqual([]);
  });
}
