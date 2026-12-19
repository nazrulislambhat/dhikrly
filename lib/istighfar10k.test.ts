import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  DEFAULT_ISTIGHFAR_10K_STATE,
  ISTIGHFAR_FORMULAS,
  ISTIGHFAR_MILESTONES,
  ISTIGHFAR_TARGET,
  ISTIGHFAR_VIRTUES,
  incrementIstighfar10k,
  loadIstighfar10kState,
  mergeIstighfar10kState,
  pushIstighfar10kToSupabase,
  pullIstighfar10kFromSupabase,
  releaseLegacyLock,
  resetIstighfar10k,
  resetIstighfar10kCache,
  sanitizeIstighfar10kState,
  saveIstighfar10kState,
  setIstighfar10kFormula,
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

  it('a device that has never counted takes the account count (the PC case)', () => {
    const freshPc = { ...DEFAULT_ISTIGHFAR_10K_STATE };
    const phone = {
      ...DEFAULT_ISTIGHFAR_10K_STATE,
      count: 1300,
      dailyHistory: { '2026-12-19': 1300 },
      lastUpdated: '2026-12-19T06:00:00.000Z',
      countUpdatedAt: '2026-12-19T06:00:00.000Z',
    };
    expect(mergeIstighfar10kState(freshPc, phone).count).toBe(1300);
    expect(mergeIstighfar10kState(phone, freshPc).count).toBe(1300);
  });

  it('a zero pushed by the old bug does not beat real progress', () => {
    const phone = { ...DEFAULT_ISTIGHFAR_10K_STATE, count: 1300, lastUpdated: '2026-12-19T06:00:00.000Z', countUpdatedAt: null };
    const zeroFromPc = { ...DEFAULT_ISTIGHFAR_10K_STATE, count: 0, lastUpdated: '2026-12-19T09:00:00.000Z', countUpdatedAt: null };
    expect(mergeIstighfar10kState(phone, zeroFromPc).count).toBe(1300);
  });

  it('the later count wins once both devices have counted', () => {
    const a = { ...DEFAULT_ISTIGHFAR_10K_STATE, count: 500, countUpdatedAt: '2026-12-19T06:00:00.000Z' };
    const b = { ...DEFAULT_ISTIGHFAR_10K_STATE, count: 800, countUpdatedAt: '2026-12-19T07:00:00.000Z' };
    expect(mergeIstighfar10kState(a, b).count).toBe(800);
    expect(mergeIstighfar10kState(b, a).count).toBe(800);
  });

  it('keeps every day from both sides', () => {
    const a = { ...DEFAULT_ISTIGHFAR_10K_STATE, dailyHistory: { '2026-12-18': 200 } };
    const b = { ...DEFAULT_ISTIGHFAR_10K_STATE, dailyHistory: { '2026-12-19': 300, '2026-12-18': 100 } };
    const m = mergeIstighfar10kState(a, b);
    expect(m.dailyHistory).toEqual({ '2026-12-18': 200, '2026-12-19': 300 });
  });

  it('handles push and pull gracefully when unconfigured or offline', async () => {
    const pushResult = await pushIstighfar10kToSupabase('test-user-id', DEFAULT_ISTIGHFAR_10K_STATE);
    expect(typeof pushResult).toBe('boolean');

    const pullResult = await pullIstighfar10kFromSupabase('test-user-id');
    expect(pullResult === null || typeof pullResult === 'object').toBe(true);
  });

  it('a reset sticks against an older, larger count', () => {
    const local = { ...DEFAULT_ISTIGHFAR_10K_STATE, count: 0, countUpdatedAt: '2026-12-19T10:00:00.000Z' };
    const staleRemote = {
      ...DEFAULT_ISTIGHFAR_10K_STATE,
      count: 1300,
      dailyHistory: { '2026-12-18': 1300 },
      countUpdatedAt: '2026-12-18T20:00:00.000Z',
    };
    const merged = mergeIstighfar10kState(local, staleRemote);
    expect(merged.count).toBe(0);
    expect(merged.dailyHistory['2026-12-18']).toBe(1300);
  });

  it('releases the old two-hour lock left in storage', () => {
    localStorage.setItem('dhikrly_hardened_10k_lock_v1', JSON.stringify({ isActive: true, startedAt: 1 }));
    releaseLegacyLock();
    expect(localStorage.getItem('dhikrly_hardened_10k_lock_v1')).toBeNull();
  });
});
