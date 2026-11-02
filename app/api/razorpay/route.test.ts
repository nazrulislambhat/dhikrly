import crypto from 'crypto';
import { describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { POST as createOrderHandler } from './create-order/route';
import { POST as verifyPaymentHandler } from './verify-payment/route';
import { POST as webhookHandler } from './webhook/route';

describe('/api/razorpay API routes', () => {
  describe('create-order', () => {
    it('rejects missing or invalid planId with 400', async () => {
      const req = new NextRequest('http://localhost:3000/api/razorpay/create-order', {
        method: 'POST',
        body: JSON.stringify({ planId: 'invalid_plan' }),
      });
      const res = await createOrderHandler(req);
      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.error).toMatch(/Invalid or missing planId/i);
    });

    it('returns 503 when Razorpay credentials are not yet configured', async () => {
      const origKey = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
      const origSecret = process.env.RAZORPAY_KEY_SECRET;
      delete process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
      delete process.env.RAZORPAY_KEY_SECRET;

      const req = new NextRequest('http://localhost:3000/api/razorpay/create-order', {
        method: 'POST',
        body: JSON.stringify({ planId: 'annual', region: 'IN' }),
      });
      const res = await createOrderHandler(req);
      expect(res.status).toBe(503);
      const json = await res.json();
      expect(json.error).toContain('not yet configured');

      if (origKey) process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID = origKey;
      if (origSecret) process.env.RAZORPAY_KEY_SECRET = origSecret;
    });
  });

  describe('verify-payment', () => {
    it('rejects missing orderId or paymentId with 400', async () => {
      const req = new NextRequest('http://localhost:3000/api/razorpay/verify-payment', {
        method: 'POST',
        body: JSON.stringify({ planId: 'annual' }),
      });
      const res = await verifyPaymentHandler(req);
      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.error).toMatch(/Missing orderId or paymentId/i);
    });

    it('rejects invalid planId with 400', async () => {
      const req = new NextRequest('http://localhost:3000/api/razorpay/verify-payment', {
        method: 'POST',
        body: JSON.stringify({
          orderId: 'order_123',
          paymentId: 'pay_123',
          planId: 'super_vip',
        }),
      });
      const res = await verifyPaymentHandler(req);
      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.error).toMatch(/Invalid or missing planId/i);
    });

    it('verifies payments with valid HMAC signature when configured', async () => {
      const secret = 'test_secret_for_payment_verification_123';
      process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID = 'rzp_live_test123';
      process.env.RAZORPAY_KEY_SECRET = secret;

      const orderId = 'order_valid_123';
      const paymentId = 'pay_valid_456';
      const signature = crypto
        .createHmac('sha256', secret)
        .update(`${orderId}|${paymentId}`)
        .digest('hex');

      const req = new NextRequest('http://localhost:3000/api/razorpay/verify-payment', {
        method: 'POST',
        body: JSON.stringify({
          orderId,
          paymentId,
          signature,
          planId: 'annual',
          region: 'IN',
        }),
      });

      const res = await verifyPaymentHandler(req);
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.tier).toBe('annual');
      expect(json.expiresAt).toBeDefined();

      delete process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
      delete process.env.RAZORPAY_KEY_SECRET;
    });

    it('rejects invalid HMAC payment signature', async () => {
      const secret = 'test_secret_for_payment_verification_123';
      process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID = 'rzp_live_test123';
      process.env.RAZORPAY_KEY_SECRET = secret;

      const req = new NextRequest('http://localhost:3000/api/razorpay/verify-payment', {
        method: 'POST',
        body: JSON.stringify({
          orderId: 'order_valid_123',
          paymentId: 'pay_valid_456',
          signature: 'invalid_tampered_signature_hex_0000',
          planId: 'annual',
          region: 'IN',
        }),
      });

      const res = await verifyPaymentHandler(req);
      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.error).toMatch(/Invalid payment signature/i);

      delete process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
      delete process.env.RAZORPAY_KEY_SECRET;
    });
  });

  describe('webhook', () => {
    it('handles valid webhook ping gracefully', async () => {
      const req = new NextRequest('http://localhost:3000/api/razorpay/webhook', {
        method: 'POST',
        body: JSON.stringify({
          event: 'payment.captured',
          payload: {
            payment: {
              entity: {
                id: 'pay_test_001',
                order_id: 'order_test_001',
                amount: 119900,
                currency: 'INR',
              },
            },
          },
        }),
      });
      const res = await webhookHandler(req);
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.status).toBe('ok');
      expect(json.received).toBe(true);
    });

    it('rejects invalid non-JSON payload with 400', async () => {
      const req = new NextRequest('http://localhost:3000/api/razorpay/webhook', {
        method: 'POST',
        body: 'invalid-not-json-payload',
      });
      const res = await webhookHandler(req);
      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.error).toMatch(/Invalid JSON payload/i);
    });
  });
});
