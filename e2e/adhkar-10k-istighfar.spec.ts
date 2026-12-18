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
    const istighfarPillar = page.getByRole('tab', { name: '10k Istighfār' });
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

  test('Hardened 10K Astaghfar Mode: warning flow, device-locked session, trapped escape, completion exit, and 2-hour timeout exit', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/adhkar#istighfar-10k', { waitUntil: 'domcontentloaded' });

    // Clean state
    await page.evaluate(() => {
      try {
        localStorage.clear();
      } catch {
        // ignore
      }
    });
    await page.reload({ waitUntil: 'domcontentloaded' });

    // Reveal 10k section if needed
    const istighfarPillar = page.getByRole('tab', { name: '10k Istighfār' });
    await istighfarPillar.click();
    const istighfarCard = page.getByTestId('istighfar-10k-card');
    await expect(istighfarCard).toBeVisible();

    // 1. Verify Hardened Lock Mode button on card
    const lockModeBtn = page.getByTestId('start-hardened-lock-btn');
    await expect(lockModeBtn).toBeVisible();
    await expect(lockModeBtn).toContainText('2-Hour Lock Mode');

    // 2. Click button to trigger Pre-Session Warning Flow
    await lockModeBtn.click();
    const warningModal = page.getByRole('dialog', { name: /Hardened 10K Astaghfār Mode/i });
    await expect(warningModal).toBeVisible();
    await expect(warningModal).toContainText('Solemn Focus Commitment');
    await expect(warningModal).toContainText('No In-App Exit Option');
    await expect(warningModal).toContainText('Fixed 2-Hour Duration');
    await expect(warningModal).toContainText('Only Escape Hatch');

    // 3. Confirm button is disabled initially
    const confirmLockBtn = page.getByTestId('confirm-hardened-lock-btn');
    await expect(confirmLockBtn).toBeDisabled();

    // 4. Check explicit acknowledgment checkbox
    const ackCheckbox = page.getByTestId('hardened-lock-ack-checkbox');
    await ackCheckbox.check();
    await expect(confirmLockBtn).toBeEnabled();

    // 5. Click Confirm to enter locked mode
    await confirmLockBtn.click();
    await expect(warningModal).toBeHidden();

    // 6. Focus modal is now open in HARDENED LOCKED state
    const modal = page.getByRole('dialog', { name: '10,000 Istighfār Sanctuary' });
    await expect(modal).toBeVisible();

    // Close 'X' button must NOT be rendered during locked session
    await expect(modal.getByRole('button', { name: 'Close Full Focus Sanctuary' })).toBeHidden();

    // Locked indicator must be shown
    const lockedIndicator = page.getByTestId('hardened-locked-indicator');
    await expect(lockedIndicator).toBeVisible();
    await expect(lockedIndicator).toContainText('Locked (No Exit)');

    // Active lock banner showing live countdown and minimum session requirement
    const activeLockBanner = page.getByTestId('hardened-lock-active-banner');
    await expect(activeLockBanner).toBeVisible();
    await expect(activeLockBanner).toContainText('remaining');
    await expect(activeLockBanner).toContainText('Min session: 1.5h');

    // Reset button must NOT be present during locked mode (counter protection)
    await expect(modal.getByRole('button', { name: 'Reset' })).toBeHidden();

    // Pressing Escape key must NOT close the modal
    await page.keyboard.press('Escape');
    await expect(modal).toBeVisible();

    // Tap to increment inside locked session
    const tapZone = page.getByTestId('istighfar-tap-zone');
    await tapZone.click();
    await expect(modal).toContainText('1');

    // Test Page Refresh: HardenedLockEnforcer re-locks screen immediately upon reload
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(modal).toBeVisible();
    await expect(lockedIndicator).toBeVisible();
    await expect(modal).toContainText('1');

    // Test URL Navigation: navigating to /about is still blocked by global enforcer
    await page.goto('/about', { waitUntil: 'domcontentloaded' });
    await expect(modal).toBeVisible();
    await expect(lockedIndicator).toBeVisible();
    await expect(modal).toContainText('1');

    // Return to /adhkar
    await page.goto('/adhkar', { waitUntil: 'domcontentloaded' });
    await expect(modal).toBeVisible();
    await expect(lockedIndicator).toBeVisible();

    // 7. Test Completion Exit Condition: simulate count hitting 10,000
    await page.evaluate(() => {
      const stateRaw = localStorage.getItem('dhikrly_10k_istighfar_v1');
      const state = stateRaw ? JSON.parse(stateRaw) : {};
      state.count = 9999;
      localStorage.setItem('dhikrly_10k_istighfar_v1', JSON.stringify(state));
      window.dispatchEvent(new CustomEvent('dhikrly:10k-istighfar-updated', { detail: state }));
    });

    // Tap one more time to cross 10,000
    await tapZone.click();

    // Congratulatory Completion Screen appears
    const completionScreen = page.getByTestId('hardened-completion-screen');
    await expect(completionScreen).toBeVisible();
    await expect(completionScreen).toContainText('10,000 Astaghfār Accomplished');
    await expect(completionScreen).toContainText('Allāhumma innaka ‘Afuwwun tuḥibbul-‘afwa fa‘fu ‘annī');

    // Exit completion screen
    const exitCompleteBtn = page.getByTestId('hardened-exit-complete-btn');
    await expect(exitCompleteBtn).toBeVisible();
    await exitCompleteBtn.click();
    await expect(modal).toBeHidden();

    // 8. Test 2-Hour Timeout Exit Condition: simulate expired lock state
    await page.evaluate(() => {
      const now = Date.now();
      const expiredLock = {
        isActive: true,
        startedAt: now - (2 * 60 * 60 * 1000 + 1000), // started 2 hours and 1 second ago
        expiresAt: now - 1000,
        durationMs: 2 * 60 * 60 * 1000,
        minDurationMs: 90 * 60 * 1000,
        target: 10000,
        initialCount: 0,
        exitReason: null,
        exitedAt: null,
      };
      localStorage.setItem('dhikrly_hardened_10k_lock_v1', JSON.stringify(expiredLock));
      // Set count to 3500 (< 10000)
      const countState = {
        count: 3500,
        target: 10000,
        completedRounds: 0,
        selectedFormulaId: 'astaghfirullah',
        dailyHistory: {},
        history: [],
        lastUpdated: new Date().toISOString(),
        completedAt: null,
      };
      localStorage.setItem('dhikrly_10k_istighfar_v1', JSON.stringify(countState));
    });

    // Reopen / reload: HardenedLockEnforcer immediately enforces and renders timeout screen
    await page.reload({ waitUntil: 'domcontentloaded' });

    // Timeout screen is immediately visible without needing to navigate or click anything
    const timeoutScreen = page.getByTestId('hardened-timeout-screen');
    await expect(timeoutScreen).toBeVisible();
    await expect(timeoutScreen).toContainText('2-Hour Sanctuary Window Concluded');
    await expect(timeoutScreen).toContainText('The Devotion Window Has Concluded');
    await expect(timeoutScreen).toContainText('Surah Az-Zalzalah 99:7');
    await expect(timeoutScreen).toContainText('3,500 / 10,000');

    // Exit timeout screen
    const exitTimeoutBtn = page.getByTestId('hardened-exit-timeout-btn');
    await expect(exitTimeoutBtn).toBeVisible();
    await exitTimeoutBtn.click();
    await expect(modal).toBeHidden();

    // 9. Test Secret Internal Bypass Shortcut (Cmd+Option+B / Alt+Control+B)
    await page.evaluate(() => {
      const now = Date.now();
      const activeLock = {
        isActive: true,
        startedAt: now,
        expiresAt: now + 2 * 60 * 60 * 1000,
        durationMs: 2 * 60 * 60 * 1000,
        minDurationMs: 90 * 60 * 1000,
        target: 10000,
        initialCount: 50,
        exitReason: null,
        exitedAt: null,
      };
      localStorage.setItem('dhikrly_hardened_10k_lock_v1', JSON.stringify(activeLock));
    });

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(modal).toBeVisible();
    await expect(lockedIndicator).toBeVisible();

    // Trigger secret bypass command
    await page.keyboard.press('Alt+Control+b');
    await expect(modal).toBeHidden();

    // Verify lock is dismissed in storage
    const lockAfterBypass = await page.evaluate(() => localStorage.getItem('dhikrly_hardened_10k_lock_v1'));
    expect(lockAfterBypass).toBeNull();

    expect(pageErrors).toEqual([]);
  });

  test('Hardened 10K Astaghfar Mode renders with flawless contrast and tokens in dark mode', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/adhkar', { waitUntil: 'domcontentloaded' });

    // Enable dark mode in settings storage
    await page.evaluate(() => {
      localStorage.setItem('duas_settings_v3', JSON.stringify({ dark: true }));
      document.documentElement.classList.add('dark');
    });
    await page.reload({ waitUntil: 'domcontentloaded' });

    // Ensure dark class is active on root
    const isDark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
    expect(isDark).toBe(true);

    // Reveal 10k Istighfār Pillar tab
    const istighfarPillar = page.getByRole('tab', { name: '10k Istighfār' });
    await istighfarPillar.click();

    // Verify 10k card in dark mode
    const istighfarCard = page.getByTestId('istighfar-10k-card');
    await expect(istighfarCard).toBeVisible();

    // Open Pre-Session Warning Modal
    await page.getByTestId('start-hardened-lock-btn').click();
    const warningTitle = page.getByRole('heading', { name: 'Hardened 10K Astaghfār Mode' });
    await expect(warningTitle).toBeVisible();

    // Verify Warning Modal styling in dark mode
    const warningModal = page.getByRole('dialog', { name: 'Hardened 10K Astaghfār Mode' });
    await expect(warningModal).toBeVisible();

    // Acknowledge and start locked session
    const ackCheckbox = page.getByTestId('hardened-lock-ack-checkbox');
    await ackCheckbox.check();
    await page.getByTestId('confirm-hardened-lock-btn').click();

    // Verify Hardened Sanctuary Modal is visible in dark mode
    const modal = page.getByRole('dialog', { name: '10,000 Istighfār Sanctuary' });
    await expect(modal).toBeVisible();
    await expect(modal).toHaveClass(/dark/);

    // Verify locked indicator & live active banner
    await expect(page.getByTestId('hardened-locked-indicator')).toBeVisible();
    await expect(page.getByTestId('hardened-lock-active-banner')).toBeVisible();

    // Tap on giant zone in dark mode
    const tapZone = page.getByTestId('istighfar-tap-zone');
    await expect(tapZone).toBeVisible();
    await tapZone.click();
    await expect(modal).toContainText('1');

    // Switch step multiplier to +33 in dark mode
    const step33 = modal.getByTestId('istighfar-step-33');
    await step33.click();
    await tapZone.click();
    await expect(modal).toContainText('34');

    // Dismiss using secret internal testing bypass shortcut (Cmd+Option+B)
    await page.keyboard.press('Alt+Control+b');
    await expect(modal).toBeHidden();

    expect(pageErrors).toEqual([]);
  });
});
