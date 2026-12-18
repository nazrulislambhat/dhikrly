'use client';

import { useEffect } from 'react';
import { supabase, hasSupabaseConfig } from '@/lib/supabase';
import { ACCENT_EVENT, ACCENT_KEY, applyAccent, getAccent, isAccentId, type AccentId } from '@/lib/accent';

/** Field in the account's metadata that carries the accent across devices. */
const META_KEY = 'dhikrly_accent';

/**
 * Keeps the accent colour in step with the signed-in account. On sign-in the
 * account's accent wins, so a new device looks the same as the old one. A
 * change made here is written back to the account. Signed out, the accent
 * stays on this device only.
 */
export default function AccentSync() {
  useEffect(() => {
    if (!hasSupabaseConfig) return;
    let signedIn = false;

    const adopt = (meta: Record<string, unknown> | undefined) => {
      const remote = meta?.[META_KEY];
      if (!isAccentId(remote)) {
        // The account has none yet: give it this device's choice.
        void supabase.auth.updateUser({ data: { [META_KEY]: getAccent() } });
        return;
      }
      if (remote === getAccent()) return;
      try {
        window.localStorage.setItem(ACCENT_KEY, remote);
      } catch {
        // Private mode: apply for this visit only.
      }
      applyAccent(remote);
      window.dispatchEvent(new CustomEvent<AccentId>(ACCENT_EVENT, { detail: remote }));
    };

    supabase.auth.getSession().then(({ data }) => {
      signedIn = Boolean(data.session?.user);
      if (signedIn) adopt(data.session?.user.user_metadata);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      signedIn = Boolean(session?.user);
      if (event === 'SIGNED_IN' && session?.user) adopt(session.user.user_metadata);
    });

    const push = (e: Event) => {
      const id = (e as CustomEvent<AccentId>).detail;
      if (signedIn && isAccentId(id)) void supabase.auth.updateUser({ data: { [META_KEY]: id } });
    };
    window.addEventListener(ACCENT_EVENT, push);

    return () => {
      sub.subscription.unsubscribe();
      window.removeEventListener(ACCENT_EVENT, push);
    };
  }, []);

  return null;
}
