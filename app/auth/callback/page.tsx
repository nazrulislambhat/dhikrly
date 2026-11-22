'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';

function CallbackHandler() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function handleAuth() {
      try {
        const errorParam =
          searchParams.get('error_description') || searchParams.get('error');

        if (errorParam) {
          if (isMounted) setError(errorParam);
          return;
        }

        const code = searchParams.get('code');
        if (code) {
          const { error: exchangeError } =
            await supabase.auth.exchangeCodeForSession(code);
          if (exchangeError) {
            console.error('[Auth Callback] Code exchange error:', exchangeError);
            if (isMounted) setError(exchangeError.message);
            return;
          }
        } else {
          // If no code in query params, check if session is already detected
          const { data } = await supabase.auth.getSession();
          if (!data.session) {
            // Give Supabase a brief moment to parse potential hash fragment
            await new Promise((r) => setTimeout(r, 400));
          }
        }

        if (isMounted) {
          const next = searchParams.get('next') || '/';
          router.replace(next);
        }
      } catch (err: any) {
        console.error('[Auth Callback] Unexpected error:', err);
        if (isMounted) {
          setError(err?.message || 'Authentication failed');
        }
      }
    }

    handleAuth();

    return () => {
      isMounted = false;
    };
  }, [searchParams, router]);

  if (error) {
    return (
      <div className="flex flex-col items-center gap-4 text-center max-w-sm p-6 bg-surface border border-border rounded-3xl shadow-xl">
        <div className="h-12 w-12 rounded-2xl bg-rose-500/10 text-rose-500 grid place-items-center text-xl font-bold">
          !
        </div>
        <div>
          <h2 className="text-base font-extrabold text-ink">Sign in failed</h2>
          <p className="text-xs text-muted mt-1 leading-relaxed">{error}</p>
        </div>
        <button
          onClick={() => router.replace('/')}
          className="mt-2 w-full py-2.5 px-4 rounded-xl bg-primary text-primary-fg text-xs font-bold hover:bg-primary-hover transition-colors"
        >
          Return Home
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="h-9 w-9 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      <p className="text-sm font-semibold text-ink">Completing sign in…</p>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <div className="min-h-screen grid place-items-center bg-canvas text-ink p-4">
      <Suspense
        fallback={
          <div className="flex flex-col items-center gap-3">
            <div className="h-9 w-9 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            <p className="text-sm font-semibold text-ink">Loading…</p>
          </div>
        }
      >
        <CallbackHandler />
      </Suspense>
    </div>
  );
}
