import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const BENGALURU = {
  calcMethod: 'Karachi',
  asrMethod: 'Hanafi',
  location: { lat: 12.9716, lng: 77.5946, city: 'Bengaluru', country: 'India', timezone: 'Asia/Kolkata' },
  localMasjids: [],
};

test.beforeEach(async ({ page }) => {
  await page.addInitScript((settings) => {
    localStorage.setItem('salah_settings_v1', JSON.stringify(settings));
  }, BENGALURU);
});

test('Today shows the next prayer, widgets and tools without overflowing', async ({ page }) => {
  await page.goto('/today');
  await expect(page.getByRole('heading', { name: 'Assalamu Alaikum' })).toBeVisible();
  await expect(page.getByText('Next prayer')).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Quick tools' }).getByRole('link')).toHaveCount(8);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
});

test('phone navigation: tab bar and drawer reach every section', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Tab bar and drawer are phone-only');
  await page.goto('/today');

  const tabs = page.getByRole('navigation', { name: 'Main' });
  await tabs.getByRole('link', { name: 'Ṣalāh' }).click();
  await expect(page).toHaveURL(/\/salah$/);
  await expect(tabs.getByRole('link', { name: 'Ṣalāh' })).toHaveAttribute('aria-current', 'page');

  await page.getByRole('button', { name: 'Open menu' }).click();
  const drawer = page.getByRole('dialog', { name: 'Menu' });
  await expect(drawer).toBeVisible();
  await expect(drawer.getByRole('button', { name: 'Close menu' })).toBeFocused();
  await drawer.getByRole('link', { name: 'Qibla' }).click();
  await expect(page).toHaveURL(/\/qibla$/);
  await expect(drawer).toBeHidden();
});

test('desktop navigation: persistent sidebar', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Sidebar is tablet/desktop only');
  await page.goto('/today');
  const sidebar = page.getByRole('complementary', { name: 'Dhikrly' });
  await expect(sidebar).toBeVisible();
  // Tools starts folded; opening it reveals its pages and stays open after navigating.
  await expect(sidebar.getByRole('link', { name: 'Halal scanner' })).toHaveCount(0);
  await sidebar.getByRole('button', { name: /^Tools/ }).click();
  await sidebar.getByRole('link', { name: 'Halal scanner' }).click();
  await expect(page).toHaveURL(/\/halal$/);
  await expect(sidebar.getByRole('link', { name: 'Halal scanner' })).toHaveAttribute('aria-current', 'page');
  await expect(sidebar.getByRole('link', { name: /^Next|Prayer times/ })).toBeVisible();
});

test('offline pack: after consent, pages never visited open offline', async ({ page, context, isMobile }) => {
  test.skip(isMobile, 'Run once');
  test.setTimeout(180_000);
  await page.goto('/today');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();

  await page.getByRole('button', { name: 'Download' }).click();
  await page.waitForFunction(
    () => JSON.parse(localStorage.getItem('dhikrly_offline_pack_v1') || '{}').status === 'ready',
    null,
    { timeout: 150_000 },
  );

  await context.setOffline(true);
  await page.goto('/zakat');
  await expect(page.locator('h1').first()).toContainText('Zakāt');
  await expect(page.getByRole('status').filter({ hasText: 'Offline' })).toBeVisible();
  await context.setOffline(false);
});

test('Ṣalāh shows the next prayer once, in the dial', async ({ page }) => {
  await page.goto('/salah');
  await expect(page.getByRole('img', { name: /24-hour prayer dial/ })).toBeVisible();
  await expect(page.getByText(/ is next$/)).toHaveCount(0);
  await expect(page.getByText('Preview Jumu’ah Mode')).toHaveCount(0);
});

test('Today’s tasbīḥ card shows the live count from the Tasbīḥ screen', async ({ page }) => {
  await page.goto('/today');
  await expect(page.getByText('Not started today').first()).toBeVisible();
  // Another screen (or tab) saving a session updates Today without a reload.
  await page.evaluate(() => {
    localStorage.setItem(
      'dhikrly_tasbeeh_session_v1',
      JSON.stringify({
        date: new Date().toISOString().slice(0, 10),
        presetId: 'subhanallah',
        name: 'Subḥān Allāh',
        nameAr: 'سُبْحَانَ اللَّهِ',
        count: 7,
        target: 33,
        rounds: 0,
        todayTotal: 40,
      }),
    );
    window.dispatchEvent(new Event('dhikrly:tasbeeh-updated'));
  });
  // Both the Tasbīḥ card and the Tasbīḥ tool tile show it.
  await expect(page.getByText('40 counted today')).toHaveCount(2);
});

test('offline pack works while the previous service worker (v2.7) is still active', async ({ page, context, isMobile }) => {
  test.skip(isMobile, 'Run once');
  test.setTimeout(180_000);
  // Right after a deploy the page is new but the running worker is the old one,
  // which ignores the download request. The page must save the pack itself.
  const oldWorker = readFileSync(join(__dirname, 'fixtures/sw-v2.7.js'), 'utf8');
  await context.route('**/sw.js', (route) =>
    route.fulfill({ status: 200, contentType: 'application/javascript', body: oldWorker }),
  );
  await page.goto('/today');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();

  // Record every status the download passes through.
  await page.evaluate(() => {
    const seen: string[] = [];
    (window as unknown as { __packStatuses: string[] }).__packStatuses = seen;
    window.addEventListener('dhikrly:offline-pack-updated', (e) => {
      seen.push((e as CustomEvent<{ status: string }>).detail.status);
    });
  });

  await page.getByRole('button', { name: 'Download' }).click();
  await expect(page.getByText('Saving Dhikrly for offline…')).toBeVisible();
  await page.waitForFunction(
    () => JSON.parse(localStorage.getItem('dhikrly_offline_pack_v1') || '{}').status === 'ready',
    null,
    { timeout: 150_000 },
  );
  const statuses = await page.evaluate(() => (window as unknown as { __packStatuses: string[] }).__packStatuses);
  expect(statuses).not.toContain('error');
  await expect(page.getByText('Some pages couldn’t be saved')).toHaveCount(0);

  await context.setOffline(true);
  await page.goto('/zakat');
  await expect(page.locator('h1').first()).toContainText('Zakāt');
  await context.setOffline(false);
});

test('phone menu: search narrows the launcher', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Phone only');
  await page.goto('/today');
  await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'More' }).click();
  const sheet = page.getByRole('dialog', { name: 'Menu' });
  await sheet.getByRole('searchbox').fill('hisn');
  await expect(sheet.getByRole('link', { name: 'Ḥiṣn al-Muslim' })).toBeVisible();
  await expect(sheet.getByRole('link', { name: 'Qibla' })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
});

test('Today: edit, reorder and keep your tools; All tools opens the menu', async ({ page }) => {
  await page.goto('/today');
  const tools = page.getByRole('navigation', { name: 'Quick tools' });
  await page.getByRole('button', { name: 'Edit' }).click();
  await page.getByRole('button', { name: 'Remove Halal scanner' }).click();
  await page.getByRole('region', { name: 'Add tools' }).getByRole('button', { name: 'Zakāt' }).click();
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(tools.getByRole('link', { name: /Zakāt/ })).toBeVisible();
  await expect(tools.getByRole('link', { name: /Halal scanner/ })).toHaveCount(0);
  await page.reload();
  await expect(tools.getByRole('link', { name: /Zakāt/ })).toBeVisible();
  await page.getByRole('button', { name: /^All \d+ tools$/ }).click();
  await expect(page.getByRole('dialog', { name: 'Menu' })).toBeVisible();
});
