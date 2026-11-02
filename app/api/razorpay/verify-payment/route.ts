import { NextRequest, NextResponse } from 'next/server';
import {
  calculateTierExpiry,
  getPlanSubunits,
  getRazorpayConfig,
  verifyRazorpaySignature,
} from '@/lib/razorpay';
import { PricingPlanId, PricingRegion } from '@/lib/pricing';
import { supabase } from '@/lib/supabase';
import { supabaseAdmin, hasSupabaseConfig as hasAdminConfig } from '@/lib/supabase-admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const {
      orderId,
      paymentId,
      signature,
      planId,
      region = 'IN',
    } = body as {
      orderId?: string;
      paymentId?: string;
      signature?: string;
      planId?: PricingPlanId;
      region?: PricingRegion;
    };

    if (!orderId || !paymentId) {
      return NextResponse.json(
        { error: 'Missing orderId or paymentId' },
        { status: 400 }
      );
    }

    if (!planId || !['annual', 'monthly', 'lifetime'].includes(planId)) {
      return NextResponse.json(
        { error: 'Invalid or missing planId' },
        { status: 400 }
      );
    }

    const { keySecret, isConfigured } = getRazorpayConfig();
    const isMockOrder = orderId.startsWith('order_mock_');

    let isValid = false;

    if (!isConfigured || isMockOrder) {
      // Allow development mock orders to verify cleanly
      isValid = true;
    } else {
      if (!signature) {
        return NextResponse.json(
          { error: 'Payment signature is required for live transactions' },
          { status: 400 }
        );
      }
      isValid = verifyRazorpaySignature({
        orderId,
        paymentId,
        signature,
        secret: keySecret,
      });
    }

    if (!isValid) {
      return NextResponse.json(
        { error: 'Invalid payment signature. Verification failed.' },
        { status: 400 }
      );
    }

    const expiresAt = calculateTierExpiry(planId);
    const safeRegion: PricingRegion = region === 'GLOBAL' ? 'GLOBAL' : 'IN';
    const { amount, currency } = getPlanSubunits(safeRegion, planId);

    // Optional Supabase subscription sync if user is signed in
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

    if (userId && hasAdminConfig) {
      try {
        const { error: dbError } = await supabaseAdmin
          .from('user_subscriptions')
          .upsert(
            {
              user_id: userId,
              tier: planId,
              status: 'active',
              provider: 'razorpay',
              razorpay_order_id: orderId,
              razorpay_payment_id: paymentId,
              amount,
              currency,
              current_period_start: new Date().toISOString(),
              current_period_end: expiresAt || null,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'user_id' }
          );

        if (dbError) {
          console.error('[verify-payment] Supabase subscription upsert error:', dbError);
        }
      } catch (dbErr) {
        console.error('[verify-payment] Failed to save subscription to Supabase:', dbErr);
      }
    }

    return NextResponse.json({
      success: true,
      tier: planId,
      expiresAt,
      orderId,
      paymentId,
      isMock: Boolean(isMockOrder || !isConfigured),
      message: 'Payment verified and Dhikrly Pro activated successfully.',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Payment verification error';
    console.error('[verify-payment] Error:', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

