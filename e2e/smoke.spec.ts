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

/** A cheap fingerprint of what the game canvas shows right now. */
const canvasFingerprint = (page: Page) =>
  page.locator('main > div > canvas').evaluate((c: HTMLCanvasElement) => {
    const url = c.toDataURL('image/png');
    let h = 0;
    for (let i = 0; i < url.length; i += 7) h = (h * 31 + url.charCodeAt(i)) | 0;
    return `${url.length}:${h}`;
  });

test('the title screen loads without errors', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Apinarata' })).toBeVisible();
  await expect(page.locator('.btn-play')).toBeEnabled();
  expect(errors).toEqual([]);
});

test('the first stage starts, runs and pauses', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await page.locator('.btn-play').click();

  // In the game: the HUD is up and the canvas is shown
  const pause = page.getByRole('button', { name: 'Pause game' });
  await expect(pause).toBeVisible();
  await expect(page.locator('main > div > canvas')).toBeVisible();

  // The game loop is running: the picture changes from one moment to the next
  const before = await canvasFingerprint(page);
  await page.waitForTimeout(800);
  expect(await canvasFingerprint(page)).not.toBe(before);

  await pause.click();
  await expect(page.getByRole('heading', { name: 'Game Paused' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('the title screen leads to the 3D game', async ({ page }) => {
  test.slow();
  await page.goto('/');
  await page.locator('a[href="/?3d"]').click();
  // Without a graphics card the first 3D picture takes a while
  await expect(page.getByRole('heading', { level: 1, name: 'Apinarata 3D' })).toBeVisible({ timeout: 120_000 });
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
