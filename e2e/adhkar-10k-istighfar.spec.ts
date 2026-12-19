import { test, expect } from '@playwright/test';

test.describe('10,000 Istighfār', () => {
  test.beforeEach(async ({ page }) => {
    // Clear storage from another page, so the next visit to /adhkar is a fresh load.
    await page.goto('/about', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => localStorage.clear());
  });

  test('a sitting counts, saves every tap and can end at any time', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.goto('/adhkar#istighfar-10k', { waitUntil: 'domcontentloaded' });

    const tab = page.getByTestId('istighfar-10k');
    await expect(tab).toBeVisible();
    await expect(tab).toContainText('Today');
    await expect(tab).toContainText('Towards 10,000');

    await page.getByRole('button', { name: '100', exact: true }).click();
    await page.getByTestId('start-sitting').click();

    const dialog = page.getByRole('dialog', { name: 'Istighfār sitting' });
    await expect(dialog).toBeVisible();
    const counter = page.getByTestId('sitting-count');
    const box = await counter.boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);

    await counter.click();
    await counter.click();
    await page.getByRole('button', { name: '+10', exact: true }).click();
    await counter.click();
    await expect(counter).toContainText('12');

    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect(counter).toContainText('2');

    await page.getByRole('button', { name: '+1', exact: true }).click();
    await page.keyboard.press('Space');
    await expect(counter).toContainText('3');

    await page.getByTestId('end-sitting').click();
    await expect(dialog).toBeHidden();
    await expect(tab).toContainText('Last sitting: 3');

    // The count is kept across a reload, and nothing is locked.
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('istighfar-10k')).toContainText('3');
    await page.getByRole('link', { name: /Prayer/ }).first().click();
    await expect(page).toHaveURL(/\/salah/);

    expect(errors).toEqual([]);
  });

  test('an old two-hour lock left in storage no longer traps the app', async ({ page }) => {
    await page.evaluate(() => {
      localStorage.setItem(
        'dhikrly_hardened_10k_lock_v1',
        JSON.stringify({ isActive: true, startedAt: Date.now(), expiresAt: Date.now() + 3_600_000, target: 10000 }),
      );
    });
    await page.goto('/adhkar#istighfar-10k', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('istighfar-10k')).toBeVisible();
    await expect.poll(() => page.evaluate(() => localStorage.getItem('dhikrly_hardened_10k_lock_v1'))).toBeNull();
    await page.goto('/quran', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/quran/);
  });

  test('formula and reasons come from named sources', async ({ page }) => {
    await page.goto('/adhkar#istighfar-10k', { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'Astaghfirullāha wa atūbu ilayh' }).click();
    await expect(page.getByTestId('istighfar-10k')).toContainText('I seek forgiveness from Allah and I repent to Him.');
    await page.getByRole('button', { name: 'Why Istighfār' }).click();
    const sheet = page.getByRole('dialog', { name: 'Why Istighfār' });
    await expect(sheet).toContainText('Surah Nūḥ');
  });
});
