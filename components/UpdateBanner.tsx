'use client';

import { useEffect, useRef, useState } from 'react';
import { useAppUpdate } from '@/hooks/useAppUpdate';
import type { Release } from '@/hooks/useAppUpdate';
import { InlayFlower } from '@/components/parchinkari/Ornaments';
import { CloseOutlineIcon } from '@/components/parchinkari/Icons';

interface UpdateBannerProps {
  dark: boolean;
}

export interface UpdateProgressStep {
  progress: number;
  delayMs: number;
  stepText: string;
}

const PREDEFINED_LANDMARKS = new Set([10, 15, 20, 25, 30, 40, 50, 60, 70, 75, 80, 90, 95]);

function pickNonLandmarkPercent(candidate: number, min: number, max: number): number {
  const clamped = Math.max(min, Math.min(max, Math.round(candidate)));
  if (!PREDEFINED_LANDMARKS.has(clamped)) return clamped;

  for (let offset = 1; offset <= max - min; offset++) {
    if (clamped + offset <= max && !PREDEFINED_LANDMARKS.has(clamped + offset)) {
      return clamped + offset;
    }
    if (clamped - offset >= min && !PREDEFINED_LANDMARKS.has(clamped - offset)) {
      return clamped - offset;
    }
  }
  return clamped;
}

export function generateRandomUpdateSchedule(
  versionLabel: string,
  rng: () => number = Math.random,
): UpdateProgressStep[] {
  const nextRand = () => {
    const val = rng();
    return Number.isFinite(val) ? Math.max(0, Math.min(0.999999, val)) : 0.5;
  };

  let current = pickNonLandmarkPercent(6 + Math.floor(nextRand() * 14), 6, 19);
  const stepCount = 4 + Math.floor(nextRand() * 4); // 4..7 randomized intermediate updates
  let elapsedMs = 0;

  const describeStep = (pct: number): string => {
    if (pct < 34) return 'Downloading update assets...';
    if (pct < 68) return 'Updating service worker cache & data...';
    if (pct < 89) return `Applying Dhikrly v${versionLabel} updates...`;
    return 'Finalizing and restarting app...';
  };

  const steps: UpdateProgressStep[] = [
    {
      progress: current,
      delayMs: 0,
      stepText: 'Downloading update assets...',
    },
  ];

  for (let i = 0; i < stepCount; i++) {
    const remainingSteps = stepCount - i;
    const ceiling = Math.min(97, 98 - remainingSteps);
    if (current >= ceiling) break;

    const headroom = ceiling - current;
    const avgShare = Math.max(2, Math.floor(headroom / remainingSteps));
    const jitteredDelta = Math.max(2, Math.floor(avgShare * (0.55 + nextRand() * 0.9)));
    const nextMin = current + 1;
    const nextMax = Math.max(nextMin, Math.min(ceiling, current + jitteredDelta + 4));

    current = pickNonLandmarkPercent(current + jitteredDelta, nextMin, nextMax);
    elapsedMs += Math.round(230 + nextRand() * 340);

    steps.push({
      progress: current,
      delayMs: elapsedMs,
      stepText: describeStep(current),
    });

    if (current >= 96) break;
  }

  elapsedMs += Math.round(260 + nextRand() * 240);
  steps.push({
    progress: 100,
    delayMs: elapsedMs,
    stepText: 'Ready! Reloading Dhikrly...',
  });

  return steps;
}

