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
      <div className="pk-frame pk-frame--raised flex flex-col items-center gap-4 text-center max-w-sm p-6">
        <div className="h-12 w-12 border border-carnelian bg-carnelian-tint text-carnelian grid place-items-center text-xl font-semibold">
          !
        </div>
        <div>
          <h2 className="pk-display text-lg font-semibold text-ink">Sign in failed</h2>
          <p className="text-xs text-ink-muted mt-1 leading-relaxed">{error}</p>
        </div>
        <button
          onClick={() => router.replace('/')}
          className="pk-btn pk-btn--primary pk-btn--block mt-2 !py-2.5 text-xs"
        >
          Return Home
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="h-9 w-9 animate-spin rounded-full border-2 border-lapis border-t-transparent" />
      <p className="text-sm font-semibold text-ink">Completing sign in…</p>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <div className="min-h-screen grid place-items-center bg-bg-page text-ink p-4">
      <Suspense
        fallback={
          <div className="flex flex-col items-center gap-3">
            <div className="h-9 w-9 animate-spin rounded-full border-2 border-lapis border-t-transparent" />
            <p className="text-sm font-semibold text-ink">Loading…</p>
          </div>
        }
      >
        <CallbackHandler />
      </Suspense>
    </div>
  );
}
