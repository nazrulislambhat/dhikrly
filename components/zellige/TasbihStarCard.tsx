'use client';

import { RotateCcw } from 'lucide-react';
import { KhatamStar } from '@/components/zellige/KhatamStar';

interface TasbihStarCardProps {
  count: number;
  target: number;
  arabic: string;
  transliteration: string;
  meaning?: string;
  helperText?: string;
  onTap: () => void;
  onReset?: () => void;
  controlsSlot?: React.ReactNode;
}

export function TasbihStarCard({
  count,
  target,
  arabic,
  transliteration,
  meaning,
  helperText = 'Tap the star or press space to count.',
  onTap,
  onReset,
  controlsSlot,
}: TasbihStarCardProps) {
  const showRing = target > 0 && target <= 100;
  const ringCount = showRing ? target : 0;
  const containerSize = 276;
  const starSize = 212;
  const center = containerSize / 2;
  const diamondSize = 9;
  const ringRadius = center - 10;
  const progressPct = target > 0 ? Math.min(100, Math.round((count / target) * 100)) : 0;

  return (
    <div className="z-pattern-soft rounded-[22px] p-[var(--space-6)] text-white flex flex-col lg:flex-row items-center gap-[var(--space-6)]">
      {/* Interactive Star + Diamond Ring */}
      <div className="flex flex-col items-center shrink-0">
        <div
          className="relative flex items-center justify-center select-none"
          style={{ width: containerSize, height: containerSize }}
        >
          {showRing &&
            Array.from({ length: ringCount }, (_, i) => {
              const angle = -Math.PI / 2 + (i / ringCount) * Math.PI * 2;
              const left = center + ringRadius * Math.cos(angle) - diamondSize / 2;
              const top = center + ringRadius * Math.sin(angle) - diamondSize / 2;
              const lit = i < count;
              return (
                <i
                  key={i}
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left,
                    top,
                    width: diamondSize,
                    height: diamondSize,
                    borderRadius: 2,
                    transform: 'rotate(45deg)',
                    background: lit ? 'var(--saffron)' : 'rgba(255, 255, 255, 0.28)',
                  }}
                />
              );
            })}

          <button
            type="button"
            onClick={onTap}
            aria-label={`Count, ${count} of ${target}`}
            className="relative grid place-items-center border-0 bg-transparent p-0 cursor-pointer active:scale-[0.97] transition-transform rounded-pill"
            style={{ width: starSize, height: starSize }}
          >
            <KhatamStar
              size={starSize}
              fill="var(--cobalt)"
              stroke="var(--cobalt-deep)"
              strokeWidth={6}
            >
              <span className="block text-[var(--on-cobalt)]">
                <span className="font-display text-[68px] leading-none font-bold block z-num">
                  {count}
                </span>
                <span className="text-[14px] font-medium block mt-1 opacity-90 z-num">
                  of {target}
                </span>
              </span>
            </KhatamStar>
          </button>
        </div>

        {!showRing && target > 0 && (
          <div className="w-56 mt-3 space-y-1">
            <div className="z-bar !bg-white/20">
              <i style={{ width: `${progressPct}%`, background: 'var(--saffron)' }} />
            </div>
            <div className="text-center text-[12px] text-white/80 z-num">
              {count} of {target}
            </div>
          </div>
        )}
      </div>

      {/* Companion Copy + Optional Controls */}
      <div className="flex-1 min-w-0 text-center lg:text-left space-y-3">
        <p
          className="arabic-ui text-white m-0"
          dir="rtl"
          lang="ar"
          translate="no"
        >
          {arabic}
        </p>

        <div>
          <h3 className="font-display text-[24px] leading-[1.2] font-semibold text-white m-0">
            {transliteration}
          </h3>
          {meaning && (
            <p className="text-[14px] text-white/85 mt-1 mb-0">{meaning}</p>
          )}
        </div>

        <p className="text-[14px] text-white/75 m-0">{helperText}</p>

        <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2.5 pt-1">
          {controlsSlot}
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              aria-label="Reset counter"
              title="Reset to 0"
              className="z-btn !min-h-[44px] !px-4 bg-white/15 text-white hover:bg-white/25 text-[14px]"
            >
              <RotateCcw className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
