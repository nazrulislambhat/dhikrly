import { createClient } from '@supabase/supabase-js';

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'https://placeholder.supabase.co';
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? 'placeholder-anon-key';

export const hasSupabaseConfig = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    !process.env.NEXT_PUBLIC_SUPABASE_URL.includes('placeholder.supabase.co') &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY !== 'placeholder-anon-key'
);

if (typeof window !== 'undefined' && !hasSupabaseConfig) {
  try {
    localStorage.removeItem('adhkar-auth');
  } catch {
    // Ignore storage access errors
  }
}

const dummyFetch: typeof fetch = async () =>
  new Response(
    JSON.stringify({
      error: 'unconfigured_supabase',
      error_description: 'Supabase is not configured. Add valid credentials to .env.local',
      message: 'Supabase is not configured',
    }),
    {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    }
  );

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: hasSupabaseConfig,
    autoRefreshToken: hasSupabaseConfig,
    detectSessionInUrl: hasSupabaseConfig,
    storageKey: 'adhkar-auth',
  },
  global: {
    fetch: !hasSupabaseConfig ? dummyFetch : undefined,
  },
});

/* ── Typed DB helpers ── */
export type DailyProgressRow = {
  id: string;
  user_id: string;
  date: string;                          // "YYYY-MM-DD"
  checked: Record<string, boolean>;
  updated_at: string;
};

export type CustomDuaRow = {
  id: string;
  user_id: string;
  local_id: string;
  dua: Record<string, unknown>;
  created_at: string;
};

export type UserDataRow = {
  user_id: string;
  streak: { current: number; best: number; lastComplete: string };
  notif_settings: Record<string, unknown>;
  updated_at: string;
};
