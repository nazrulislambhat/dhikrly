import { NextRequest, NextResponse } from 'next/server';
import {
  calculateTierExpiry,
  getStripeClient,
  getStripeConfig,
} from '@/lib/stripe';
import { PricingPlanId } from '@/lib/pricing';
import { supabase } from '@/lib/supabase';
import { supabaseAdmin, hasSupabaseConfig as hasAdminConfig } from '@/lib/supabase-admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get('session_id');

    if (!sessionId) {
      return NextResponse.json(
        { error: 'Missing session_id parameter' },
        { status: 400 }
      );
    }

    const { isConfigured } = getStripeConfig();
    if (!isConfigured) {
      return NextResponse.json(
        { error: 'Stripe is not configured on the server.' },
        { status: 503 }
      );
    }

    const stripe = getStripeClient();
    const session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ['subscription', 'customer'],
    });

    const isPaid = session.payment_status === 'paid';
    const planId = (session.metadata?.planId as PricingPlanId) || 'annual';
    const expiresAt = calculateTierExpiry(planId);

    const customerId =
      typeof session.customer === 'string'
        ? session.customer
        : session.customer?.id;

    const subscriptionId =
      typeof session.subscription === 'string'
        ? session.subscription
        : session.subscription?.id;

    // Optional user sync if token or metadata exists
    let userId = session.metadata?.userId;
    if (!userId) {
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
    }

    if (isPaid && userId && hasAdminConfig) {
      try {
        await supabaseAdmin.from('user_subscriptions').upsert(
          {
            user_id: userId,
            tier: planId,
            status: 'active',
            provider: 'stripe',
            stripe_customer_id: customerId || null,
            stripe_subscription_id: subscriptionId || null,
            stripe_checkout_session_id: session.id,
            amount: session.amount_total || 0,
            currency: (session.currency || 'inr').toUpperCase(),
            current_period_start: new Date().toISOString(),
            current_period_end: expiresAt || null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' }
        );
      } catch (dbErr) {
        console.error('[session-status] Supabase subscription sync error:', dbErr);
      }
    }

    return NextResponse.json({
      status: session.status,
      paymentStatus: session.payment_status,
      isPaid,
      tier: planId,
      planId,
      expiresAt,
      customerId,
      subscriptionId,
      customerEmail: session.customer_details?.email || undefined,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to retrieve session status';
    console.error('[session-status] Error:', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

