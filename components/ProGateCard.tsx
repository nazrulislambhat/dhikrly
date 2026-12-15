'use client';

import { openProModal } from '@/hooks/usePro';
import { InlayFlower } from '@/components/parchinkari/Ornaments';

export interface ProGateCardProps {
  title: string;
  subtitle?: string;
  description?: string;
  highlights?: string[];
  badge?: string;
  quote?: {
    arabic?: string;
    text: string;
    source: string;
  };
  className?: string;
}

export default function ProGateCard({
  title,
  subtitle = 'Dhikrly Khidmah Sanctuary Feature',
  description,
  highlights = [
    'Unlimited cross-device cloud synchronization',
    'Comprehensive spiritual analytics & habit tracking',
    'AI Quran recitation voice coaching & Hifdh mist mode',
    '100% Free Waqf for the Ummah · Zero Ads · Zero Paywalls',
  ],
  badge = '100% Free Waqf',
  quote,
  className = '',
}: ProGateCardProps) {
  return (
    <div className={`pk-frame pk-frame--raised text-ink ${className}`}>
      <div className="flex flex-col items-center text-center max-w-xl mx-auto space-y-4">
        <span className="pk-badge pk-badge--next">{badge}</span>

        <div className="space-y-1">
          <h3 className="pk-heading text-ink m-0">{title}</h3>
          <p className="text-[13px] font-medium text-ink-subtle m-0">{subtitle}</p>
        </div>

        {description && (
          <p className="text-[15px] text-ink-muted leading-relaxed m-0">{description}</p>
        )}

        {highlights.length > 0 && (
          <div className="w-full text-left border-t border-b border-vein py-[var(--space-4)] my-2">
            <span className="block text-[13px] font-medium text-ink-subtle mb-2">
              Included free in Dhikrly:
            </span>
            <div>
              {highlights.map((h, i) => (
                <div key={i} className="pk-row">
                  <InlayFlower tone={i % 2 === 0 ? 'lapis' : 'carnelian'} size={16} />
                  <span className="pk-row__main text-[15px] text-ink">{h}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {quote && (
          <div className="w-full border border-vein bg-bg-panel p-4 text-center">
            {quote.arabic && (
              <p className="pk-ar text-[24px] text-ink mb-1" dir="rtl" lang="ar">
                {quote.arabic}
              </p>
            )}
            <p className="font-display italic text-[19px] text-ink-muted m-0">
              “{quote.text}”
            </p>
            <span className="block text-[13px] text-ink-subtle mt-1">
              {quote.source}
            </span>
          </div>
        )}

        <div className="pt-2">
          <button
            type="button"
            onClick={openProModal}
            className="pk-btn pk-btn--primary"
          >
            Feature Unlocked · Enjoy Dhikrly
          </button>
        </div>

        <p className="text-[13px] text-ink-subtle m-0">
          All features 100% free · Zero ads · Zero subscriptions
        </p>
      </div>
    </div>
  );
}
