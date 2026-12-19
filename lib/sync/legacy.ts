/**
 * The data the old sync kept on the server (before 2.12.0), read once when an
 * account joins the change-log sync for the first time, so nothing kept there
 * is lost even if the first device on the new sync is a fresh one.
 *
 * Old places: daily_progress (adhkār ticks per day), custom_duas,
 * salah_progress (prayer log per day), user_data.streak (streak, Qur'an tracker,
 * 10,000 Istighfār) and user_data.notif_settings.device_sync (everything else,
 * stored as raw localStorage strings per key).
 */

import { supabase } from '@/lib/supabase';
import { parseStored, specFor } from './ops';

export async function readLegacyState(uid: string): Promise<Record<string, unknown>> {
  const out: Record<string, unknown> = {};
  const [ticks, duas, salah, userData] = await Promise.all([
    supabase.from('daily_progress').select('date, checked').eq('user_id', uid).order('date', { ascending: false }).limit(365),
    supabase.from('custom_duas').select('local_id, dua').eq('user_id', uid),
    supabase.from('salah_progress').select('date, log').eq('user_id', uid).order('date', { ascending: false }).limit(365),
    supabase.from('user_data').select('streak, notif_settings').eq('user_id', uid).maybeSingle(),
  ]);

  const byDay: Record<string, Record<string, boolean>> = {};
  for (const row of (ticks.data ?? []) as Array<{ date?: string; checked?: unknown }>) {
    if (row.date && row.checked && typeof row.checked === 'object') byDay[row.date] = row.checked as Record<string, boolean>;
  }
  if (Object.keys(byDay).length > 0) out.duas_checked_v3 = byDay;

  const customs = ((duas.data ?? []) as Array<{ local_id?: string; dua?: Record<string, unknown> }>)
    .filter((r) => r.dua && typeof r.dua === 'object')
    .map((r) => ({ ...r.dua, id: r.local_id || r.dua!.id }));
  if (customs.length > 0) out.duas_custom_v1 = customs;

  const logs: Record<string, unknown> = {};
  for (const row of (salah.data ?? []) as Array<{ date?: string; log?: unknown }>) {
    if (row.date && row.log && typeof row.log === 'object') logs[row.date] = { ...(row.log as object), date: row.date };
  }
  if (Object.keys(logs).length > 0) out.salah_log_v1 = logs;

  const data = userData.data as { streak?: Record<string, unknown> | null; notif_settings?: Record<string, unknown> | null } | null;
  const streak = data?.streak;
  if (streak && typeof streak === 'object') {
    const { istighfar_10k, quran_tracker, ...rest } = streak;
    if (istighfar_10k && typeof istighfar_10k === 'object') out.dhikrly_10k_istighfar_v1 = istighfar_10k;
    if (quran_tracker && typeof quran_tracker === 'object') out.dhikrly_quran_tracker_v1 = quran_tracker;
    if (Object.keys(rest).length > 0) out.duas_streak_v3 = rest;
  }

  const groups = (data?.notif_settings?.device_sync as { groups?: Record<string, { data?: Record<string, string> }> } | undefined)?.groups;
  for (const group of Object.values(groups ?? {})) {
    for (const [key, raw] of Object.entries(group?.data ?? {})) {
      const spec = specFor(key);
      if (!spec || typeof raw !== 'string') continue;
      const value = parseStored(raw, spec);
      if (value !== undefined) out[key] = value;
    }
  }
  return out;
}
