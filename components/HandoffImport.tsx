'use client';

import { useEffect } from 'react';
import { APP_ORIGIN, HANDOFF_FLAG, SITE_ORIGIN } from '@/lib/hosts';

const ATTEMPTS_KEY = 'dhikrly_handoff_attempts_v1';

/**
 * The first time the app opens on app.dhikrly.com, bring over what this
 * browser saved while the app lived on dhikrly.com: prayers, adhkār, settings
 * and the sign-in. Reads dhikrly.com/handoff in a hidden frame, accepts its
 * message only from dhikrly.com, writes every key and reloads once.
 */
export default function HandoffImport() {
  useEffect(() => {
    if (!SITE_ORIGIN || !APP_ORIGIN || window.location.origin !== APP_ORIGIN) return;
    try {
      if (window.localStorage.getItem(HANDOFF_FLAG)) return;
    } catch {
      return;
    }

    const frame = document.createElement('iframe');
    frame.src = `${SITE_ORIGIN}/handoff`;
    frame.title = 'Bringing your Dhikrly data over';
    frame.setAttribute('aria-hidden', 'true');
    frame.tabIndex = -1;
    frame.style.cssText = 'position:absolute;width:1px;height:1px;border:0;opacity:0;pointer-events:none';

    const finish = () => {
      window.removeEventListener('message', onMessage);
      window.clearTimeout(timer);
      frame.remove();
    };

    const onMessage = (e: MessageEvent) => {
      if (e.origin !== SITE_ORIGIN || e.source !== frame.contentWindow) return;
      const msg = e.data as { type?: string; v?: number; data?: Record<string, unknown> } | null;
      if (!msg || msg.type !== 'dhikrly-handoff' || typeof msg.data !== 'object' || msg.data === null) return;
      finish();
      let moved = 0;
      try {
        for (const [k, v] of Object.entries(msg.data)) {
          if (typeof v !== 'string' || k === HANDOFF_FLAG || k === ATTEMPTS_KEY) continue;
          // This is the app's first visit here, so dhikrly.com's copy is the one to keep.
          window.localStorage.setItem(k, v);
          moved++;
        }
        window.localStorage.setItem(HANDOFF_FLAG, new Date().toISOString());
      } catch {
        return;
      }
      if (moved > 0) window.location.reload();
    };

    const timer = window.setTimeout(() => {
      finish();
      // Offline or blocked: try again next time, three times at most.
      try {
        const n = Number(window.localStorage.getItem(ATTEMPTS_KEY) || '0') + 1;
        window.localStorage.setItem(ATTEMPTS_KEY, String(n));
        if (n >= 3) window.localStorage.setItem(HANDOFF_FLAG, 'gave-up');
      } catch {}
    }, 6000);

    window.addEventListener('message', onMessage);
    document.body.appendChild(frame);
    return finish;
  }, []);

  return null;
}
