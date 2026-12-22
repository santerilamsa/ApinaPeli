import { expect, test, type Page } from '@playwright/test';

/** Collects uncaught errors and console errors while the page runs. */
function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  return errors;
}

test('the title screen loads without errors', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Apinarata' })).toBeVisible();
  await expect(page.locator('.btn-play')).toBeEnabled();
  expect(errors).toEqual([]);
});

test('the front page starts the chosen 3D level, which pauses and leads back', async ({ page }) => {
  test.slow();
  const errors = watchErrors(page);
  await page.addInitScript(() => {
    localStorage.setItem('apinarata_3d_records_v1', JSON.stringify({ 1: { time: 60, bananas: 9, crates: 1 }, 2: { time: 60, bananas: 9, crates: 1 } }));
  });
  await page.goto('/');
  // Cleared levels can be chosen again, later ones are locked, and nothing of the 2D game is left
  await expect(page.getByRole('button', { name: 'Jungle 3', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: /^Jungle 4/ })).toBeDisabled();
  await expect(page.getByText('2D')).toHaveCount(0);
  await page.getByRole('button', { name: 'Jungle 1', exact: true }).click();
  await page.locator('.btn-play').click();

  // Without a graphics card the first 3D picture takes a while
  await page.getByRole('button', { name: 'Pause' }).click({ timeout: 120_000 });
  await expect(page.getByRole('heading', { name: 'Paused' })).toBeVisible();
  await expect(page.getByText('Jungle 1')).toBeVisible();
  await page.getByRole('link', { name: 'Front page' }).click();
  await expect(page.locator('.btn-play')).toBeEnabled();
  expect(errors).toEqual([]);
});

test('the daily challenge starts in 3D', async ({ page }) => {
  test.slow();
  await page.goto('/');
  await expect(page.getByRole('button', { name: /Boss Rush/ })).toBeDisabled();
  await page.getByRole('button', { name: /Daily Challenge/ }).click();
  await page.getByRole('button', { name: 'Pause' }).click({ timeout: 120_000 });
  await expect(page.getByText(/Daily challenge:/)).toBeVisible();
});

test('bananas from the 3D levels buy an outfit', async ({ page }) => {
  test.slow();
  const errors = watchErrors(page);
  // Ten cleared levels with plenty of bananas
  await page.addInitScript(() => {
    if (localStorage.getItem('apinarata_3d_records_v1')) return;
    const all = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [i + 1, { time: 60, bananas: 999, crates: 99 }]));
    localStorage.setItem('apinarata_3d_records_v1', JSON.stringify(all));
  });
  await page.goto('/?3d');
  await page.getByRole('button', { name: /Shop/ }).click({ timeout: 120_000 });
  const balance = async () => Number((await page.getByTestId('shop-balance').innerText()).replace(/\D/g, ''));
  const before = await balance();
  expect(before).toBeGreaterThan(100);
  await page.getByRole('button', { name: 'Buy', exact: true }).first().click();
  await page.getByRole('button', { name: /Sure/ }).click();
  await expect.poll(balance).toBe(before - 100);

  // The purchase and the outfit are still there after a reload
  await page.reload();
  await page.getByRole('button', { name: /Shop/ }).click({ timeout: 120_000 });
  expect(await balance()).toBe(before - 100);
  expect(await page.evaluate(() => localStorage.getItem('canopy_dash_outfit_v1'))).toBe('party');
  expect(errors).toEqual([]);
});

test('the app can be installed (PWA manifest)', async ({ request }) => {
  const res = await request.get('/manifest.webmanifest');
  expect(res.ok()).toBe(true);
  const manifest = await res.json();
  expect(manifest.name).toBe('Apinarata');
  expect(manifest.icons.length).toBeGreaterThan(0);
});
