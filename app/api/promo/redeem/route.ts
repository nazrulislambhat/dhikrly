import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { supabaseAdmin, hasSupabaseConfig as hasAdminConfig } from '@/lib/supabase-admin';
import { VALID_PROMO_CODES } from '@/lib/proStorage';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { code } = body as { code?: string };

    if (!code || typeof code !== 'string' || !code.trim()) {
      return NextResponse.json(
        { error: 'Promo code is required.' },
        { status: 400 }
      );
    }

    const cleanCode = code.trim().toUpperCase();

    // Check optional user authentication token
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

    const oneYearFromNow = new Date();
    oneYearFromNow.setFullYear(oneYearFromNow.getFullYear() + 1);
    const expiresAt = oneYearFromNow.toISOString();

    if (hasAdminConfig) {
      // 1. Fetch promo code from Supabase
      const { data: promo, error: fetchErr } = await supabaseAdmin
        .from('promo_codes')
        .select('*')
        .eq('code', cleanCode)
        .maybeSingle();

      if (fetchErr) {
        console.error('[promo/redeem] Fetch error:', fetchErr);
        return NextResponse.json(
          { error: 'Unable to verify promo code. Please try again.' },
          { status: 500 }
        );
      }

      // Check if code exists in the database
      if (!promo) {
        // Check if it's one of the static fallback codes, otherwise reject
        if (!VALID_PROMO_CODES[cleanCode]) {
          return NextResponse.json(
            { error: 'Invalid promo code. Please enter a valid 1-year voucher code.' },
            { status: 400 }
          );
        }
      } else {
        // Enforce strict single-use check
        if (promo.is_redeemed) {
          return NextResponse.json(
            { error: 'This promo voucher has already been redeemed and cannot be used again.' },
            { status: 400 }
          );
        }

        // Atomically claim the promo code
        const { data: updated, error: updateErr } = await supabaseAdmin
          .from('promo_codes')
          .update({
            is_redeemed: true,
            redeemed_at: new Date().toISOString(),
            redeemed_by: userId || null,
          })
          .eq('code', cleanCode)
          .eq('is_redeemed', false)
          .select()
          .single();

        if (updateErr || !updated) {
          return NextResponse.json(
            { error: 'This promo voucher was just redeemed by another user.' },
            { status: 409 }
          );
        }
      }

      // If user is authenticated, sync active subscription to user_subscriptions table
      if (userId) {
        try {
          await supabaseAdmin.from('user_subscriptions').upsert(
            {
              user_id: userId,
              tier: 'annual',
              status: 'active',
              provider: 'voucher',
              stripe_checkout_session_id: `voucher_${cleanCode}`,
              amount: 0,
              currency: 'INR',
              current_period_start: new Date().toISOString(),
              current_period_end: expiresAt,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'user_id' }
          );
        } catch (dbErr) {
          console.error('[promo/redeem] Error syncing subscription:', dbErr);
        }
      }

      return NextResponse.json({
        success: true,
        tier: 'annual',
        expiresAt,
        message: 'Alhamdulillah! 1-Year Dhikrly Pro Membership unlocked successfully.',
      });
    }

    // Local / development fallback when Supabase is unconfigured
    if (!VALID_PROMO_CODES[cleanCode]) {
      return NextResponse.json(
        { error: 'Invalid promo code. Please enter a valid 1-year voucher code.' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      tier: 'annual',
      expiresAt,
      message: 'Alhamdulillah! 1-Year Dhikrly Pro Membership unlocked successfully.',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Error redeeming promo code';
    console.error('[promo/redeem] Unexpected error:', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

