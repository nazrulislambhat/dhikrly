import crypto from 'crypto';
import { describe, expect, it } from 'vitest';
import {
  calculateTierExpiry,
  createRazorpayOrder,
  getPlanSubunits,
  getRazorpayConfig,
  RAZORPAY_PLAN_SUBUNITS,
  verifyRazorpaySignature,
  verifyWebhookSignature,
} from './razorpay';

describe('Razorpay Subunits & Currency', () => {
  it('correctly maps INR plans to paise', () => {
    expect(RAZORPAY_PLAN_SUBUNITS.IN.annual).toBe(119900);
    expect(RAZORPAY_PLAN_SUBUNITS.IN.monthly).toBe(14900);
    expect(RAZORPAY_PLAN_SUBUNITS.IN.lifetime).toBe(249900);

    const annual = getPlanSubunits('IN', 'annual');
    expect(annual.amount).toBe(119900);
    expect(annual.currency).toBe('INR');

    const monthly = getPlanSubunits('IN', 'monthly');
    expect(monthly.amount).toBe(14900);
    expect(monthly.currency).toBe('INR');

    const lifetime = getPlanSubunits('IN', 'lifetime');
    expect(lifetime.amount).toBe(249900);
    expect(lifetime.currency).toBe('INR');
  });

  it('correctly maps GLOBAL plans to USD cents', () => {
    expect(RAZORPAY_PLAN_SUBUNITS.GLOBAL.annual).toBe(2499);
    expect(RAZORPAY_PLAN_SUBUNITS.GLOBAL.monthly).toBe(299);
    expect(RAZORPAY_PLAN_SUBUNITS.GLOBAL.lifetime).toBe(4999);

    const annual = getPlanSubunits('GLOBAL', 'annual');
    expect(annual.amount).toBe(2499);
    expect(annual.currency).toBe('USD');

    const monthly = getPlanSubunits('GLOBAL', 'monthly');
    expect(monthly.amount).toBe(299);
    expect(monthly.currency).toBe('USD');

    const lifetime = getPlanSubunits('GLOBAL', 'lifetime');
    expect(lifetime.amount).toBe(4999);
    expect(lifetime.currency).toBe('USD');
  });
});

describe('Tier Expiry Calculation', () => {
  it('calculates monthly expiry exactly 1 month ahead', () => {
    const start = new Date('2026-03-01T12:00:00Z');
    const expiry = calculateTierExpiry('monthly', start);
    expect(expiry).toBeDefined();
    const expDate = new Date(expiry!);
    expect(expDate.getUTCMonth()).toBe(3); // April
    expect(expDate.getUTCFullYear()).toBe(2026);
  });

  it('calculates annual expiry exactly 1 year ahead', () => {
    const start = new Date('2026-03-01T12:00:00Z');
    const expiry = calculateTierExpiry('annual', start);
    expect(expiry).toBeDefined();
    const expDate = new Date(expiry!);
    expect(expDate.getUTCFullYear()).toBe(2027);
  });

  it('returns undefined for lifetime passes', () => {
    const expiry = calculateTierExpiry('lifetime');
    expect(expiry).toBeUndefined();
  });
});

describe('Payment Signature Verification', () => {
  const secret = 'super_secret_key_12345';
  const orderId = 'order_DA29104810';
  const paymentId = 'pay_982401824';

  it('verifies valid HMAC-SHA256 signature', () => {
    const validSignature = crypto
      .createHmac('sha256', secret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    const result = verifyRazorpaySignature({
      orderId,
      paymentId,
      signature: validSignature,
      secret,
    });
    expect(result).toBe(true);
  });

  it('rejects tampered signature', () => {
    const validSignature = crypto
      .createHmac('sha256', secret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    const tampered = validSignature.slice(0, -2) + '00';
    const result = verifyRazorpaySignature({
      orderId,
      paymentId,
      signature: tampered,
      secret,
    });
    expect(result).toBe(false);
  });

  it('rejects wrong orderId or paymentId', () => {
    const signature = crypto
      .createHmac('sha256', secret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    const wrongOrder = verifyRazorpaySignature({
      orderId: 'order_DIFFERENT',
      paymentId,
      signature,
      secret,
    });
    expect(wrongOrder).toBe(false);

    const wrongPayment = verifyRazorpaySignature({
      orderId,
      paymentId: 'pay_DIFFERENT',
      signature,
      secret,
    });
    expect(wrongPayment).toBe(false);
  });

  it('safely returns false for empty or missing values', () => {
    expect(
      verifyRazorpaySignature({
        orderId: '',
        paymentId,
        signature: 'sig',
        secret,
      })
    ).toBe(false);
    expect(
      verifyRazorpaySignature({
        orderId,
        paymentId: '',
        signature: 'sig',
        secret,
      })
    ).toBe(false);
    expect(
      verifyRazorpaySignature({
        orderId,
        paymentId,
        signature: '',
        secret,
      })
    ).toBe(false);
    expect(
      verifyRazorpaySignature({
        orderId,
        paymentId,
        signature: 'sig',
        secret: '',
      })
    ).toBe(false);
  });
});

describe('Webhook Signature Verification', () => {
  const secret = 'webhook_whsec_secret_999';
  const rawBody = JSON.stringify({
    event: 'payment.captured',
    payload: { payment: { entity: { id: 'pay_test_123', amount: 119900 } } },
  });

  it('verifies valid webhook payload signature', () => {
    const validSignature = crypto
      .createHmac('sha256', secret)
      .update(rawBody)
      .digest('hex');

    const isValid = verifyWebhookSignature({
      body: rawBody,
      signature: validSignature,
      secret,
    });
    expect(isValid).toBe(true);
  });

  it('rejects modified webhook payload', () => {
    const validSignature = crypto
      .createHmac('sha256', secret)
      .update(rawBody)
      .digest('hex');

    const modifiedBody = rawBody + ' ';
    const isValid = verifyWebhookSignature({
      body: modifiedBody,
      signature: validSignature,
      secret,
    });
    expect(isValid).toBe(false);
  });

  it('safely returns false on missing arguments', () => {
    expect(verifyWebhookSignature({ body: '', signature: 'sig', secret })).toBe(false);
    expect(verifyWebhookSignature({ body: rawBody, signature: '', secret })).toBe(false);
    expect(verifyWebhookSignature({ body: rawBody, signature: 'sig', secret: '' })).toBe(false);
  });
});

describe('Configuration & Development Mock Order', () => {
  it('detects unconfigured environment cleanly', () => {
    const config = getRazorpayConfig();
    expect(typeof config.isConfigured).toBe('boolean');
  });

  it('generates development mock order when unconfigured', async () => {
    const order = await createRazorpayOrder({
      amount: 119900,
      currency: 'INR',
      receipt: 'rcpt_test_001',
      notes: { planId: 'annual' },
    });

    expect(order).toBeDefined();
    expect(order.amount).toBe(119900);
    expect(order.currency).toBe('INR');
    if (order.isMock) {
      expect(order.id.startsWith('order_mock_')).toBe(true);
      expect(order.status).toBe('created');
    }
  });
});

