import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { supabaseAdmin, hasSupabaseConfig as hasAdminConfig } from '@/lib/supabase-admin';
import { clearMasjidDiscoveryCache } from '@/lib/masjids/cache';
import {
  REVIEW_RADIUS_METERS,
  computeCommunityStatus,
  type CommunityMasjidRow,
} from '@/lib/masjids/community';
import { haversineDistanceMeters, isValidCoordinate } from '@/lib/masjids/geo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Nearby-user review vote (`confirm` or `reject`) for a community masjid.
 * Recomputes authoritative vote counts and auto-promotes to `approved`
 * (or `rejected`) when thresholds are reached.
 */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!hasAdminConfig) {
    return NextResponse.json(
      { error: 'Community masjid review is not configured on this server.' },
      { status: 503 },
    );
  }

  const { id } = await context.params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: 'Invalid masjid ID.' }, { status: 400 });
  }

  const authHeader = req.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return NextResponse.json({ error: 'Please sign in to confirm this masjid.' }, { status: 401 });
  }
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser(token);
  if (authError || !user) {
    return NextResponse.json({ error: 'Please sign in again to confirm this masjid.' }, { status: 401 });
  }

  let body: { vote?: unknown; lat?: unknown; lng?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const vote = body.vote === 'confirm' || body.vote === 'reject' ? body.vote : null;
  if (!vote) {
    return NextResponse.json({ error: 'Vote must be "confirm" or "reject".' }, { status: 400 });
  }

  const { data: row, error: fetchError } = await supabaseAdmin
    .from('community_masjids')
    .select('id, name, lat, lng, status, confirmations_count, rejections_count, submitted_by')
    .eq('id', id)
    .maybeSingle();

  if (fetchError || !row) {
    return NextResponse.json({ error: 'Masjid submission not found.' }, { status: 404 });
  }

  const masjid = row as CommunityMasjidRow;
  if (masjid.submitted_by && masjid.submitted_by === user.id && vote === 'confirm') {
    return NextResponse.json(
      { error: 'Another nearby person needs to confirm your submission.' },
      { status: 400 },
    );
  }

  // Enforce proximity check when user coordinates are provided.
  const userLat = typeof body.lat === 'number' ? body.lat : Number(body.lat);
  const userLng = typeof body.lng === 'number' ? body.lng : Number(body.lng);
  if (isValidCoordinate(userLat, userLng)) {
    const distM = haversineDistanceMeters(userLat, userLng, masjid.lat, masjid.lng);
    if (distM > REVIEW_RADIUS_METERS) {
      return NextResponse.json(
        { error: 'Only users near this masjid can review it.' },
        { status: 403 },
      );
    }
  }

  const { error: voteError } = await supabaseAdmin
    .from('community_masjid_votes')
    .upsert(
      { masjid_id: id, user_id: user.id, vote },
      { onConflict: 'masjid_id,user_id' },
    );
  if (voteError) {
    return NextResponse.json({ error: 'Could not save your vote.' }, { status: 500 });
  }

  const { data: votes } = await supabaseAdmin
    .from('community_masjid_votes')
    .select('vote')
    .eq('masjid_id', id);

  const confirmations = (votes ?? []).filter((v) => v.vote === 'confirm').length;
  const rejections = (votes ?? []).filter((v) => v.vote === 'reject').length;
  const nextStatus = computeCommunityStatus(confirmations, rejections);

  await supabaseAdmin
    .from('community_masjids')
    .update({
      confirmations_count: confirmations,
      rejections_count: rejections,
      status: nextStatus,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id);

  if (nextStatus !== masjid.status) {
    clearMasjidDiscoveryCache();
  }

  return NextResponse.json({
    ok: true,
    id,
    status: nextStatus,
    confirmations,
    rejections,
  });
}
