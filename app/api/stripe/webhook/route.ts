import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { calculateTierExpiry, getStripeClient, getStripeConfig } from '@/lib/stripe';
import { supabaseAdmin, hasSupabaseConfig as hasAdminConfig } from '@/lib/supabase-admin';
import { PricingPlanId } from '@/lib/pricing';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get('stripe-signature');
    const { webhookSecret } = getStripeConfig();

    let event: Stripe.Event;

    if (webhookSecret) {
      if (!signature) {
        return NextResponse.json(
          { error: 'Missing stripe-signature header' },
          { status: 400 }
        );
      }

      try {
        const stripe = getStripeClient();
        event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Invalid signature';
        console.error('[stripe-webhook] Signature verification failed:', msg);
        return NextResponse.json({ error: `Webhook signature verification failed: ${msg}` }, { status: 400 });
      }
    } else {
      console.warn('[stripe-webhook] STRIPE_WEBHOOK_SECRET is not configured; parsing JSON in dev.');
      try {
        event = JSON.parse(rawBody) as Stripe.Event;
      } catch {
        return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
      }
    }

    console.log(`[stripe-webhook] Received event: ${event.type}`);

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.userId;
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

        if (userId && hasAdminConfig) {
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
        }
        break;
      }

      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription;
        const userId = subscription.metadata?.userId;
        const status =
          subscription.status === 'active'
            ? 'active'
            : subscription.status === 'past_due'
              ? 'past_due'
              : 'cancelled';

        if (hasAdminConfig) {
          const query = supabaseAdmin
            .from('user_subscriptions')
            .update({
              status,
              updated_at: new Date().toISOString(),
            });

          if (userId) {
            await query.eq('user_id', userId);
          } else {
            await query.eq('stripe_subscription_id', subscription.id);
          }
        }
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        const userId = subscription.metadata?.userId;

        if (hasAdminConfig) {
          const query = supabaseAdmin
            .from('user_subscriptions')
            .update({
              status: 'cancelled',
              updated_at: new Date().toISOString(),
            });

          if (userId) {
            await query.eq('user_id', userId);
          } else {
            await query.eq('stripe_subscription_id', subscription.id);
          }
        }
        break;
      }

      case 'invoice.payment_succeeded': {
        const invoice = event.data.object as any;
        const subscriptionId =
          typeof invoice.subscription === 'string'
            ? invoice.subscription
            : invoice.subscription?.id;

        if (subscriptionId && hasAdminConfig) {
          await supabaseAdmin
            .from('user_subscriptions')
            .update({
              status: 'active',
              updated_at: new Date().toISOString(),
            })
            .eq('stripe_subscription_id', subscriptionId);
        }
        break;
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object as any;
        const subscriptionId =
          typeof invoice.subscription === 'string'
            ? invoice.subscription
            : invoice.subscription?.id;

        if (subscriptionId && hasAdminConfig) {
          await supabaseAdmin
            .from('user_subscriptions')
            .update({
              status: 'past_due',
              updated_at: new Date().toISOString(),
            })
            .eq('stripe_subscription_id', subscriptionId);
        }
        break;
      }

      default:
        // Ignore unhandled event types
        break;
    }

    return NextResponse.json({ status: 'ok', received: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Webhook error';
    console.error('[stripe-webhook] Error:', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

