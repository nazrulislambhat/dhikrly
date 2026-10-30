import { createClient } from '@supabase/supabase-js';

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'https://placeholder.supabase.co';
const supabaseServiceRoleKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ?? 'placeholder-service-role-key';

export const hasSupabaseConfig = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.SUPABASE_SERVICE_ROLE_KEY &&
    !process.env.NEXT_PUBLIC_SUPABASE_URL.includes('placeholder.supabase.co') &&
    process.env.SUPABASE_SERVICE_ROLE_KEY !== 'placeholder-service-role-key'
);

const dummyAdminFetch: typeof fetch = async () =>
  new Response(
    JSON.stringify({
      error: 'unconfigured_supabase_admin',
      message: 'Supabase service role is not configured.',
    }),
    {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    }
  );

// Service role client — ONLY used in server-side API routes.
// Never import this in client components.
export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
  global: {
    fetch: !hasSupabaseConfig ? dummyAdminFetch : undefined,
  },
});
