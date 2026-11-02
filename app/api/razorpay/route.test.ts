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

    it('creates an INR annual order successfully', async () => {
      const req = new NextRequest('http://localhost:3000/api/razorpay/create-order', {
        method: 'POST',
        body: JSON.stringify({ planId: 'annual', region: 'IN' }),
      });
      const res = await createOrderHandler(req);
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.orderId).toBeDefined();
      expect(json.amount).toBe(119900);
      expect(json.currency).toBe('INR');
      expect(json.planId).toBe('annual');
    });

    it('creates a GLOBAL USD monthly order successfully', async () => {
      const req = new NextRequest('http://localhost:3000/api/razorpay/create-order', {
        method: 'POST',
        body: JSON.stringify({ planId: 'monthly', region: 'GLOBAL' }),
      });
      const res = await createOrderHandler(req);
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.orderId).toBeDefined();
      expect(json.amount).toBe(299);
      expect(json.currency).toBe('USD');
      expect(json.region).toBe('GLOBAL');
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

    it('verifies development mock orders cleanly', async () => {
      const req = new NextRequest('http://localhost:3000/api/razorpay/verify-payment', {
        method: 'POST',
        body: JSON.stringify({
          orderId: `order_mock_${Date.now()}`,
          paymentId: `pay_mock_${Date.now()}`,
          signature: 'mock_signature',
          planId: 'lifetime',
          region: 'IN',
        }),
      });
      const res = await verifyPaymentHandler(req);
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.tier).toBe('lifetime');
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

