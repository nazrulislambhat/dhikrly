'use client';

import { useEffect, useState } from 'react';
import SanctuaryIcon from '@/components/SanctuaryIcon';
import { useOfflinePack } from '@/hooks/useOfflinePack';
import { failedPageLabels, progressPercent, shouldOfferOfflinePack } from '@/lib/offlinePack';

const OFFER_DELAY_MS = 4000;

/**
 * Asks once whether to save the whole app for offline use, then shows progress.
 * After the first answer the choice is managed from Settings (OfflinePackCard).
 */
export default function OfflinePackPrompt() {
  const { state, supported, download, decline } = useOfflinePack();
  const [delayPassed, setDelayPassed] = useState(false);
  const [showDone, setShowDone] = useState(false);
  const [startedHere, setStartedHere] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setDelayPassed(true), OFFER_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!startedHere || state.status === 'downloading') return;
    const show = window.setTimeout(() => setShowDone(true), 0);
    // Success fades away; a failure stays until the user retries or dismisses it.
    const hide =
      state.status === 'ready'
        ? window.setTimeout(() => {
            setShowDone(false);
            setStartedHere(false);
          }, 5000)
        : 0;
    return () => {
      window.clearTimeout(show);
      window.clearTimeout(hide);
    };
  }, [startedHere, state.status]);

  const offering = delayPassed && shouldOfferOfflinePack(state, supported);
  const downloading = startedHere && state.status === 'downloading';
  if (!offering && !downloading && !showDone) return null;

  const percent = progressPercent(state);

  return (
    <aside
      role="status"
      aria-live="polite"
      aria-label="Offline download"
      className="fixed inset-x-4 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-[45] mx-auto max-w-sm rounded-3xl border border-border bg-surface p-4 text-ink shadow-2xl md:inset-x-auto md:bottom-6 md:right-6"
    >
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-mint text-mint-ink">
          <SanctuaryIcon glyph={showDone && state.status === 'ready' ? 'check' : 'download'} size={22} />
        </span>
        <div className="min-w-0 flex-1">
          {offering ? (
            <>
              <p className="text-[15px] font-bold leading-5">Use Dhikrly without internet?</p>
              <p className="mt-1 text-[13px] leading-5 text-muted">
                Save every page to this device (a few MB). Anything you log offline stays on the device and
                syncs to your account when you’re back online.
              </p>
            </>
          ) : downloading ? (
            <>
              <p className="text-[15px] font-bold leading-5">Saving Dhikrly for offline…</p>
              <p className="mt-1 text-[13px] leading-5 text-muted">
                {state.saved} of {state.total} files · you can keep using the app
              </p>
              <div
                className="mt-3 h-1.5 overflow-hidden rounded-full bg-border"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percent}
                aria-label="Offline download progress"
              >
                <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${percent}%` }} />
              </div>
            </>
          ) : state.status === 'ready' ? (
            <>
              <p className="text-[15px] font-bold leading-5">Dhikrly is ready offline</p>
              <p className="mt-1 text-[13px] leading-5 text-muted">Every page now opens without a connection.</p>
            </>
          ) : (
            <>
              <p className="text-[15px] font-bold leading-5">Some pages couldn’t be saved</p>
              <p className="mt-1 text-[13px] leading-5 text-muted">
                {failedPageLabels(state.failed).length > 0
                  ? `Not saved: ${failedPageLabels(state.failed).join(', ')}. The rest already work offline.`
                  : 'The download stopped before it finished. Anything already saved still works offline.'}
              </p>
            </>
          )}
        </div>
      </div>

      {showDone && state.status === 'error' ? (
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setShowDone(false);
              setStartedHere(false);
            }}
            className="min-h-11 rounded-full border border-border text-sm font-bold text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => {
              setShowDone(false);
              void download();
            }}
            className="min-h-11 rounded-full bg-primary text-sm font-bold text-primary-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            Try again
          </button>
        </div>
      ) : null}

      {offering ? (
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={decline}
            className="min-h-11 rounded-full border border-border text-sm font-bold text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Not now
          </button>
          <button
            type="button"
            onClick={() => {
              setStartedHere(true);
              void download();
            }}
            className="min-h-11 rounded-full bg-primary text-sm font-bold text-primary-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            Download
          </button>
        </div>
      ) : null}
    </aside>
  );
}
