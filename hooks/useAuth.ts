'use client';

import { useState, useEffect, useCallback } from 'react';
import type { User, Session, AuthError } from '@supabase/supabase-js';
import { supabase, hasSupabaseConfig } from '@/lib/supabase';

export interface AuthState {
  user: User | null;
  session: Session | null;
  loading: boolean;
}

export function useAuth() {
  const [state, setState] = useState<AuthState>({
    user: null,
    session: null,
    loading: true,
  });

  useEffect(() => {
    if (!hasSupabaseConfig) {
      queueMicrotask(() => setState({ user: null, session: null, loading: false }));
      return;
    }

    // Get initial session
    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        setState({ user: session?.user ?? null, session, loading: false });
      })
      .catch((err) => {
        console.warn('[useAuth] Could not retrieve session:', err);
        setState({ user: null, session: null, loading: false });
      });

    // Listen for auth state changes (login, logout, token refresh)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setState({ user: session?.user ?? null, session, loading: false });
    });

    return () => subscription.unsubscribe();
  }, []);

  /* ── Email / Password ── */
  const signUpWithEmail = useCallback(
    async (email: string, password: string) => {
      if (!hasSupabaseConfig) {
        return {
          error: new Error(
            'Cloud sync is not configured. Add Supabase credentials to .env.local'
          ) as unknown as AuthError,
        };
      }
      try {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/`,
          },
        });
        return { error };
      } catch (err) {
        return { error: err as AuthError };
      }
    },
    []
  );

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      if (!hasSupabaseConfig) {
        return {
          error: new Error(
            'Cloud sync is not configured. Add Supabase credentials to .env.local'
          ) as unknown as AuthError,
        };
      }
      try {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        return { error };
      } catch (err) {
        return { error: err as AuthError };
      }
    },
    []
  );

  const resetPassword = useCallback(async (email: string) => {
    if (!hasSupabaseConfig) {
      return {
        error: new Error(
          'Cloud sync is not configured. Add Supabase credentials to .env.local'
        ) as unknown as AuthError,
      };
    }
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/`,
      });
      return { error };
    } catch (err) {
      return { error: err as AuthError };
    }
  }, []);

  /* ── Google OAuth ── */
  const signInWithGoogle = useCallback(async () => {
    if (!hasSupabaseConfig) {
      return {
        error: new Error(
          'Cloud sync is not configured. Add Supabase credentials to .env.local'
        ) as unknown as AuthError,
      };
    }
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          },
        },
      });
      return { error };
    } catch (err) {
      return { error: err as AuthError };
    }
  }, []);

  /* ── Sign out ── */
  const signOut = useCallback(async () => {
    if (!hasSupabaseConfig) {
      setState({ user: null, session: null, loading: false });
      return;
    }
    try {
      await supabase.auth.signOut();
    } catch {
      setState({ user: null, session: null, loading: false });
    }
  }, []);

  return {
    ...state,
    signUpWithEmail,
    signInWithEmail,
    resetPassword,
    signInWithGoogle,
    signOut,
  };
}
