import { NextRequest, NextResponse } from 'next/server';
import { getRazorpayConfig, verifyWebhookSignature } from '@/lib/razorpay';
import { supabaseAdmin, hasSupabaseConfig as hasAdminConfig } from '@/lib/supabase-admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get('x-razorpay-signature');

    const { webhookSecret, isConfigured } = getRazorpayConfig();

    if (!webhookSecret) {
      console.warn('[razorpay-webhook] RAZORPAY_WEBHOOK_SECRET is not configured; skipping signature verification in dev.');
    } else {
      if (!signature) {
        return NextResponse.json(
          { error: 'Missing x-razorpay-signature header' },
          { status: 400 }
        );
      }

      const isValid = verifyWebhookSignature({
        body: rawBody,
        signature,
        secret: webhookSecret,
      });

      if (!isValid) {
        console.error('[razorpay-webhook] Invalid webhook signature');
        return NextResponse.json(
          { error: 'Invalid webhook signature' },
          { status: 400 }
        );
      }
    }

    let payload: any = {};
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
    }

    const event = payload?.event;
    console.log(`[razorpay-webhook] Received event: ${event}`);

    // Handle payment and subscription events
    if (event === 'payment.captured' || event === 'order.paid') {
      const payment = payload?.payload?.payment?.entity;
      const order = payload?.payload?.order?.entity;
      const notes = payment?.notes || order?.notes || {};
      const userId = notes.userId;
      const planId = notes.planId;

      if (userId && planId && hasAdminConfig) {
        await supabaseAdmin.from('user_subscriptions').upsert(
          {
            user_id: userId,
            tier: planId,
            status: 'active',
            provider: 'razorpay',
            razorpay_order_id: order?.id || payment?.order_id,
            razorpay_payment_id: payment?.id,
            amount: payment?.amount || order?.amount,
            currency: payment?.currency || order?.currency || 'INR',
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' }
        );
      }
    } else if (
      event === 'subscription.cancelled' ||
      event === 'subscription.paused'
    ) {
      const subscription = payload?.payload?.subscription?.entity;
      const notes = subscription?.notes || {};
      const userId = notes.userId;

      if (userId && hasAdminConfig) {
        await supabaseAdmin
          .from('user_subscriptions')
          .update({
            status: 'cancelled',
            updated_at: new Date().toISOString(),
          })
          .eq('user_id', userId);
      }
    }

    return NextResponse.json({ status: 'ok', received: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Webhook error';
    console.error('[razorpay-webhook] Error:', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

