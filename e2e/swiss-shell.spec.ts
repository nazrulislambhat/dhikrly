import { test, expect, type Page } from '@playwright/test';

const BENGALURU = {
  lat: 12.9716,
  lng: 77.5946,
  city: 'Bengaluru',
  country: 'India',
  timezone: 'Asia/Kolkata',
};

async function freshStart(page: Page, path: string) {
  // The Next.js dev overlay badge sits over the bottom-left of the screen in dev runs.
  await page.addStyleTag({ content: 'nextjs-portal{display:none!important}' }).catch(() => {});
  await page.addInitScript(() => {
    const hide = () => {
      const st = document.createElement('style');
      st.textContent = 'nextjs-portal{display:none!important}';
      document.documentElement.appendChild(st);
    };
    if (document.documentElement) hide();
    else document.addEventListener('DOMContentLoaded', hide);
  });
  await page.goto(path, { waitUntil: 'domcontentloaded' });
  await page.evaluate((loc) => {
    try {
      localStorage.clear();
      const raw = localStorage.getItem('dhikrly_salah_settings');
      const settings = raw ? JSON.parse(raw) : {};
      localStorage.setItem('dhikrly_salah_settings', JSON.stringify({ ...settings, location: loc }));
    } catch {
      // storage blocked: the test still runs on the fallback city
    }
  }, BENGALURU);
  await page.reload({ waitUntil: 'domcontentloaded' });
}

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  return errors;
}

test.describe('Pill bar', () => {
  test('moves between the five main screens and marks the current one', async ({ page }) => {
    const errors = collectErrors(page);
    await freshStart(page, '/today');
    const nav = page.getByRole('navigation', { name: 'Main' });
    await expect(nav).toBeVisible();

    const stops: Array<[string, RegExp]> = [
      ['Prayer', /\/salah/],
      ['Qur’an', /\/quran/],
      ['Dhikr', /\/adhkar/],
      ['More', /\/more/],
      ['Today', /\/today|\/$/],
    ];
    for (const [label, url] of stops) {
      await nav.getByRole('link', { name: label, exact: true }).click();
      await expect(page).toHaveURL(url);
      await expect(nav.getByRole('link', { name: label, exact: true })).toHaveAttribute('aria-current', 'page');
    }
    expect(errors).toEqual([]);
  });

  test('stays inside the screen width', async ({ page }) => {
    await freshStart(page, '/today');
    const box = await page.getByRole('navigation', { name: 'Main' }).locator('> div').boundingBox();
    const width = page.viewportSize()!.width;
    expect(box).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(width);
  });
});

test.describe('Today', () => {
  test('shows the next prayer and marks the current one as prayed', async ({ page }) => {
    const errors = collectErrors(page);
    await freshStart(page, '/today');
    await expect(page.getByText('Next prayer')).toBeVisible();

    const mark = page.getByRole('button', { name: /^I’ve prayed / });
    if (await mark.count()) {
      const label = (await mark.textContent())!.replace('I’ve prayed ', '').trim();
      await mark.click();
      await expect(page.getByText(`${label} is marked as prayed.`)).toBeVisible();
      const saved = await page.evaluate(() => Object.keys(localStorage).join(' '));
      expect(saved).toMatch(/salah/i);
    }
    expect(errors).toEqual([]);
  });
});

test.describe('Accent colour', () => {
  test('changes the tint, survives a reload and goes back to blue', async ({ page }) => {
    const errors = collectErrors(page);
    await freshStart(page, '/settings?tab=appearance');

    const group = page.getByRole('radiogroup').filter({ has: page.getByRole('radio', { name: 'Teal' }) });
    await expect(group.getByRole('radio', { name: 'Emerald (default)' })).toHaveAttribute('aria-checked', 'true');

    await group.getByRole('radio', { name: 'Teal' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-accent', 'teal');
    const tint = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--tint').trim());
    expect(tint.toLowerCase()).not.toBe('#0b7a50');

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('html')).toHaveAttribute('data-accent', 'teal');
    await expect(group.getByRole('radio', { name: 'Teal' })).toHaveAttribute('aria-checked', 'true');

    await group.getByRole('radio', { name: 'Emerald (default)' }).click();
    await expect(page.locator('html')).not.toHaveAttribute('data-accent', /.+/);
    expect(errors).toEqual([]);
  });
});
