'use client';

import type { FormEvent } from 'react';
import { useTasbihCounter, type TasbihTarget } from '@/hooks/useTasbihCounter';

const TARGETS: TasbihTarget[] = [33, 99, 100, 1000];
const MAX_CUSTOM_TARGET = 100_000;
const RADIUS = 88;

export default function TasbihCounter() {
  const {
    count,
    target,
    rounds,
    justCompleted,
    canUndo,
    storageError,
    increment,
    undo,
    reset,
    setTarget,
  } = useTasbihCounter();

  const totalBeads = target && target <= 34 ? target : 33;
  const countInCycle =
    target && target > 34
      ? count === 0
        ? 0
        : ((count - 1) % 33) + 1
      : Math.min(count, totalBeads);
  const activeIndex = count > 0 ? (count - 1) % totalBeads : -1;

  const handleCustomTarget = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = Number(new FormData(event.currentTarget).get('target'));
    if (Number.isInteger(value) && value > 0 && value <= MAX_CUSTOM_TARGET) {
      setTarget(value);
    }
  };

  return (
    <div className="mx-auto flex w-full flex-col items-center gap-5 border border-frame bg-bg-raised p-5">
      <div className="flex w-full items-center justify-between">
        <h2 className="text-sm font-semibold text-ink">
          Tasbih Counter
        </h2>
        <span className="text-xs text-ink-muted">
          {rounds} {rounds === 1 ? 'round' : 'rounds'} completed
        </span>
      </div>

      <div className="flex flex-wrap justify-center gap-1.5">
        {TARGETS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTarget(t)}
            aria-pressed={target === t}
            className={`border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
              target === t
                ? 'border-lapis bg-lapis text-on-lapis'
                : 'border-rule bg-bg-panel text-ink-muted hover:text-ink'
            }`}
          >
            {t}×
          </button>
        ))}
        <button
          type="button"
          onClick={() => setTarget(null)}
          aria-pressed={target === null}
          className={`border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
            target === null
              ? 'border-lapis bg-lapis text-on-lapis'
              : 'border-rule bg-bg-panel text-ink-muted hover:text-ink'
          }`}
        >
          No target
        </button>
      </div>

      <form onSubmit={handleCustomTarget} className="flex w-full items-center gap-2">
        <label htmlFor="tasbih-target" className="sr-only">Custom target</label>
        <input
          id="tasbih-target"
          name="target"
          type="number"
          min={1}
          max={MAX_CUSTOM_TARGET}
          step={1}
          required
          placeholder="Custom target"
          className="min-w-0 flex-1 border-[1.5px] border-frame bg-bg-panel px-3 py-2 text-xs text-ink outline-none focus:border-lapis"
        />
        <button
          type="submit"
          className="pk-btn pk-btn--outline !min-h-0 !px-3 !py-2 text-xs shrink-0"
        >
          Set target
        </button>
      </form>

      <button
        type="button"
        onClick={increment}
        aria-label={`Count dhikr${target === null ? `, ${count}` : `, ${count} of ${target}`}`}
        className="relative flex h-48 w-48 sm:h-52 sm:w-52 select-none items-center justify-center rounded-full border border-frame bg-bg-panel text-ink transition-colors hover:border-lapis cursor-pointer"
      >
        <svg className="absolute inset-0 pointer-events-none" viewBox="0 0 200 200">
          <circle
            cx="100"
            cy="100"
            r={RADIUS}
            fill="none"
            strokeWidth="1.5"
            strokeDasharray="3 3"
            className="stroke-rule"
          />
          {Array.from({ length: totalBeads }, (_, i) => {
            const angle = -Math.PI / 2 + (2 * Math.PI * i) / totalBeads;
            const x = 100 + RADIUS * Math.cos(angle);
            const y = 100 + RADIUS * Math.sin(angle);
            const isFilled = i < countInCycle;
            const isActive = i === activeIndex;
            const isDivider = totalBeads === 33 && (i === 10 || i === 21);

            return (
              <g key={i}>
                {isActive && (
                  <circle
                    cx={x}
                    cy={y}
                    r="6.5"
                    fill="none"
                    stroke="var(--lapis)"
                    strokeWidth="1.5"
                    className="animate-ping"
                    opacity="0.6"
                  />
                )}
                {isDivider && (
                  <circle
                    cx={x}
                    cy={y}
                    r="5.5"
                    fill="none"
                    stroke="var(--jasper)"
                    strokeWidth="1.2"
                  />
                )}
                <circle
                  cx={x}
                  cy={y}
                  r={isActive ? 5 : isFilled ? 4 : 3}
                  className={`transition-all duration-150 ${
                    isFilled
                      ? 'fill-lapis stroke-lapis'
                      : 'fill-bg-raised stroke-rule'
                  }`}
                  strokeWidth="1"
                />
              </g>
            );
          })}
        </svg>

        <div className="flex flex-col items-center">
          <span className="pk-display text-3xl font-normal tabular-nums text-ink">{count}</span>
          <span className="mt-1 text-xs text-ink-subtle">
            {target === null ? 'count' : `of ${target}`}
          </span>
        </div>
      </button>

      <p
        className={`-mt-2 text-xs font-semibold text-lapis ${
          justCompleted ? 'visible' : 'invisible'
        }`}
        aria-live="polite"
      >
        Target reached — mā shā’a Allāh
      </p>

      <div className="flex items-center gap-5">
        <button
          type="button"
          onClick={undo}
          disabled={!canUndo}
          className="text-xs font-semibold text-ink-muted underline-offset-2 hover:underline disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
        >
          Undo last
        </button>
        <button
          type="button"
          onClick={reset}
          disabled={count === 0}
          className="text-xs font-semibold text-ink-muted underline-offset-2 hover:underline disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
        >
          Reset count
        </button>
      </div>
      {storageError && (
        <p role="alert" className="text-center text-xs text-carnelian">
          {storageError}
        </p>
      )}
    </div>
  );
}
