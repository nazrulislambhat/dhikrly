'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  JUMUAH_SUNNAH_ITEMS,
  getJumuahState,
  isJumuahTimeWindow,
  saveJumuahState,
  type JumuahState,
} from '@/lib/jumuah';
import { InlayFlower } from '@/components/parchinkari/Ornaments';
import { CheckOutlineIcon } from '@/components/parchinkari/Icons';

interface JumuahBannerProps {
  dark: boolean;
  dhuhrTime?: string | Date;
  maghribTime?: string | Date;
  asrTime?: string | Date;
}

function formatTimeString(val?: string | Date, fallback = '--:--'): string {
  if (!val) return fallback;
  if (val instanceof Date) {
    return val.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return String(val);
}

export default function JumuahBanner({
  dark,
  dhuhrTime,
  maghribTime,
  asrTime,
}: JumuahBannerProps) {
  const formattedDhuhr = formatTimeString(dhuhrTime, '12:30');
  const formattedMaghrib = formatTimeString(maghribTime, '18:15');
  const formattedAsr = formatTimeString(asrTime, '15:45');
  const [mounted, setMounted] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [forcePreview, setForcePreview] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const windowInfo = useMemo(() => isJumuahTimeWindow(now), [now]);
  const isJumuahActive = windowInfo.isJumuah || forcePreview;
  const fridayKey = windowInfo.fridayDateStr;

  const [state, setState] = useState<JumuahState>({
    completedSunnahs: {},
    salawatCount: 0,
    kahfRead: false,
  });

  useEffect(() => {
    queueMicrotask(() => {
      setMounted(true);
      setState(getJumuahState(fridayKey));
    });
  }, [fridayKey]);

  useEffect(() => {
    const handleUpdate = () => setState(getJumuahState(fridayKey));
    window.addEventListener('dhikrly:jumuah-updated', handleUpdate);
    return () => window.removeEventListener('dhikrly:jumuah-updated', handleUpdate);
  }, [fridayKey]);

  const toggleSunnah = (id: string) => {
    const nextState: JumuahState = {
      ...state,
      completedSunnahs: {
        ...state.completedSunnahs,
        [id]: !state.completedSunnahs[id],
      },
    };
    if (id === 'surah_kahf') {
      nextState.kahfRead = !state.completedSunnahs.surah_kahf;
    }
    setState(nextState);
    saveJumuahState(fridayKey, nextState);
  };

  const incrementSalawat = (amount = 1) => {
    const nextState: JumuahState = {
      ...state,
      salawatCount: Math.max(0, state.salawatCount + amount),
    };
    setState(nextState);
    saveJumuahState(fridayKey, nextState);
  };

  const resetSalawat = () => {
    const nextState: JumuahState = {
      ...state,
      salawatCount: 0,
    };
    setState(nextState);
    saveJumuahState(fridayKey, nextState);
  };

  const completedCount = useMemo(() => {
    return Object.values(state.completedSunnahs).filter(Boolean).length;
  }, [state.completedSunnahs]);

  const totalSunnahs = JUMUAH_SUNNAH_ITEMS.length;

  if (!mounted) {
    return null;
  }

  if (!isJumuahActive) {
    return (
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setForcePreview(true)}
          className="pk-btn pk-btn--outline !py-1.5 !px-3.5 text-[13px]"
        >
          Preview Jumuʿah
        </button>
      </div>
    );
  }

  return (
    <section
      aria-label="Jumu'ah Mode"
      data-theme={dark ? 'onyx' : 'marble'}
      className="border-[1.5px] border-frame bg-bg-panel p-[var(--space-5)] md:p-[var(--space-6)] text-ink"
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-[var(--space-4)] border-b border-vein">
        <div>
          <span className="pk-badge pk-badge--next mb-2">
            {windowInfo.isEve ? 'Jumuʿah eve' : 'Blessed Friday'}
          </span>
          <h2 className="pk-heading text-ink m-0">Jumuʿah Mubarak</h2>
          <p className="mt-1.5 text-[14px] text-ink-muted max-w-xl leading-relaxed m-0">
            Fulfil Friday Sunan, read Sūrat al-Kahf, and turn to duʿā before Maghrib.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link href="/quran" className="pk-btn pk-btn--solid !py-2 !px-4 text-[14px] no-underline">
            Read Sūrat al-Kahf
          </Link>
          {forcePreview && (
            <button
              type="button"
              onClick={() => setForcePreview(false)}
              className="pk-btn pk-btn--outline !py-2 !px-3.5 text-[13px]"
            >
              Close preview
            </button>
          )}
        </div>
      </div>

      {/* Friday Summary Stats */}
      <div className="mt-[var(--space-4)] grid grid-cols-1 sm:grid-cols-3 border-b border-vein pb-[var(--space-4)]">
        <div className="pk-stat !px-0 sm:!pr-[var(--space-4)]">
          <div className="pk-stat__label">Khutbah &amp; prayer</div>
          <div className="pk-stat__value text-[24px]">~{formattedDhuhr}</div>
        </div>

        <div className="pk-stat !px-0 sm:!px-[var(--space-4)] border-t border-rule pt-3 mt-3 sm:mt-0 sm:pt-0 sm:border-t-0 sm:border-l">
          <div className="pk-stat__label">Hour of response</div>
          <div className="pk-stat__value text-[24px] text-lapis">
            {formattedAsr} – {formattedMaghrib}
          </div>
        </div>

        <div className="pk-stat !px-0 sm:!pl-[var(--space-4)] border-t border-rule pt-3 mt-3 sm:mt-0 sm:pt-0 sm:border-t-0 sm:border-l">
          <div className="flex items-center justify-between gap-2">
            <span className="pk-stat__label">Ṣalawāt</span>
            <span className="text-[13px] font-semibold text-ink-subtle">
              {state.salawatCount} of 100
            </span>
          </div>
          <div className="mt-2 flex items-center gap-2">
            <button
              type="button"
              onClick={() => incrementSalawat(1)}
              className="pk-btn pk-btn--outline !min-h-[var(--tap-min)] !py-1.5 !px-3 text-[13px] flex-1"
            >
              +1
            </button>
            <button
              type="button"
              onClick={() => incrementSalawat(10)}
              className="pk-btn pk-btn--outline !min-h-[var(--tap-min)] !py-1.5 !px-3 text-[13px]"
            >
              +10
            </button>
            <button
              type="button"
              onClick={resetSalawat}
              className="pk-btn pk-btn--quiet !min-h-[var(--tap-min)] !py-1.5 text-[13px]"
            >
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* Sunan Checklist */}
      <div className="mt-[var(--space-4)]">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[14px]">
          <span className="font-medium text-ink">
            Friday Sunan · {completedCount} of {totalSunnahs} kept
          </span>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="pk-btn pk-btn--quiet !min-h-[var(--tap-min)] !py-0 text-[14px]"
          >
            {expanded ? 'Hide checklist' : 'Show checklist'}
          </button>
        </div>

        {expanded && (
          <div className="mt-3 border-t border-vein">
            {JUMUAH_SUNNAH_ITEMS.map((item, idx) => {
              const isDone = !!state.completedSunnahs[item.id];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleSunnah(item.id)}
                  className="pk-row w-full text-left bg-transparent border-x-0 border-t-0 cursor-pointer hover:bg-bg-raised px-2"
                >
                  <span
                    className={`grid h-5 w-5 shrink-0 place-items-center border ${
                      isDone
                        ? 'border-carnelian bg-carnelian text-white'
                        : 'border-frame bg-bg-raised text-transparent'
                    }`}
                    aria-hidden="true"
                  >
                    <CheckOutlineIcon className="h-3.5 w-3.5" />
                  </span>
                  <InlayFlower tone={idx % 2 === 0 ? 'lapis' : 'carnelian'} size={16} />
                  <div className="min-w-0 flex-1">
                    <span
                      className={`block text-[15px] ${
                        isDone ? 'text-carnelian font-semibold' : 'text-ink'
                      }`}
                    >
                      {item.title}
                    </span>
                    <span className="block text-[13px] text-ink-subtle">
                      {item.desc}
                    </span>
                  </div>
                  {item.arabicTitle && (
                    <span className="pk-ar text-[18px] text-ink-subtle shrink-0" lang="ar">
                      {item.arabicTitle}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
