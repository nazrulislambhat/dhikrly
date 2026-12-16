'use client';

import type { FormEvent } from 'react';
import { useTasbihCounter, type TasbihTarget } from '@/hooks/useTasbihCounter';
import { KhatamStar } from '@/components/zellige/KhatamStar';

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

  const handleCustomTarget = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = Number(new FormData(event.currentTarget).get('target'));
    if (Number.isInteger(value) && value > 0 && value <= MAX_CUSTOM_TARGET) {
      setTarget(value);
    }
  };

  return (
    <div className="mx-auto flex w-full flex-col items-center gap-5 z-tile p-5">
      <div className="flex w-full items-center justify-between">
        <h2 className="font-display text-base font-semibold text-ink">
          Tasbīḥ
        </h2>
        <span className="text-xs text-ink-3 tabular-nums">
          {rounds} {rounds === 1 ? 'set' : 'sets'} finished
        </span>
      </div>

      <div className="flex flex-wrap justify-center gap-1.5">
        {TARGETS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTarget(t)}
            aria-pressed={target === t}
            className={`z-chip ${target === t ? 'is-active' : ''}`}
          >
            {t}×
          </button>
        ))}
        <button
          type="button"
          onClick={() => setTarget(null)}
          aria-pressed={target === null}
          className={`z-chip ${target === null ? 'is-active' : ''}`}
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
          className="min-w-0 flex-1 rounded-[12px] border border-hairline bg-page px-3 py-2 text-xs text-ink placeholder:text-ink-3 outline-none focus:border-cobalt"
        />
        <button type="submit" className="z-pill z-pill-ghost h-9 px-3.5 text-xs shrink-0">
          Set target
        </button>
      </form>

      <div className="relative flex h-56 w-56 items-center justify-center">
        {/* 33 Rotated Saffron/Muted Diamonds */}
        <svg className="absolute inset-0 h-full w-full pointer-events-none" viewBox="0 0 200 200" aria-hidden="true">
          {Array.from({ length: totalBeads }, (_, i) => {
            const angle = -Math.PI / 2 + (2 * Math.PI * i) / totalBeads;
            const x = 100 + RADIUS * Math.cos(angle);
            const y = 100 + RADIUS * Math.sin(angle);
            const isFilled = i < countInCycle;
            return (
              <rect
                key={i}
                x={x - 3}
                y={y - 3}
                width={6}
                height={6}
                transform={`rotate(45 ${x} ${y})`}
                fill={isFilled || justCompleted ? 'var(--saffron)' : 'var(--cobalt-soft)'}
              />
            );
          })}
        </svg>

        <button
          type="button"
          onClick={increment}
          aria-label={`Count dhikr${target === null ? `, ${count}` : `, ${count} of ${target}`}`}
          className="transition-transform active:scale-95 cursor-pointer rounded-full"
        >
          <KhatamStar state="prayed" size={142}>
            <div className="flex flex-col items-center justify-center text-white select-none">
              <span className="font-display text-3xl font-bold tabular-nums leading-none">
                {count}
              </span>
              <span className="mt-1 text-[11px] font-medium text-white/80 tabular-nums">
                {target ? `of ${target}` : 'counts'}
              </span>
            </div>
          </KhatamStar>
        </button>
      </div>

      {storageError && (
        <p className="text-xs text-garnet">{storageError}</p>
      )}

      <div className="flex w-full items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={undo}
          disabled={!canUndo}
          className="z-pill z-pill-ghost h-9 px-4 text-xs disabled:opacity-35"
        >
          Undo
        </button>
        <button
          type="button"
          onClick={reset}
          className="z-pill z-pill-ghost h-9 px-4 text-xs"
        >
          Reset
        </button>
      </div>
    </div>
  );
}
