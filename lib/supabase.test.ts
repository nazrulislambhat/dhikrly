import { describe, it, expect, beforeEach, vi } from 'vitest';
import { hasSupabaseConfig, supabase } from './supabase';
import { hasSupabaseConfig as hasAdminConfig, supabaseAdmin } from './supabase-admin';

describe('Supabase Client Configuration', () => {
  it('correctly marks placeholder domain as not configured', () => {
    // In test environment without .env.local, placeholder URL is used
    expect(hasSupabaseConfig).toBe(false);
    expect(hasAdminConfig).toBe(false);
  });

  it('safely intercepts auth refresh requests when unconfigured without throwing network error', async () => {
    // Calling refreshSession on unconfigured client does not attempt network call because session persistence is disabled
    const { data, error } = await supabase.auth.refreshSession();
    expect(data.session).toBeNull();
    expect(error).toBeDefined();
    expect(error?.message).toMatch(/Auth session missing!/i);

    // Any direct network call is safely caught by dummyFetch
    const signInResult = await supabase.auth.signInWithPassword({
      email: 'user@example.com',
      password: 'password123',
    });
    expect(signInResult.error).toBeDefined();
    expect(signInResult.error?.message).toMatch(/Supabase is not configured/i);
  });

  it('safely handles admin client calls when unconfigured', async () => {
    const { data, error } = await supabaseAdmin.auth.admin.listUsers();
    expect(data?.users ?? []).toHaveLength(0);
    expect(error).toBeDefined();
    expect(error?.message).toMatch(/Supabase service role is not configured/i);
  });
});
