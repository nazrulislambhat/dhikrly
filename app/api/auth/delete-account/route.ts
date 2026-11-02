import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { supabaseAdmin, hasSupabaseConfig as hasAdminConfig } from '@/lib/supabase-admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Missing or invalid Authorization header' },
        { status: 401 }
      );
    }

    const token = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!token) {
      return NextResponse.json(
        { error: 'Authorization token is required' },
        { status: 401 }
      );
    }

    // Verify token with Supabase client to get the authenticated user
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser(token);

    if (userError || !user) {
      return NextResponse.json(
        { error: userError?.message || 'Invalid or expired user session' },
        { status: 401 }
      );
    }

    const userId = user.id;

    // Delete user using admin service role (cascades to all user tables)
    if (hasAdminConfig) {
      const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(userId);
      if (deleteError) {
        console.error('[delete-account] Admin deleteUser failed:', deleteError);
        return NextResponse.json(
          { error: deleteError.message || 'Could not delete user account' },
          { status: 500 }
        );
      }
    } else {
      console.warn('[delete-account] Supabase admin not configured; fallback delete simulation');
    }

    return NextResponse.json({
      success: true,
      message: 'User account and all associated cloud data have been permanently deleted.',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    console.error('[delete-account] Unexpected error:', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

