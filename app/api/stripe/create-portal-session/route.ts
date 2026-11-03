import { NextRequest, NextResponse } from 'next/server';
import {
  createStripeBillingPortalSession,
  getStripeConfig,
} from '@/lib/stripe';
import { supabase } from '@/lib/supabase';
import { supabaseAdmin, hasSupabaseConfig as hasAdminConfig } from '@/lib/supabase-admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const { isConfigured } = getStripeConfig();
    if (!isConfigured) {
      return NextResponse.json(
        { error: 'Stripe is not configured on the server.' },
        { status: 503 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const { returnUrl, customerId: directCustomerId } = body as {
      returnUrl?: string;
      customerId?: string;
    };

    let customerId = directCustomerId;

    // Check user auth token if customerId not provided directly
    if (!customerId) {
      const authHeader = req.headers.get('authorization');
      if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.replace(/^Bearer\s+/i, '').trim();
        if (token) {
          const { data } = await supabase.auth.getUser(token);
          if (data?.user && hasAdminConfig) {
            const { data: sub } = await supabaseAdmin
              .from('user_subscriptions')
              .select('stripe_customer_id')
              .eq('user_id', data.user.id)
              .maybeSingle();

            if (sub?.stripe_customer_id) {
              customerId = sub.stripe_customer_id;
            }
          }
        }
      }
    }

    if (!customerId) {
      return NextResponse.json(
        {
          error:
            'No active Stripe customer found. Please make sure you are signed in to the account that purchased the Pro membership.',
        },
        { status: 400 }
      );
    }

    const origin =
      req.headers.get('origin') ||
      req.nextUrl.origin ||
      'http://localhost:3000';

    const safeReturnUrl = returnUrl || `${origin}/pro`;

    const portalSession = await createStripeBillingPortalSession({
      customerId,
      returnUrl: safeReturnUrl,
    });

    return NextResponse.json({
      url: portalSession.url,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to create billing portal session';
    console.error('[create-portal-session] Error:', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

