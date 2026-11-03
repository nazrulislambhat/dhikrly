import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  applyPromoCode,
  FIFTY_PROMO_CODES,
  getProStatus,
  PRO_FEATURES,
  isProActive,
} from './proStorage';

describe('proStorage (100% Free Waqf Mode)', () => {
  it('returns active lifetime Pro status by default for every user', () => {
    const status = getProStatus();
    expect(status.isPro).toBe(true);
    expect(status.tier).toBe('lifetime');
    expect(isProActive()).toBe(true);
  });

  it('verifies that promo codes confirm all features are free', () => {
    const resRamadan = applyPromoCode('ramadan');
    expect(resRamadan.success).toBe(true);
    expect(resRamadan.tier).toBe('lifetime');
    expect(resRamadan.message).toContain('100% free forever');

    const resFifty = applyPromoCode('DHIKR-1YR-8A2F');
    expect(resFifty.success).toBe(true);
    expect(resFifty.tier).toBe('lifetime');
  });

  it('contains 50 promo codes that confirm free status', () => {
    expect(FIFTY_PROMO_CODES).toHaveLength(50);
    const uniqueSet = new Set(FIFTY_PROMO_CODES);
    expect(uniqueSet.size).toBe(50);
  });

  it('rejects invalid promo codes', () => {
    const res = applyPromoCode('INVALID_CODE_123');
    expect(res.success).toBe(false);
  });

  it('includes all companion halal features', () => {
    expect(PRO_FEATURES.length).toBeGreaterThanOrEqual(6);
    const ids = PRO_FEATURES.map((f) => f.id);
    expect(ids).toContain('ai_hifdh');
    expect(ids).toContain('cloud_sync');
    expect(ids).toContain('soundscapes');
    expect(ids).toContain('analytics');
    expect(ids).toContain('zakat_screener');
    expect(ids).toContain('waqf_giveback');
  });
});
