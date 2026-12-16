import { expect, test } from '@playwright/test';

const BENGALURU_SETTINGS = {
  calcMethod: 'Karachi',
  asrMethod: 'Standard',
  trackSunnah: true,
  trackTahajjud: true,
  trackNafl: true,
  tahajjudNotif: false,
  location: {
    lat: 12.9716,
    lng: 77.5946,
    city: 'Bengaluru',
    country: 'India',
    timezone: 'Asia/Kolkata',
  },
  localMasjid: null,
  localMasjids: [],
  selectedMasjidId: null,
};

test.describe('Sidebar keeps the time', () => {
  test('renders period colors, pinned 8 vs all 19 tools, 76px collapsed rail, Friday Jumuʿah, Settings toggle, and phone Today header', async ({
    page,
    isMobile,
  }) => {
    // 2026-12-15 13:30 IST (08:00 UTC) -> Bengaluru Dhuhr period counting down to Asr
    const dec15Afternoon = new Date('2026-12-15T08:00:00.000Z');
    await page.clock.install({ time: dec15Afternoon });

    await page.addInitScript((settings) => {
      localStorage.setItem('salah_settings_v1', JSON.stringify(settings));
      localStorage.removeItem('dhikrly_sidebar_collapsed_v1');
      localStorage.setItem('duas_settings_v3', JSON.stringify({ dark: false, sidebarFollowsTime: true }));
    }, BENGALURU_SETTINGS);

    await page.goto('/today', { waitUntil: 'networkidle' });

    if (isMobile) {
      const phoneHeader = page.getByTestId('phone-today-period-header');
      await expect(phoneHeader).toHaveAttribute('data-period', 'dhuhr');
      await expect(phoneHeader.getByRole('heading', { name: 'Dhuhr' })).toBeVisible();
      await expect(phoneHeader.locator('.period-band')).toContainText('Asr');
      return;
    }

    const sidebar = page.locator('aside[aria-label="Primary sidebar navigation"]');
    await expect(sidebar).toBeVisible();
    await expect(sidebar).toHaveAttribute('data-period', 'dhuhr');
    await expect(sidebar).toContainText('Dhuhr');
    await expect(sidebar).toContainText('until Asr at');
    await expect(sidebar.locator('.period-band')).toContainText('Asr in');

    // Toggle All 19 tools -> heading shrinks to 30px and 5 groups appear -> back to Show my 8 only
    await sidebar.getByRole('button', { name: 'All 19 tools' }).click();
    await expect(sidebar).toContainText('Pray');
    await expect(sidebar).toContainText('Remember');
    await expect(sidebar).toContainText('Read');
    await expect(sidebar).toContainText('Seasons');
    await expect(sidebar).toContainText('Everyday');
    const expandedHeadingSize = await sidebar
      .locator('.font-display')
      .nth(1)
      .evaluate((el) => getComputedStyle(el).fontSize);
    expect(expandedHeadingSize).toBe('30px');

    await sidebar.getByRole('button', { name: 'Show my 8 only' }).click();
    const pinnedHeadingSize = await sidebar
      .locator('.font-display')
      .nth(1)
      .evaluate((el) => getComputedStyle(el).fontSize);
    expect(pinnedHeadingSize).toBe('44px');

    // Collapsed 76px state + band
    await sidebar.getByRole('button', { name: 'Collapse sidebar' }).click();
    const collapsedWidth = await sidebar.evaluate((el) => el.getBoundingClientRect().width);
    expect(Math.round(collapsedWidth)).toBe(76);
    await expect(sidebar.locator('.period-band')).toContainText('Asr');
    await sidebar.getByRole('button', { name: 'Expand sidebar' }).click();
    const expandedWidth = await sidebar.evaluate((el) => el.getBoundingClientRect().width);
    expect(Math.round(expandedWidth)).toBe(240);

    // Advance clock to Asr boundary without reload and trigger window focus -> switches to Asr
    await page.clock.setFixedTime(new Date('2026-12-15T11:15:00.000Z')); // 16:45 IST (Asr)
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect(sidebar).toHaveAttribute('data-period', 'asr');
    await expect(sidebar).toContainText('Asr');
    await expect(sidebar).toContainText('until Maghrib at');

    // Visible focus outline on sidebar link when navigated by keyboard
    const todayLink = sidebar.getByRole('link', { name: 'Today', exact: true });
    await todayLink.focus();
    await page.keyboard.press('Tab');
    const salahLink = sidebar.getByRole('link', { name: 'Ṣalāh times', exact: true });
    await expect(salahLink).toBeFocused();
    const outlineStyle = await salahLink.evaluate((el) => getComputedStyle(el).outlineStyle);
    expect(outlineStyle).not.toBe('none');

    // Reduced motion disables transition (0s or <= 0.01ms global reduced-motion reset)
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const reducedTransition = await sidebar.evaluate((el) => getComputedStyle(el).transitionDuration);
    expect(parseFloat(reducedTransition)).toBeLessThanOrEqual(0.001);
    await page.emulateMedia({ reducedMotion: 'no-preference' });

    // Night theme keeps the exact same period color on the sidebar
    await page.getByRole('button', { name: 'Switch to Night theme' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'night');
    await expect(sidebar).toHaveCSS('background-color', 'rgb(242, 182, 52)'); // #F2B634

    // Settings Appearance toggle ("Sidebar follows the time")
    await page.goto('/settings', { waitUntil: 'networkidle' });
    const toggle = page.getByRole('switch', { name: 'Sidebar follows the time' });
    await expect(toggle).toHaveAttribute('aria-checked', 'true');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-checked', 'false');
    await expect(sidebar).toHaveAttribute('data-period-sidebar', 'off');
    await expect(sidebar).toHaveCSS('background-color', 'rgb(14, 31, 77)'); // #0E1F4D
  });

  test('Friday displays Jumuʿah instead of Dhuhr', async ({ page, isMobile }) => {
    // 2026-12-18 (Friday) 13:00 IST (07:30 UTC)
    await page.clock.install({ time: new Date('2026-12-18T07:30:00.000Z') });
    await page.addInitScript((settings) => {
      localStorage.setItem('salah_settings_v1', JSON.stringify(settings));
      localStorage.setItem('duas_settings_v3', JSON.stringify({ dark: false, sidebarFollowsTime: true }));
    }, BENGALURU_SETTINGS);

    await page.goto('/today', { waitUntil: 'networkidle' });
    if (isMobile) {
      await expect(page.getByTestId('phone-today-period-header')).toContainText('Jumuʿah');
    } else {
      await expect(page.locator('aside[aria-label="Primary sidebar navigation"]')).toContainText('Jumuʿah');
    }
  });
});
