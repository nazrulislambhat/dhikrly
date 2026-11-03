import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest';
import {
  calculateTierExpiry,
  getPlanSubunits,
  getStripeConfig,
  resetStripeClient,
  STRIPE_PLAN_SUBUNITS,
  createStripeCheckoutSession,
} from './stripe';

describe('Stripe Subunits & Currency', () => {
  it('correctly maps Indian Rupee subunits in paise (₹1 = 100 paise)', () => {
    expect(STRIPE_PLAN_SUBUNITS.IN.annual).toBe(119900);
    expect(STRIPE_PLAN_SUBUNITS.IN.monthly).toBe(14900);
    expect(STRIPE_PLAN_SUBUNITS.IN.lifetime).toBe(249900);

    const annual = getPlanSubunits('IN', 'annual');
    expect(annual.amount).toBe(119900);
    expect(annual.currency).toBe('inr');

    const monthly = getPlanSubunits('IN', 'monthly');
    expect(monthly.amount).toBe(14900);
    expect(monthly.currency).toBe('inr');

    const lifetime = getPlanSubunits('IN', 'lifetime');
    expect(lifetime.amount).toBe(249900);
    expect(lifetime.currency).toBe('inr');
  });

  it('correctly maps Global USD subunits in cents ($1 = 100 cents)', () => {
    expect(STRIPE_PLAN_SUBUNITS.GLOBAL.annual).toBe(2499);
    expect(STRIPE_PLAN_SUBUNITS.GLOBAL.monthly).toBe(299);
    expect(STRIPE_PLAN_SUBUNITS.GLOBAL.lifetime).toBe(4999);

    const annual = getPlanSubunits('GLOBAL', 'annual');
    expect(annual.amount).toBe(2499);
    expect(annual.currency).toBe('usd');

    const monthly = getPlanSubunits('GLOBAL', 'monthly');
    expect(monthly.amount).toBe(299);
    expect(monthly.currency).toBe('usd');

    const lifetime = getPlanSubunits('GLOBAL', 'lifetime');
    expect(lifetime.amount).toBe(4999);
    expect(lifetime.currency).toBe('usd');
  });
});

describe('Stripe Expiry Calculations', () => {
  it('returns undefined for lifetime passes (Waqf pass has no expiration)', () => {
    expect(calculateTierExpiry('lifetime')).toBeUndefined();
  });

  it('calculates 1-month expiry for monthly subscriptions', () => {
    const base = new Date('2026-06-01T12:00:00Z');
    const expiryStr = calculateTierExpiry('monthly', base);
    expect(expiryStr).toBeDefined();
    const expiry = new Date(expiryStr!);
    expect(expiry.getMonth()).toBe(6); // July (0-indexed: 6)
    expect(expiry.getFullYear()).toBe(2026);
  });

  it('calculates 1-year expiry for annual subscriptions', () => {
    const base = new Date('2026-06-01T12:00:00Z');
    const expiryStr = calculateTierExpiry('annual', base);
    expect(expiryStr).toBeDefined();
    const expiry = new Date(expiryStr!);
    expect(expiry.getFullYear()).toBe(2027);
    expect(expiry.getMonth()).toBe(5); // June
  });
});

describe('Stripe Configuration', () => {
  const origPub = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
  const origSec = process.env.STRIPE_SECRET_KEY;
  const origHook = process.env.STRIPE_WEBHOOK_SECRET;

  afterEach(() => {
    if (origPub) process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY = origPub;
    else delete process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;

    if (origSec) process.env.STRIPE_SECRET_KEY = origSec;
    else delete process.env.STRIPE_SECRET_KEY;

    if (origHook) process.env.STRIPE_WEBHOOK_SECRET = origHook;
    else delete process.env.STRIPE_WEBHOOK_SECRET;

    resetStripeClient();
  });

  it('identifies unconfigured state with missing keys', () => {
    delete process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
    delete process.env.STRIPE_SECRET_KEY;
    const config = getStripeConfig();
    expect(config.isConfigured).toBe(false);
  });

  it('identifies placeholder keys as unconfigured', () => {
    process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY = 'pk_test_placeholder';
    process.env.STRIPE_SECRET_KEY = 'sk_test_placeholder';
    const config = getStripeConfig();
    expect(config.isConfigured).toBe(false);
  });

  it('identifies valid keys as configured', () => {
    process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY = 'pk_test_valid123';
    process.env.STRIPE_SECRET_KEY = 'sk_test_valid456';
    process.env.STRIPE_WEBHOOK_SECRET = 'whsec_valid789';
    const config = getStripeConfig();
    expect(config.isConfigured).toBe(true);
    expect(config.publishableKey).toBe('pk_test_valid123');
    expect(config.secretKey).toBe('sk_test_valid456');
    expect(config.webhookSecret).toBe('whsec_valid789');
  });

  it('throws an error when trying to create checkout session without configuration', async () => {
    delete process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
    delete process.env.STRIPE_SECRET_KEY;

    await expect(
      createStripeCheckoutSession({
        planId: 'annual',
        region: 'IN',
        origin: 'http://localhost:3000',
      })
    ).rejects.toThrow(/Stripe credentials are not configured/i);
  });
});

