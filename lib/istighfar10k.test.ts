import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  DEFAULT_ISTIGHFAR_10K_STATE,
  HARDENED_LOCK_DURATION_MS,
  HARDENED_LOCK_MIN_DURATION_MS,
  ISTIGHFAR_FORMULAS,
  ISTIGHFAR_MILESTONES,
  ISTIGHFAR_TARGET,
  ISTIGHFAR_VIRTUES,
  checkHardenedLock,
  dismissHardenedLockExit,
  getHardenedLockState,
  incrementIstighfar10k,
  loadIstighfar10kState,
  mergeIstighfar10kState,
  pushIstighfar10kToSupabase,
  pullIstighfar10kFromSupabase,
  resetIstighfar10k,
  resetIstighfar10kCache,
  sanitizeHardenedLockState,
  sanitizeIstighfar10kState,
  saveHardenedLockState,
  saveIstighfar10kState,
  setIstighfar10kFormula,
  startHardenedLock,
  undoIstighfar10k,
} from './istighfar10k';

const createStorageMock = (): Storage => {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, val: string) => {
      store[key] = String(val);
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
    key: (index: number) => Object.keys(store)[index] ?? null,
    get length() {
      return Object.keys(store).length;
    },
  };
};

describe('lib/istighfar10k', () => {
  let storageMock: Storage;

  beforeEach(() => {
    storageMock = createStorageMock();
    const mockWindow = {
      localStorage: storageMock,
      dispatchEvent: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    } as unknown as Window & typeof globalThis;

    vi.stubGlobal('localStorage', storageMock);
    vi.stubGlobal('window', mockWindow);
    vi.restoreAllMocks();
    resetIstighfar10kCache();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('provides default state when storage is empty', () => {
    const state = loadIstighfar10kState();
    expect(state.count).toBe(0);
    expect(state.target).toBe(ISTIGHFAR_TARGET);
    expect(state.selectedFormulaId).toBe('astaghfirullah');
    expect(state.history).toEqual([]);
    expect(state.completedAt).toBeNull();
  });

  it('sanitizes corrupt or partial storage safely without throwing', () => {
    const corrupt = {
      count: -40,
      target: 'invalid',
      selectedFormulaId: 'unknown-id',
      dailyHistory: null,
      history: 'not-an-array',
    };
    const sanitized = sanitizeIstighfar10kState(corrupt);
    expect(sanitized.count).toBe(0);
    expect(sanitized.target).toBe(ISTIGHFAR_TARGET);
    expect(sanitized.selectedFormulaId).toBe('astaghfirullah');
    expect(sanitized.dailyHistory).toEqual({});
    expect(sanitized.history).toEqual([]);
  });

  it('increments counter with safe limits and tracks delta history', () => {
    const { state: s1 } = incrementIstighfar10k(1);
    expect(s1.count).toBe(1);
    expect(s1.history).toEqual([1]);

    const { state: s2 } = incrementIstighfar10k(33);
    expect(s2.count).toBe(34);
    expect(s2.history).toEqual([1, 33]);

    const { state: s3 } = incrementIstighfar10k(100);
    expect(s3.count).toBe(134);
    expect(s3.history).toEqual([1, 33, 100]);
  });

  it('undoes recent increments cleanly', () => {
    incrementIstighfar10k(10);
    incrementIstighfar10k(100);
    let current = loadIstighfar10kState();
    expect(current.count).toBe(110);

    current = undoIstighfar10k();
    expect(current.count).toBe(10);
    expect(current.history).toEqual([10]);

    current = undoIstighfar10k();
    expect(current.count).toBe(0);
    expect(current.history).toEqual([]);

    // Extra undo on empty does not go below zero
    current = undoIstighfar10k();
    expect(current.count).toBe(0);
  });

  it('resets progress back to zero with confirmation state', () => {
    incrementIstighfar10k(500);
    const reset = resetIstighfar10k();
    expect(reset.count).toBe(0);
    expect(reset.history).toEqual([]);
    expect(reset.completedAt).toBeNull();
  });

  it('detects milestone crossings and completion at 10,000', () => {
    saveIstighfar10kState({
      ...DEFAULT_ISTIGHFAR_10K_STATE,
      count: 990,
    });

    const { reachedMilestone, justCompleted, state } = incrementIstighfar10k(10);
    expect(state.count).toBe(1000);
    expect(reachedMilestone?.count).toBe(1000);
    expect(reachedMilestone?.title).toBe('Dawn of Forgiveness');
    expect(justCompleted).toBe(false);

    // Now jump near target
    saveIstighfar10kState({
      ...state,
      count: 9950,
    });
    const finalRun = incrementIstighfar10k(100);
    expect(finalRun.state.count).toBe(10050);
    expect(finalRun.justCompleted).toBe(true);
    expect(finalRun.reachedMilestone?.count).toBe(10000);
    expect(finalRun.state.completedAt).toBeTruthy();
  });

  it('allows switching between authentic Istighfar formulas', () => {
    const updated = setIstighfar10kFormula('rabbi-ghfir-li');
    expect(updated.selectedFormulaId).toBe('rabbi-ghfir-li');
    expect(loadIstighfar10kState().selectedFormulaId).toBe('rabbi-ghfir-li');

    // Reject unknown formula id
    const invalid = setIstighfar10kFormula('non-existent');
    expect(invalid.selectedFormulaId).toBe('rabbi-ghfir-li');
  });

  it('verifies all virtues have authentic source citations and non-empty texts', () => {
    expect(ISTIGHFAR_VIRTUES.length).toBeGreaterThanOrEqual(5);
    for (const v of ISTIGHFAR_VIRTUES) {
      expect(v.source.length).toBeGreaterThan(5);
      expect(v.text.length).toBeGreaterThan(10);
      expect(v.benefit.length).toBeGreaterThan(10);
    }
  });

  it('verifies milestones cover 10k progression', () => {
    expect(ISTIGHFAR_MILESTONES.map((m) => m.count)).toEqual([
      1000, 2500, 5000, 7500, 10000,
    ]);
    expect(ISTIGHFAR_FORMULAS.length).toBe(3);
  });

  it('merges local and remote states non-destructively', () => {
    const local = {
      ...DEFAULT_ISTIGHFAR_10K_STATE,
      count: 2400,
      completedRounds: 1,
      dailyHistory: { '2026-11-20': 400, '2026-11-21': 2000 },
      selectedFormulaId: 'astaghfirullah',
      lastUpdated: '2026-11-21T08:00:00.000Z',
    };

    const remote = {
      ...DEFAULT_ISTIGHFAR_10K_STATE,
      count: 3500,
      completedRounds: 1,
      dailyHistory: { '2026-11-20': 500, '2026-11-19': 3000 },
      selectedFormulaId: 'wa-atubu-ilayh',
      lastUpdated: '2026-11-21T09:00:00.000Z',
    };

    const merged = mergeIstighfar10kState(local, remote);
    // Count should be max
    expect(merged.count).toBe(3500);
    expect(merged.completedRounds).toBe(1);
    // Daily history should merge and take max per date
    expect(merged.dailyHistory['2026-11-19']).toBe(3000);
    expect(merged.dailyHistory['2026-11-20']).toBe(500);
    expect(merged.dailyHistory['2026-11-21']).toBe(2000);
    // Formula from later timestamp
    expect(merged.selectedFormulaId).toBe('wa-atubu-ilayh');
  });

  it('handles push and pull gracefully when unconfigured or offline', async () => {
    const pushResult = await pushIstighfar10kToSupabase('test-user-id', DEFAULT_ISTIGHFAR_10K_STATE);
    expect(typeof pushResult).toBe('boolean');

    const pullResult = await pullIstighfar10kFromSupabase('test-user-id');
    expect(pullResult === null || typeof pullResult === 'object').toBe(true);
  });

  describe('Hardened 10K Astaghfar Mode (Strict Lock)', () => {
    it('starts with idle status when no lock session is active', () => {
      const status = checkHardenedLock();
      expect(status.isLocked).toBe(false);
      expect(status.reason).toBe('idle');
      expect(status.remainingMs).toBe(0);
      expect(status.lockState).toBeNull();
    });

    it('initializes hardened lock with fixed 2-hour duration and 1.5h minimum length', () => {
      const startTime = 1_700_000_000_000;
      vi.spyOn(Date, 'now').mockReturnValue(startTime);

      const lock = startHardenedLock(250);
      expect(lock.isActive).toBe(true);
      expect(lock.startedAt).toBe(startTime);
      expect(lock.durationMs).toBe(HARDENED_LOCK_DURATION_MS);
      expect(lock.durationMs).toBe(2 * 60 * 60 * 1000); // 7,200,000 ms = 2 hours
      expect(lock.minDurationMs).toBe(HARDENED_LOCK_MIN_DURATION_MS);
      expect(lock.minDurationMs).toBe(90 * 60 * 1000); // 5,400,000 ms = 1.5 hours
      expect(lock.expiresAt).toBe(startTime + 2 * 60 * 60 * 1000);
      expect(lock.initialCount).toBe(250);
      expect(lock.target).toBe(10_000);
      expect(lock.exitReason).toBeNull();

      const status = checkHardenedLock(250);
      expect(status.isLocked).toBe(true);
      expect(status.reason).toBe('active');
      expect(status.remainingMs).toBe(2 * 60 * 60 * 1000);
      expect(status.isPastMinDuration).toBe(false);
    });

    it('detects when 1.5h minimum duration has passed during active session', () => {
      const startTime = 1_700_000_000_000;
      vi.spyOn(Date, 'now').mockReturnValue(startTime);
      startHardenedLock(0);

      // Advance 1 hour (60 mins)
      vi.spyOn(Date, 'now').mockReturnValue(startTime + 60 * 60 * 1000);
      let status = checkHardenedLock(3000);
      expect(status.isLocked).toBe(true);
      expect(status.isPastMinDuration).toBe(false);
      expect(status.elapsedMs).toBe(60 * 60 * 1000);

      // Advance to 1 hour 35 mins (95 mins) - past 1.5 hours
      vi.spyOn(Date, 'now').mockReturnValue(startTime + 95 * 60 * 1000);
      status = checkHardenedLock(6000);
      expect(status.isLocked).toBe(true);
      expect(status.isPastMinDuration).toBe(true);
      expect(status.remainingMs).toBe(25 * 60 * 1000);
    });

    it('lifts lock with completion status when 10,000 Astaghfar are completed', () => {
      const startTime = 1_700_000_000_000;
      vi.spyOn(Date, 'now').mockReturnValue(startTime);
      startHardenedLock(9_900);

      // Complete the remaining 100
      vi.spyOn(Date, 'now').mockReturnValue(startTime + 30 * 60 * 1000);
      const status = checkHardenedLock(10_000);

      expect(status.isLocked).toBe(false);
      expect(status.reason).toBe('completed');
      expect(status.remainingMs).toBe(0);
      expect(status.lockState?.isActive).toBe(false);
      expect(status.lockState?.exitReason).toBe('completed');
      expect(status.lockState?.exitedAt).toBe(startTime + 30 * 60 * 1000);
    });

    it('lifts lock with timeout status when 2 hours elapse without reaching 10,000', () => {
      const startTime = 1_700_000_000_000;
      vi.spyOn(Date, 'now').mockReturnValue(startTime);
      startHardenedLock(0);

      // Advance 2 hours and 5 minutes (timeout reached)
      const afterExpiry = startTime + 2 * 60 * 60 * 1000 + 5 * 60 * 1000;
      vi.spyOn(Date, 'now').mockReturnValue(afterExpiry);

      const status = checkHardenedLock(4_500);
      expect(status.isLocked).toBe(false);
      expect(status.reason).toBe('timeout');
      expect(status.remainingMs).toBe(0);
      expect(status.isPastMinDuration).toBe(true);
      expect(status.lockState?.isActive).toBe(false);
      expect(status.lockState?.exitReason).toBe('timeout');
    });

    it('dismisses lock state cleanly after user acknowledges end-state screen', () => {
      const startTime = 1_700_000_000_000;
      vi.spyOn(Date, 'now').mockReturnValue(startTime);
      startHardenedLock(0);

      // Trigger completion
      checkHardenedLock(10_000);
      expect(getHardenedLockState()?.exitReason).toBe('completed');

      // Dismiss
      dismissHardenedLockExit();
      expect(getHardenedLockState()).toBeNull();
      const status = checkHardenedLock();
      expect(status.reason).toBe('idle');
      expect(status.isLocked).toBe(false);
    });

    it('sanitizes corrupt lock storage safely', () => {
      expect(sanitizeHardenedLockState(null)).toBeNull();
      expect(sanitizeHardenedLockState({})).toBeNull();
      expect(sanitizeHardenedLockState({ startedAt: 'not-a-number' })).toBeNull();

      const partial = sanitizeHardenedLockState({
        startedAt: 1_700_000_000_000,
        isActive: true,
        target: 'invalid',
        initialCount: -5,
      });
      expect(partial).not.toBeNull();
      expect(partial?.startedAt).toBe(1_700_000_000_000);
      expect(partial?.durationMs).toBe(HARDENED_LOCK_DURATION_MS);
      expect(partial?.target).toBe(10_000);
      expect(partial?.initialCount).toBe(0);
    });
  });
});
