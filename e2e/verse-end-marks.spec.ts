import { expect, test } from '@playwright/test';

// Sūrat al-Ikhlāṣ, al-Falaq and an-Nās use the verse-end mark (۝, U+06DD). It must be
// drawn with Amiri, which has the glyph; system fallback fonts often show an empty box.
for (const theme of ['light', 'dark'] as const) {
  test(`verse-end marks draw in Amiri (${theme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme });
    await page.addInitScript((dark) => {
      localStorage.setItem('duas_settings_v3', JSON.stringify({ dark }));
      localStorage.setItem('dhikrly_onboarded_v1', '1');
    }, theme === 'dark');
    await page.goto('/adhkar#all-readings');
    for (const name of ['Al-Ikhlāṣ', 'Al-Falaq', 'An-Nās']) {
      await page.locator('button', { hasText: `Surah ${name}` }).first().click();
      const verse = page.locator('.font-quran', { hasText: '\u06dd' }).first();
      await expect(verse).toBeVisible();
      const faces = await page.evaluate(async () => {
        const loaded = await document.fonts.load('32px Amiri', '\u06dd');
        return loaded.map((f) => `${f.family}:${f.status}`);
      });
      expect(faces.length, `${name}: an Amiri face covering U+06DD`).toBeGreaterThan(0);
      expect(faces.every((f) => f.endsWith(':loaded'))).toBe(true);
      expect(await verse.evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(/^Amiri/);
      await page.keyboard.press('Escape');
    }
  });
}
