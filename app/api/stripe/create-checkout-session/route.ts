import { NextRequest, NextResponse } from 'next/server';
import {
  createStripeCheckoutSession,
  getStripeConfig,
} from '@/lib/stripe';
import { PricingPlanId, PricingRegion } from '@/lib/pricing';
import { supabase } from '@/lib/supabase';
import { supabaseAdmin, hasSupabaseConfig as hasAdminConfig } from '@/lib/supabase-admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { planId, region = 'IN', successUrl, cancelUrl } = body as {
      planId?: PricingPlanId;
      region?: PricingRegion;
      successUrl?: string;
      cancelUrl?: string;
    };

    if (!planId || !['annual', 'monthly', 'lifetime'].includes(planId)) {
      return NextResponse.json(
        { error: 'Invalid or missing planId. Must be annual, monthly, or lifetime.' },
        { status: 400 }
      );
    }

    const { isConfigured } = getStripeConfig();
    if (!isConfigured) {
      return NextResponse.json(
        {
          error:
            'Stripe payment gateway is not yet configured. Please set NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY and STRIPE_SECRET_KEY in your environment variables.',
        },
        { status: 503 }
      );
    }

    const safeRegion: PricingRegion = region === 'GLOBAL' ? 'GLOBAL' : 'IN';

    // Optional user identification from auth header
    let userId: string | undefined;
    let userEmail: string | undefined;
    let customerId: string | undefined;

    const authHeader = req.headers.get('authorization');
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.replace(/^Bearer\s+/i, '').trim();
      if (token) {
        const { data } = await supabase.auth.getUser(token);
        if (data?.user) {
          userId = data.user.id;
          userEmail = data.user.email;

          // Check if customer ID already exists in user_subscriptions
          if (hasAdminConfig) {
            try {
              const { data: sub } = await supabaseAdmin
                .from('user_subscriptions')
                .select('stripe_customer_id')
                .eq('user_id', userId)
                .maybeSingle();

              if (sub?.stripe_customer_id) {
                customerId = sub.stripe_customer_id;
              }
            } catch (err) {
              console.warn('[create-checkout-session] Could not lookup existing customer:', err);
            }
          }
        }
      }
    }

    const origin =
      req.headers.get('origin') ||
      req.nextUrl.origin ||
      'http://localhost:3000';

    const session = await createStripeCheckoutSession({
      planId,
      region: safeRegion,
      origin,
      userId,
      userEmail,
      customerId,
      successUrl,
      cancelUrl,
    });

    return NextResponse.json({
      sessionId: session.id,
      url: session.url,
      planId,
      region: safeRegion,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to create Stripe checkout session';
    console.error('[create-checkout-session] Error:', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

