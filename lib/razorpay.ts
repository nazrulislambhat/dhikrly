import crypto from 'crypto';
import { PricingPlanId, PricingRegion, REGIONAL_PRICING } from './pricing';
import type { ProTier } from './proStorage';

/**
 * Plan amounts in smallest currency subunits:
 * - INR: paise (1 INR = 100 paise)
 *   annual: ₹1,199 -> 119900
 *   monthly: ₹149 -> 14900
 *   lifetime: ₹2,499 -> 249900
 *
 * - USD: cents (1 USD = 100 cents)
 *   annual: $24.99 -> 2499
 *   monthly: $2.99 -> 299
 *   lifetime: $49.99 -> 4999
 */
export const RAZORPAY_PLAN_SUBUNITS: Record<PricingRegion, Record<PricingPlanId, number>> = {
  IN: {
    annual: 119900,
    monthly: 14900,
    lifetime: 249900,
  },
  GLOBAL: {
    annual: 2499,
    monthly: 299,
    lifetime: 4999,
  },
};

export interface RazorpayConfig {
  keyId: string;
  keySecret: string;
  webhookSecret?: string;
  isConfigured: boolean;
}

/**
 * Reads Razorpay configuration from environment variables.
 */
export function getRazorpayConfig(): RazorpayConfig {
  const keyId =
    process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ||
    process.env.RAZORPAY_KEY_ID ||
    '';
  const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || '';

  const isConfigured = Boolean(
    keyId &&
      keySecret &&
      !keyId.includes('placeholder') &&
      !keyId.includes('your-key-id') &&
      !keySecret.includes('placeholder') &&
      !keySecret.includes('your-key-secret')
  );

  return {
    keyId,
    keySecret,
    webhookSecret: webhookSecret || undefined,
    isConfigured,
  };
}

/**
 * Verifies Razorpay payment signature from client checkout:
 * HMAC SHA256 of `${order_id}|${payment_id}` using `key_secret`.
 */
export function verifyRazorpaySignature({
  orderId,
  paymentId,
  signature,
  secret,
}: {
  orderId: string;
  paymentId: string;
  signature: string;
  secret: string;
}): boolean {
  if (!orderId || !paymentId || !signature || !secret) {
    return false;
  }

  try {
    const payload = `${orderId}|${paymentId}`;
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(payload)
      .digest('hex');

    const expectedBuf = Buffer.from(expectedSignature, 'utf-8');
    const signatureBuf = Buffer.from(signature, 'utf-8');

    if (expectedBuf.length !== signatureBuf.length) {
      return false;
    }

    return crypto.timingSafeEqual(expectedBuf, signatureBuf);
  } catch (err) {
    console.error('[verifyRazorpaySignature] Verification error:', err);
    return false;
  }
}

/**
 * Verifies Razorpay webhook signature from X-Razorpay-Signature header:
 * HMAC SHA256 of raw request body using `webhook_secret`.
 */
export function verifyWebhookSignature({
  body,
  signature,
  secret,
}: {
  body: string;
  signature: string;
  secret: string;
}): boolean {
  if (!body || !signature || !secret) {
    return false;
  }

  try {
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(body)
      .digest('hex');

    const expectedBuf = Buffer.from(expectedSignature, 'utf-8');
    const signatureBuf = Buffer.from(signature, 'utf-8');

    if (expectedBuf.length !== signatureBuf.length) {
      return false;
    }

    return crypto.timingSafeEqual(expectedBuf, signatureBuf);
  } catch (err) {
    console.error('[verifyWebhookSignature] Webhook verification error:', err);
    return false;
  }
}

/**
 * Calculates subscription expiry date based on plan tier.
 * Returns ISO string date or undefined for lifetime passes.
 */
export function calculateTierExpiry(
  planId: PricingPlanId,
  startDate = new Date()
): string | undefined {
  if (planId === 'lifetime') return undefined;

  const expiry = new Date(startDate);
  if (planId === 'monthly') {
    expiry.setMonth(expiry.getMonth() + 1);
  } else if (planId === 'annual') {
    expiry.setFullYear(expiry.getFullYear() + 1);
  }
  return expiry.toISOString();
}

/**
 * Returns currency subunit amount and currency code for a given plan and region.
 */
export function getPlanSubunits(
  region: PricingRegion,
  planId: PricingPlanId
): { amount: number; currency: 'INR' | 'USD' } {
  const plan = REGIONAL_PRICING[region]?.[planId] || REGIONAL_PRICING.GLOBAL[planId];
  const subunits =
    RAZORPAY_PLAN_SUBUNITS[region]?.[planId] ??
    RAZORPAY_PLAN_SUBUNITS.GLOBAL[planId];

  return {
    amount: subunits,
    currency: plan.currency,
  };
}

export interface RazorpayOrderResponse {
  id: string;
  amount: number;
  currency: string;
  receipt?: string;
  status: string;
  notes?: Record<string, string>;
  isMock?: boolean;
}

/**
 * Creates an order via Razorpay REST API or returns development mock if unconfigured.
 */
export async function createRazorpayOrder({
  amount,
  currency,
  receipt,
  notes = {},
}: {
  amount: number;
  currency: string;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<RazorpayOrderResponse> {
  const { keyId, keySecret, isConfigured } = getRazorpayConfig();

  if (!isConfigured) {
    // Development / Test Mock order
    return {
      id: `order_mock_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
      amount,
      currency,
      receipt,
      status: 'created',
      notes,
      isMock: true,
    };
  }

  const authHeader = `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`;

  const res = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: authHeader,
    },
    body: JSON.stringify({
      amount,
      currency,
      receipt,
      notes,
    }),
  });

  if (!res.ok) {
    const errorText = await res.text();
    let parsed: any;
    try {
      parsed = JSON.parse(errorText);
    } catch {}
    const msg = parsed?.error?.description || `Razorpay order creation failed with status ${res.status}`;
    throw new Error(msg);
  }

  const data = await res.json();
  return {
    id: data.id,
    amount: data.amount,
    currency: data.currency,
    receipt: data.receipt,
    status: data.status,
    notes: data.notes,
    isMock: false,
  };
}