export default function UpdateBanner({ dark }: UpdateBannerProps) {
  const { updateAvailable, newReleases, applyUpdate, dismissUpdate } =
    useAppUpdate();
  const [showModal, setShowModal] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateProgress, setUpdateProgress] = useState(0);
  const [updateStepText, setUpdateStepText] = useState('Downloading newest update...');
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    return () => {
      for (const timer of timersRef.current) {
        clearTimeout(timer);
      }
      timersRef.current = [];
    };
  }, []);

  if (!updateAvailable && !isUpdating) return null;

  const releases = newReleases();

  const handleStartUpdate = () => {
    if (isUpdating) return;
    setIsUpdating(true);
    setShowModal(false);

    for (const timer of timersRef.current) {
      clearTimeout(timer);
    }
    timersRef.current = [];

    const targetVersion = releases[0]?.version || '2.4.5';
    const schedule = generateRandomUpdateSchedule(targetVersion);

    const first = schedule[0];
    if (first) {
      setUpdateProgress(first.progress);
      setUpdateStepText(first.stepText);
    }

    for (let i = 1; i < schedule.length; i++) {
      const step = schedule[i];
      const timer = setTimeout(() => {
        setUpdateProgress(step.progress);
        setUpdateStepText(step.stepText);
        if (step.progress >= 100) {
          const applyDelay = Math.round(280 + Math.random() * 200);
          const applyTimer = setTimeout(() => {
            applyUpdate();
          }, applyDelay);
          timersRef.current.push(applyTimer);
        }
      }, step.delayMs);
      timersRef.current.push(timer);
    }
  };

  return (
    <>
      {/* ── Parchinkari Update Notice ── */}
      <div
        className="fixed left-1/2 top-4 z-[9990] -translate-x-1/2 w-[min(calc(100%-2rem),38rem)]"
        data-theme={dark ? 'onyx' : 'marble'}
      >
        <div
          className="relative flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 border-[1.5px] border-frame bg-bg-raised px-4 py-3 text-ink"
          style={{ boxShadow: 'var(--shadow-overlay)' }}
        >
          {isUpdating ? (
            <div className="flex items-center gap-3 w-full justify-between">
              <div className="flex flex-col flex-1 min-w-0">
                <div className="flex items-center justify-between text-[13px] font-medium">
                  <span className="truncate">{updateStepText}</span>
                  <span className="text-lapis font-semibold ml-2">
                    {updateProgress}%
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full bg-vein">
                  <div
                    className="h-full bg-lapis transition-all duration-300 ease-out"
                    style={{ width: `${updateProgress}%` }}
                  />
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2.5 min-w-0 pr-8 sm:pr-0">
                <span className="h-2.5 w-2.5 rounded-full bg-lapis shrink-0" aria-hidden="true" />
                <span className="text-[14px] font-medium truncate text-ink">
                  Update available
                  {releases[0] && (
                    <span className="ml-2 text-[13px] text-ink-subtle">
                      v{releases[0].version}
                    </span>
                  )}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0 pr-8">
                <button
                  type="button"
                  onClick={() => setShowModal(true)}
                  className="pk-btn pk-btn--outline !py-2 !px-3.5 text-[13px]"
                >
                  What’s new
                </button>

                <button
                  type="button"
                  onClick={handleStartUpdate}
                  className="pk-btn pk-btn--primary !py-2 !px-3.5 text-[13px]"
                >
                  Update now
                </button>

                <button
                  type="button"
                  onClick={dismissUpdate}
                  aria-label="Dismiss update"
                  className="grid min-h-[var(--tap-min)] min-w-[var(--tap-min)] absolute top-1/2 -translate-y-1/2 right-1 place-items-center text-frame hover:text-lapis cursor-pointer"
                >
                  <CloseOutlineIcon className="h-4 w-4" />
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* ── Active Updating Modal ── */}
      {isUpdating && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="updating-dialog-title"
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-[rgba(29,28,26,0.65)]"
          data-theme={dark ? 'onyx' : 'marble'}
        >
          <div
            className="pk-frame pk-frame--raised w-full max-w-sm text-center text-ink"
            style={{ boxShadow: 'var(--shadow-overlay)' }}
          >
            <div className="mx-auto mb-3 flex justify-center">
              <InlayFlower tone="lapis" size={24} />
            </div>

            <h2 id="updating-dialog-title" className="pk-display text-[28px] font-bold text-ink m-0">
              {updateProgress === 100 ? 'Restarting Dhikrly' : 'Updating Dhikrly'}
            </h2>
            <p className="mt-1 text-[14px] text-ink-subtle">
              {updateStepText}
            </p>

            <div className="mt-5 space-y-2">
              <div className="flex items-center justify-between text-[13px] font-medium">
                <span className="text-ink-subtle">Progress</span>
                <span className="text-lapis font-semibold">{updateProgress}%</span>
              </div>
              <div className="h-2 w-full bg-vein">
                <div
                  className="h-full bg-lapis transition-all duration-300 ease-out"
                  style={{ width: `${updateProgress}%` }}
                />
              </div>
            </div>

            <p className="mt-4 text-[13px] text-ink-subtle">
              Updating offline caches. Please wait.
            </p>
          </div>
        </div>
      )}

      {/* ── Changelog Dialog ── */}
      {showModal && (
        <div
          className="fixed inset-0 z-[9995] flex items-end justify-center p-4 sm:items-center bg-[rgba(29,28,26,0.56)]"
          onClick={(e) => e.target === e.currentTarget && setShowModal(false)}
          role="dialog"
          aria-modal="true"
          aria-label="What is new in Dhikrly"
          data-theme={dark ? 'onyx' : 'marble'}
        >
          <div
            className="pk-frame pk-frame--raised w-full max-w-md p-0 text-ink"
            style={{ boxShadow: 'var(--shadow-overlay)' }}
          >
            <div className="flex items-center justify-between border-b border-vein px-[var(--space-6)] py-[var(--space-4)]">
              <div>
                <h2 className="pk-display text-[26px] font-bold text-ink m-0">
                  What’s new in Dhikrly
                </h2>
                <p className="mt-0.5 text-[13px] text-ink-subtle">
                  {releases.length} {releases.length === 1 ? 'update' : 'updates'} available
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                aria-label="Close changelog"
                className="grid min-h-[var(--tap-min)] min-w-[var(--tap-min)] place-items-center text-frame hover:text-lapis cursor-pointer"
              >
                <CloseOutlineIcon />
              </button>
            </div>

            <div className="max-h-[58vh] overflow-y-auto px-[var(--space-6)] py-[var(--space-4)]">
              {releases.map((release, i) => (
                <ReleaseEntry key={release.version} release={release} dark={dark} isLatest={i === 0} />
              ))}
            </div>

            <div className="flex gap-[var(--space-3)] border-t border-vein px-[var(--space-6)] py-[var(--space-4)]">
              <button
                type="button"
                onClick={() => {
                  setShowModal(false);
                  dismissUpdate();
                }}
                className="pk-btn pk-btn--outline flex-1"
              >
                Later
              </button>
              <button
                type="button"
                onClick={handleStartUpdate}
                className="pk-btn pk-btn--primary flex-1"
              >
                Update now
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/* ── Single release entry ── */
export function ReleaseEntry({
  release,
  dark,
  isLatest,
}: {
  release: Release;
  dark: boolean;
  isLatest: boolean;
}) {
  const sectionTitle = 'text-[13px] font-semibold mb-2 mt-3';
  const item = 'flex items-start gap-2 text-[14px] mb-1.5 leading-snug text-ink-muted';

  const added = release.added ?? [];
  const improved = release.improved ?? [];
  const removed = release.removed ?? [];

  return (
    <div className={`mb-5 pb-4 border-b border-vein last:border-b-0 ${isLatest ? '' : 'opacity-75'}`} data-theme={dark ? 'onyx' : 'marble'}>
      <div className="mb-2 flex items-center gap-2.5">
        <span className={isLatest ? 'pk-badge pk-badge--count' : 'pk-badge pk-badge--later'}>
          v{release.version}
        </span>
        {isLatest && <span className="pk-badge pk-badge--prayed">Latest</span>}
        <span className="text-[13px] text-ink-subtle ml-auto">
          {release.date}
        </span>
      </div>

      <p className="mb-3 pk-display text-[20px] font-bold text-ink">
        {release.title}
      </p>

      {added.length > 0 && (
        <>
          <p className={`${sectionTitle} text-malachite`}>Added</p>
          {added.map((line, i) => (
            <p key={i} className={item}>
              <span className="pk-dot pk-dot--prayed mt-1.5 !w-2 !h-2 !border-malachite !bg-malachite" aria-hidden="true" />
              <span>{line}</span>
            </p>
          ))}
        </>
      )}

      {improved.length > 0 && (
        <>
          <p className={`${sectionTitle} text-lapis`}>Improved</p>
          {improved.map((line, i) => (
            <p key={i} className={item}>
              <span className="pk-dot pk-dot--next mt-1.5 !w-2 !h-2" aria-hidden="true" />
              <span>{line}</span>
            </p>
          ))}
        </>
      )}

      {removed.length > 0 && (
        <>
          <p className={`${sectionTitle} text-carnelian`}>Removed</p>
          {removed.map((line, i) => (
            <p key={i} className={item}>
              <span className="pk-dot mt-1.5 !w-2 !h-2 !border-carnelian" aria-hidden="true" />
              <span>{line}</span>
            </p>
          ))}
        </>
      )}
    </div>
  );
}
