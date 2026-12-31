import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { supabaseAdmin, hasSupabaseConfig as hasAdminConfig } from '@/lib/supabase-admin';
import { clearMasjidDiscoveryCache } from '@/lib/masjids/cache';
import {
  CONFIRMATIONS_TO_APPROVE,
  communityRowToPending,
  validateCommunityMasjidInput,
  type CommunityMasjidRow,
} from '@/lib/masjids/community';
import { areSameMasjid } from '@/lib/masjids/dedupe';
import { haversineDistanceMeters } from '@/lib/masjids/geo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Submit a missing masjid to Dhikrly's community database.
 * Starts as `pending` with the submitter's confirmation (1 of 2); once one
 * more nearby user confirms it, it moves to `approved` and appears for all.
 */
export async function POST(req: NextRequest) {
  if (!hasAdminConfig) {
    return NextResponse.json(
      { error: 'Community masjid submissions are not configured on this server.' },
      { status: 503 },
    );
  }

  const authHeader = req.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return NextResponse.json({ error: 'Please sign in to add a masjid.' }, { status: 401 });
  }
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser(token);
  if (authError || !user) {
    return NextResponse.json({ error: 'Please sign in again to add a masjid.' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const validated = validateCommunityMasjidInput(body);
  if (!validated.ok) {
    return NextResponse.json({ error: validated.error }, { status: 400 });
  }

  const { name, name_ar, address, lat, lng, facilities } = validated.data;

  // Duplicate check within ~140 m in community_masjids
  const delta = 0.002;
  const { data: nearbyRows } = await supabaseAdmin
    .from('community_masjids')
    .select('id, name, name_ar, address, lat, lng, facilities, status, confirmations_count, rejections_count')
    .in('status', ['pending', 'approved'])
    .gte('lat', lat - delta)
    .lte('lat', lat + delta)
    .gte('lng', lng - delta)
    .lte('lng', lng + delta);

  const candidate = {
    id: 'candidate',
    name,
    address,
    lat,
    lng,
    distance: 0,
    distanceMeters: 0,
    bearing: 0,
    cardinal: 'N',
    facilities,
    googleMapsUrl: '',
    appleMapsUrl: '',
    provider: 'community' as const,
    providerIds: ['candidate'],
  };

  for (const row of (nearbyRows ?? []) as CommunityMasjidRow[]) {
    const existing = {
      ...candidate,
      id: `community:${row.id}`,
      name: row.name,
      address: row.address,
      lat: row.lat,
      lng: row.lng,
      distanceMeters: haversineDistanceMeters(lat, lng, row.lat, row.lng),
      providerIds: [`community:${row.id}`],
    };
    if (areSameMasjid(candidate, existing)) {
      return NextResponse.json(
        {
          error:
            row.status === 'approved'
              ? `${row.name} is already listed on Dhikrly.`
              : `${row.name} is already up for review nearby. You can confirm it instead.`,
          existingId: row.id,
          existingStatus: row.status,
        },
        { status: 409 },
      );
    }
  }

  const { data: inserted, error: insertError } = await supabaseAdmin
    .from('community_masjids')
    .insert({
      name,
      name_ar,
      address,
      lat,
      lng,
      facilities,
      status: 'pending',
      confirmations_count: 1,
      rejections_count: 0,
      submitted_by: user.id,
    })
    .select('id, name, name_ar, address, lat, lng, facilities, status, confirmations_count, rejections_count, submitted_by')
    .single();

  if (insertError || !inserted) {
    return NextResponse.json(
      { error: 'Could not save masjid right now. Please try again.' },
      { status: 500 },
    );
  }

  await supabaseAdmin.from('community_masjid_votes').upsert(
    {
      masjid_id: inserted.id,
      user_id: user.id,
      vote: 'confirm',
    },
    { onConflict: 'masjid_id,user_id' },
  );

  clearMasjidDiscoveryCache();

  return NextResponse.json(
    {
      ok: true,
      masjid: communityRowToPending(inserted as CommunityMasjidRow, lat, lng),
      neededConfirmations: CONFIRMATIONS_TO_APPROVE,
    },
    { status: 201 },
  );
}
