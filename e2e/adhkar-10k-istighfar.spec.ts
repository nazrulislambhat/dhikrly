import { test, expect } from '@playwright/test';

test.describe('10,000 Istighfār Sanctuary & Virtues Feature', () => {
  test('renders 10k Istighfār card on /adhkar, handles multi-step increments, undo, formula switching, virtues drawer, and focus modal', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/adhkar', { waitUntil: 'domcontentloaded' });

    // Clear local storage prior to testing for deterministic starting state
    await page.evaluate(() => {
      try {
        localStorage.clear();
      } catch {
        // ignore
      }
    });
    await page.reload({ waitUntil: 'domcontentloaded' });

    // Verify 10k Istighfar Card is NOT shown by default at the top of Daily Adhkar
    const istighfarSection = page.getByTestId('istighfar-10k-card');
    await expect(istighfarSection).toBeHidden();

    // Click 10k Istighfār Pillar Tab to reveal sanctuary
    const istighfarPillar = page.getByTestId('pillar-tab-istighfar');
    await expect(istighfarPillar).toBeVisible();
    await istighfarPillar.click();

    // Verify 10k Istighfar Card is now visible
    await expect(istighfarSection).toBeVisible();
    await expect(istighfarSection).toContainText('10,000 Istighfār Sanctuary');
    await expect(istighfarSection).toContainText('0 / 10,000');

    // Verify Sayyid al-Istighfar was removed from formulas (too long for 10k devotion)
    await expect(page.getByText('Sayyid al-Istighfār')).toBeHidden();

    // Check touch target minimum size (>= 44px)
    const add1Btn = page.getByTestId('card-istighfar-add-1');
    await expect(add1Btn).toBeVisible();
    const btnBox = await add1Btn.boundingBox();
    expect(btnBox).not.toBeNull();
    expect(btnBox!.height).toBeGreaterThanOrEqual(44);

    // Test increments: +1, +10, +33, +100
    await add1Btn.click();
    await expect(istighfarSection).toContainText('1 / 10,000');

    await page.getByTestId('card-istighfar-add-10').click();
    await expect(istighfarSection).toContainText('11 / 10,000');

    await page.getByTestId('card-istighfar-add-33').click();
    await expect(istighfarSection).toContainText('44 / 10,000');

    await page.getByTestId('card-istighfar-add-100').click();
    await expect(istighfarSection).toContainText('144 / 10,000');

    // Test Undo button
    const undoBtn = page.getByTestId('card-istighfar-undo');
    await expect(undoBtn).toBeEnabled();
    await expect(undoBtn).toContainText('-100');
    await undoBtn.click();
    await expect(istighfarSection).toContainText('44 / 10,000');

    // Test Signature Tasbeeh Tap Button on the Card
    const tasbeehBtn = page.getByTestId('card-istighfar-tasbeeh-btn');
    await expect(tasbeehBtn).toBeVisible();
    await tasbeehBtn.click();
    await expect(istighfarSection).toContainText('45 / 10,000');

    // Change step multiplier on the card to +33 and tap Tasbeeh button
    const step33Btn = istighfarSection.getByTestId('istighfar-step-33');
    await step33Btn.click();
    await tasbeehBtn.click();
    await expect(istighfarSection).toContainText('78 / 10,000');

    // Test Expandable Virtues Drawer
    const virtuesToggle = page.getByTestId('toggle-istighfar-virtues');
    await expect(virtuesToggle).toBeVisible();
    await virtuesToggle.click();
    await expect(page.getByText('Surah Nūḥ (71:10–12)')).toBeVisible();
    await expect(page.getByText('Imam Aḥmad ibn Ḥanbal & The Baker')).toBeVisible();

    // Test Full Focus Mode Modal opens full screen and has no animate-fade-in
    await page.getByRole('button', { name: /Full Focus Mode/i }).click();
    const modal = page.getByRole('dialog', { name: '10,000 Istighfār Sanctuary' });
    await expect(modal).toBeVisible();
    await expect(modal).not.toHaveClass(/animate-fade-in/);
    const modalBox = await modal.boundingBox();
    expect(modalBox).not.toBeNull();
    const viewport = page.viewportSize();
    if (viewport) {
      expect(modalBox!.width).toBeGreaterThanOrEqual(viewport.width - 2);
      expect(modalBox!.height).toBeGreaterThanOrEqual(viewport.height - 2);
    }
    await expect(modal).toContainText('78');

    // Tap on the giant circular tap zone inside modal
    const tapZone = page.getByTestId('istighfar-tap-zone');
    await expect(tapZone).toBeVisible();
    await tapZone.click();
    await expect(modal).toContainText('79');

    // Change step in modal to +100 and tap
    await modal.getByTestId('istighfar-step-100').click();
    await tapZone.click();
    await expect(modal).toContainText('179');

    // Close modal via Escape
    await page.keyboard.press('Escape');
    await expect(modal).toBeHidden();

    // Ensure main page reflects modal increment
    await expect(istighfarSection).toContainText('179 / 10,000');

    // Navigate to /insights and verify 10k Istighfar reflection as separate section
    await page.goto('/insights', { waitUntil: 'domcontentloaded' });
    const istighfarTab = page.getByTestId('tab-istighfar');
    await expect(istighfarTab).toBeVisible();
    await istighfarTab.click();

    // Verify 10k Istighfar section in insights
    await expect(page.getByText('10,000 Istighfār Spiritual Insights')).toBeVisible();
    const progressEl = page.getByTestId('insights-istighfar-progress');
    await expect(progressEl).toBeVisible();
    await expect(progressEl).toContainText('179');
    await expect(progressEl).toContainText('10,000');
    await expect(page.getByText('10,000 Spiritual Milestone Roadmap')).toBeVisible();

    // Tap interactive Tasbeeh counter inside insights
    const insightsTasbeehBtn = page.getByTestId('insights-istighfar-tasbeeh-btn');
    await expect(insightsTasbeehBtn).toBeVisible();
    await insightsTasbeehBtn.click();
    await expect(progressEl).toContainText('180');

    // Ensure no horizontal scroll overflow
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(hasOverflow).toBe(false);
    expect(pageErrors).toEqual([]);
  });
});
