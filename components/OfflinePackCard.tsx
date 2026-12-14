'use client';

import SanctuaryIcon from '@/components/SanctuaryIcon';
import { useOfflinePack } from '@/hooks/useOfflinePack';
import { progressPercent, failedPageLabels } from '@/lib/offlinePack';

function savedOn(iso: string | null): string {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return '';
  }
}

/** Settings control for the whole-app offline download. */
export default function OfflinePackCard({ className = '' }: { className?: string }) {
  const { state, supported, download, remove } = useOfflinePack();
  const downloading = state.status === 'downloading';
  const ready = state.status === 'ready';
  const percent = progressPercent(state);

  return (
    <section className={className} aria-labelledby="offline-pack-heading">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-mint text-mint-ink">
            <SanctuaryIcon glyph={ready ? 'check' : 'download'} size={22} />
          </span>
          <div>
            <h2 id="offline-pack-heading" className="text-base font-bold text-ink">
              Use Dhikrly offline
            </h2>
            <p className="mt-0.5 max-w-prose text-sm leading-6 text-muted">
              Save every page to this device. What you log offline stays on the device and syncs to your account
              when you’re back online. Qur’an audio is a separate download (Offline Qur’an).
            </p>
            <p className="mt-2 text-sm font-semibold text-ink" aria-live="polite">
              {!supported
                ? 'This browser can’t save the app for offline use.'
                : downloading
                  ? `Saving… ${state.saved} of ${state.total} files`
                  : ready
                    ? `Ready offline · ${state.saved} files saved ${savedOn(state.updatedAt)}${state.persisted ? ' · protected from clean-up' : ''}`
                    : state.status === 'error'
                      ? failedPageLabels(state.failed).length > 0
                        ? `Not saved: ${failedPageLabels(state.failed).join(', ')}. Everything else works offline.`
                        : `The last download stopped after ${state.saved} files. Try again.`
                      : 'Not downloaded'}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          {ready ? (
            <button
              type="button"
              onClick={() => void remove()}
              className="min-h-11 rounded-full border border-border px-4 text-sm font-bold text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Remove
            </button>
          ) : null}
          <button
            type="button"
            disabled={!supported || downloading}
            onClick={() => void download()}
            className="min-h-11 rounded-full bg-primary px-5 text-sm font-bold text-primary-fg disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            {ready ? 'Update' : state.status === 'error' ? 'Try again' : 'Download'}
          </button>
        </div>
      </div>
      {downloading ? (
        <div
          className="mt-4 h-1.5 overflow-hidden rounded-full bg-border"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          aria-label="Offline download progress"
        >
          <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${percent}%` }} />
        </div>
      ) : null}
    </section>
  );
}
