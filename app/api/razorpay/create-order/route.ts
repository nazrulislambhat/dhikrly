import { NextRequest, NextResponse } from 'next/server';
import {
  createRazorpayOrder,
  getPlanSubunits,
  getRazorpayConfig,
} from '@/lib/razorpay';
import { PricingPlanId, PricingRegion, REGIONAL_PRICING } from '@/lib/pricing';
import { supabase } from '@/lib/supabase';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { planId, region = 'IN' } = body as {
      planId?: PricingPlanId;
      region?: PricingRegion;
    };

    if (!planId || !['annual', 'monthly', 'lifetime'].includes(planId)) {
      return NextResponse.json(
        { error: 'Invalid or missing planId. Must be annual, monthly, or lifetime.' },
        { status: 400 }
      );
    }

    const safeRegion: PricingRegion = region === 'GLOBAL' ? 'GLOBAL' : 'IN';
    const { amount, currency } = getPlanSubunits(safeRegion, planId);

    // Optional user identification from auth header
    let userId: string | undefined;
    const authHeader = req.headers.get('authorization');
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.replace(/^Bearer\s+/i, '').trim();
      if (token) {
        const { data } = await supabase.auth.getUser(token);
        if (data?.user) {
          userId = data.user.id;
        }
      }
    }

    const receipt = `rcpt_${planId}_${Date.now().toString(36)}`;
    const notes: Record<string, string> = {
      planId,
      region: safeRegion,
      source: 'dhikrly_web',
      ...(userId ? { userId } : {}),
    };

    const { keyId, isConfigured } = getRazorpayConfig();

    if (!isConfigured) {
      return NextResponse.json(
        {
          error:
            'Razorpay payment gateway is not yet configured. Please set NEXT_PUBLIC_RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in your environment variables.',
        },
        { status: 503 }
      );
    }

    const order = await createRazorpayOrder({
      amount,
      currency,
      receipt,
      notes,
    });

    return NextResponse.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId,
      planId,
      region: safeRegion,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to create payment order';
    console.error('[create-order] Error:', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

