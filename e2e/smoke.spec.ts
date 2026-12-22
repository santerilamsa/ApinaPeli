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

test('the app can be installed (PWA manifest)', async ({ request }) => {
  const res = await request.get('/manifest.webmanifest');
  expect(res.ok()).toBe(true);
  const manifest = await res.json();
  expect(manifest.name).toBe('Apinarata');
  expect(manifest.icons.length).toBeGreaterThan(0);
});
