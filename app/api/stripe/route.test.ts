import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { POST as createCheckoutSession } from './create-checkout-session/route';
import { GET as getSessionStatus } from './session-status/route';
import { POST as createPortalSession } from './create-portal-session/route';
import { POST as handleWebhook } from './webhook/route';
import { resetStripeClient } from '@/lib/stripe';

describe('/api/stripe API routes', () => {
  const origPub = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
  const origSec = process.env.STRIPE_SECRET_KEY;
  const origHook = process.env.STRIPE_WEBHOOK_SECRET;

  beforeEach(() => {
    process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY = 'pk_test_mock123';
    process.env.STRIPE_SECRET_KEY = 'sk_test_mock456';
    delete process.env.STRIPE_WEBHOOK_SECRET;
    resetStripeClient();
  });

  afterEach(() => {
    if (origPub) process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY = origPub;
    else delete process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;

    if (origSec) process.env.STRIPE_SECRET_KEY = origSec;
    else delete process.env.STRIPE_SECRET_KEY;

    if (origHook) process.env.STRIPE_WEBHOOK_SECRET = origHook;
    else delete process.env.STRIPE_WEBHOOK_SECRET;

    resetStripeClient();
    vi.restoreAllMocks();
  });

  describe('create-checkout-session', () => {
    it('returns 400 on invalid planId', async () => {
      const req = new NextRequest('http://localhost:3000/api/stripe/create-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId: 'invalid-tier' }),
      });

      const res = await createCheckoutSession(req);
      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error).toMatch(/Invalid or missing planId/i);
    });

    it('returns 503 when Stripe credentials are not configured', async () => {
      delete process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
      delete process.env.STRIPE_SECRET_KEY;

      const req = new NextRequest('http://localhost:3000/api/stripe/create-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId: 'annual' }),
      });

      const res = await createCheckoutSession(req);
      expect(res.status).toBe(503);
      const data = await res.json();
      expect(data.error).toMatch(/Stripe payment gateway is not yet configured/i);
    });
  });

  describe('session-status', () => {
    it('returns 400 when session_id is missing', async () => {
      const req = new NextRequest('http://localhost:3000/api/stripe/session-status');
      const res = await getSessionStatus(req);
      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error).toMatch(/Missing session_id/i);
    });

    it('returns 503 when Stripe is not configured', async () => {
      delete process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
      delete process.env.STRIPE_SECRET_KEY;

      const req = new NextRequest('http://localhost:3000/api/stripe/session-status?session_id=cs_test_123');
      const res = await getSessionStatus(req);
      expect(res.status).toBe(503);
      const data = await res.json();
      expect(data.error).toMatch(/Stripe is not configured/i);
    });
  });

  describe('create-portal-session', () => {
    it('returns 400 when no customerId is found', async () => {
      const req = new NextRequest('http://localhost:3000/api/stripe/create-portal-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });

      const res = await createPortalSession(req);
      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error).toMatch(/No active Stripe customer found/i);
    });
  });

  describe('webhook', () => {
    it('handles valid webhook ping gracefully in dev mode', async () => {
      const payload = {
        id: 'evt_test_123',
        type: 'checkout.session.completed',
        data: {
          object: {
            id: 'cs_test_123',
            payment_status: 'paid',
            metadata: {
              planId: 'annual',
              userId: 'user_123',
            },
          },
        },
      };

      const req = new NextRequest('http://localhost:3000/api/stripe/webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const res = await handleWebhook(req);
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.status).toBe('ok');
    });

    it('rejects invalid non-JSON payload with 400', async () => {
      const req = new NextRequest('http://localhost:3000/api/stripe/webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: 'invalid-non-json-body',
      });

      const res = await handleWebhook(req);
      expect(res.status).toBe(400);
    });
  });
});

