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

test('Today shows live cards and the quick-add bar without overflowing', async ({ page }) => {
  await page.goto('/today');
  await expect(page.getByRole('heading', { name: 'Assalāmu ʿalaikum' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Next prayer' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Quick add a reminder in plain words' })).toBeVisible();
  for (const name of ['Tasbīḥ', 'Qibla', 'Qur’an', 'Daily Sunnah']) {
    await expect(page.getByRole('main').getByRole('link', { name, exact: true })).toBeVisible();
  }
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
});

test('dock: the same navigation on every screen, All opens every page', async ({ page }) => {
  await page.goto('/today');
  const dock = page.getByRole('navigation', { name: 'Main' });
  await expect(dock.getByRole('link', { name: 'Today' })).toHaveAttribute('aria-current', 'page');
  await dock.getByRole('link', { name: 'Ṣalāh' }).click();
  await expect(page).toHaveURL(/\/salah$/);
  await expect(dock.getByRole('link', { name: 'Ṣalāh' })).toHaveAttribute('aria-current', 'page');

  await dock.getByRole('button', { name: 'All pages' }).click();
  const sheet = page.getByRole('dialog', { name: 'Menu' });
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole('button', { name: 'Close menu' })).toBeFocused();
  await sheet.getByRole('link', { name: 'Halal scanner' }).click();
  await expect(page).toHaveURL(/\/halal$/);
  await expect(sheet).toBeHidden();
  // Pages outside the dock light up "All".
  await expect(dock.getByRole('button', { name: 'All pages' })).toHaveClass(/text-gold/);
});

test('desktop: more places in the dock and a top bar with search', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Wide screens only');
  await page.goto('/today');
  const dock = page.getByRole('navigation', { name: 'Main' });
  await expect(dock.getByRole('link', { name: 'Qibla' })).toBeVisible();
  await expect(dock.getByRole('link', { name: 'Tasbīḥ' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Search Dhikrly' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Settings & themes' })).toBeVisible();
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
  await expect(page.getByRole('main').getByRole('link', { name: 'Tasbīḥ', exact: true })).toContainText('start');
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
  await expect(page.getByRole('main').getByRole('link', { name: 'Tasbīḥ', exact: true })).toContainText('40 today');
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
  await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'All pages' }).click();
  const sheet = page.getByRole('dialog', { name: 'Menu' });
  await sheet.getByRole('searchbox').fill('hisn');
  await expect(sheet.getByRole('link', { name: 'Ḥiṣn al-Muslim' })).toBeVisible();
  await expect(sheet.getByRole('link', { name: 'Qibla' })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
});

test('Today: arrange cards, and the layout is kept', async ({ page }) => {
  await page.goto('/today');
  await page.getByRole('button', { name: 'Arrange cards' }).click();
  await page.getByRole('button', { name: 'Hide Qaḍāʾ' }).click();
  await page.getByRole('button', { name: 'Move Qibla earlier' }).click();
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByRole('link', { name: 'Qaḍāʾ' })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('link', { name: 'Qaḍāʾ' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Arrange cards' }).click();
  await page.getByRole('region', { name: 'Hidden cards' }).getByRole('button', { name: 'Qaḍāʾ' }).click();
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByRole('link', { name: 'Qaḍāʾ' })).toBeVisible();
});

test('quick add: plain words become a reminder on Today', async ({ page }) => {
  await page.goto('/today');
  const box = page.getByRole('textbox', { name: 'Quick add a reminder in plain words' });
  await box.click();
  await box.fill('Read Sūrat al-Kahf every Friday after Jumuʿah');
  await expect(page.getByText('Dhikrly understood')).toBeVisible();
  await expect(page.getByText('Qur’an · Sūrah 18 Al-Kahf')).toBeVisible();
  await expect(page.getByText('Every Friday', { exact: true })).toBeVisible();
  await expect(page.getByText('After Jumuʿah', { exact: true })).toBeVisible();
  await box.press('Enter');
  const card = page.getByRole('region', { name: 'Your reminders' });
  await expect(card.getByText('Read Sūrat al-Kahf')).toBeVisible();
  await expect(card.getByText(/after Jumuʿah/)).toBeVisible();
  await page.reload();
  await expect(card.getByText('Read Sūrat al-Kahf')).toBeVisible();
  await card.getByRole('button', { name: 'Delete reminder: Read Sūrat al-Kahf' }).click();
  await expect(card.getByText('Read Sūrat al-Kahf')).toHaveCount(0);
});

test('quick add from anywhere: dock + and the Q key', async ({ page }) => {
  await page.goto('/qibla');
  await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'Quick add (Q)' }).click();
  const dialog = page.getByRole('dialog', { name: 'Quick add' });
  await expect(dialog).toBeVisible();
  const box = dialog.getByRole('textbox', { name: 'Quick add a reminder in plain words' });
  await expect(box).toBeFocused();
  await box.fill('Read Yā-Sīn after Fajr');
  await box.press('Enter');
  await expect(dialog.getByRole('status')).toContainText('Read Yā-Sīn');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await page.keyboard.press('q');
  await expect(page.getByRole('dialog', { name: 'Quick add' })).toBeVisible();
});

