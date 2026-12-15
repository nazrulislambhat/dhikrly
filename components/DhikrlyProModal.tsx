'use client';

import { useEffect } from 'react';
import { PRO_FEATURES } from '@/lib/proStorage';
import { InlayFlower } from '@/components/parchinkari/Ornaments';
import { CloseOutlineIcon } from '@/components/parchinkari/Icons';

interface DhikrlyProModalProps {
  dark: boolean;
  onClose: () => void;
  defaultPlan?: string;
  initialSessionId?: string;
}

export default function DhikrlyProModal({
  dark,
  onClose,
}: DhikrlyProModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="donations-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 overflow-y-auto bg-[rgba(29,28,26,0.58)]"
      data-theme={dark ? 'onyx' : 'marble'}
    >
      <div
        className="pk-frame pk-frame--raised relative w-full max-w-2xl max-h-[94vh] flex flex-col p-0 overflow-hidden min-w-0 bg-bg-raised text-ink"
        style={{ boxShadow: 'var(--shadow-overlay)' }}
      >
        {/* Header */}
        <div className="border-b border-vein bg-bg-panel px-[var(--space-6)] py-[var(--space-5)] shrink-0 relative">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="grid min-h-[var(--tap-min)] min-w-[var(--tap-min)] place-items-center absolute top-3 right-3 text-frame hover:text-lapis cursor-pointer"
          >
            <CloseOutlineIcon />
          </button>

          <span className="pk-badge pk-badge--prayed mb-2">100% Free Waqf</span>

          <h2 id="donations-modal-title" className="pk-heading text-ink pr-10 m-0">
            We Work On Donations
          </h2>
          <p className="mt-1.5 text-[15px] text-ink-muted max-w-xl leading-relaxed m-0">
            Dhikrly is free with no paywalls or ads. We pay out of pocket for infrastructure to keep it open.
          </p>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-[var(--space-6)] py-[var(--space-5)] space-y-6 min-w-0">
          <div className="border-[1.5px] border-frame bg-bg-panel p-[var(--space-5)] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="pk-display text-[22px] font-bold text-ink">
                We Are Paying Out of Pocket for Everything
              </span>
              <span className="pk-badge pk-badge--later">Community sustained</span>
            </div>

            <p className="text-[14px] text-ink-muted leading-relaxed m-0">
              Right now, we are paying out of our own pocket for everything: cloud hosting, database sync, Quran recitation tools, and audio streams.
            </p>

            <div className="border-t border-vein pt-3 space-y-2 text-[14px] text-ink-muted">
              <p className="font-semibold text-ink m-0">It Would Be Easier If You Donate</p>
              <p className="m-0 leading-relaxed">
                It would be so much easier if you donate. Every contribution helps cover monthly server and compute bills.
              </p>
              <p className="m-0 leading-relaxed">
                Your support directly prevents us from having to put up a subscription modal. Wait — if server bills outgrow what we can personally pay out of pocket in the future, we may be forced to introduce a subscription model.
              </p>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
              <a
                href="https://buymeacoffee.com/nazrulislambhat"
                target="_blank"
                rel="noopener noreferrer"
                className="pk-btn pk-btn--solid no-underline"
              >
                Support via Buy Me a Coffee
              </a>
              <span className="text-[13px] text-ink-subtle">
                Zero payment data stored by Dhikrly
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-[14px] font-medium text-ink-subtle m-0">
              Where donations go
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 border-t border-vein">
              {[
                {
                  title: 'AI Quran speech GPU inference',
                  desc: 'Recitation checking and Hifdh feedback.',
                },
                {
                  title: 'Cloud infrastructure',
                  desc: 'Prayer calculation and encrypted cross-device sync.',
                },
                {
                  title: 'Audio streaming CDN',
                  desc: 'High-bitrate Quran reciter streams.',
                },
                {
                  title: 'Zero ads guarantee',
                  desc: 'No third-party trackers or commercial ads.',
                },
              ].map((item, idx) => (
                <div
                  key={item.title}
                  className={`py-3 sm:px-3 border-b border-vein ${
                    idx % 2 === 1 ? 'sm:border-l sm:border-vein' : ''
                  }`}
                >
                  <p className="text-[15px] font-semibold text-ink m-0">{item.title}</p>
                  <p className="text-[13px] text-ink-subtle m-0 mt-0.5">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-vein pt-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-[14px] font-medium text-ink-subtle m-0">
                Currently 100% Free &amp; Unlocked For You
              </h4>
              <span className="text-[13px] font-semibold text-malachite">No paywall</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2">
              {PRO_FEATURES.map((feature, i) => (
                <div key={feature.id} className="pk-row !py-2.5">
                  <InlayFlower tone={i % 2 === 0 ? 'lapis' : 'carnelian'} size={16} />
                  <span className="pk-row__main text-[14px]">{feature.title}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-vein bg-bg-panel px-[var(--space-6)] py-[var(--space-4)] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shrink-0">
          <div>
            <p className="text-[14px] font-semibold text-ink m-0">
              Free for everyone · Sustained by donations
            </p>
            <p className="text-[13px] text-ink-subtle m-0">
              Help keep Dhikrly free without subscriptions.
            </p>
          </div>

          <div className="flex items-center gap-[var(--space-3)]">
            <a
              href="https://buymeacoffee.com/nazrulislambhat"
              target="_blank"
              rel="noopener noreferrer"
              className="pk-btn pk-btn--outline no-underline"
            >
              Donate
            </a>
            <button type="button" onClick={onClose} className="pk-btn pk-btn--primary">
              Continue
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
