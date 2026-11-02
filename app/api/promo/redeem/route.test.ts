import { describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { POST as redeemHandler } from './route';

describe('/api/promo/redeem endpoint', () => {
  it('rejects empty or whitespace-only code with 400', async () => {
    const req = new NextRequest('http://localhost:3000/api/promo/redeem', {
      method: 'POST',
      body: JSON.stringify({ code: '   ' }),
    });

    const res = await redeemHandler(req);
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toMatch(/code is required/i);
  });

  it('rejects completely invalid promo code with 400', async () => {
    const req = new NextRequest('http://localhost:3000/api/promo/redeem', {
      method: 'POST',
      body: JSON.stringify({ code: 'TOTALLY_FAKE_CODE_999' }),
    });

    const res = await redeemHandler(req);
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toMatch(/Invalid promo code/i);
  });

  it('successfully redeems a valid 1-year promo code', async () => {
    const req = new NextRequest('http://localhost:3000/api/promo/redeem', {
      method: 'POST',
      body: JSON.stringify({ code: 'DHIKR-1YR-8A2F' }),
    });

    const res = await redeemHandler(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.tier).toBe('annual');
    expect(json.expiresAt).toBeDefined();

    const expiry = new Date(json.expiresAt);
    const now = new Date();
    expect(expiry.getFullYear()).toBe(now.getFullYear() + 1);
  });
});

