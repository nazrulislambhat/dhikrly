'use client';

import { useEffect, useMemo, useState } from 'react';
import { BigNumber } from '@/components/ui';
import { Check } from '@/components/ui/Check';
import { StateIcon, type DhikrlyIconName } from '@/components/icons/DhikrlyIcon';
import { load, STORAGE_KEY } from '@/lib/storage';
import type { Dua } from '@/types';

export interface SetSummary {
  id: string;
  title: string;
  subtitle: string;
  items: Dua[];
  done: number;
  total: number;
}

const tileState = (s: SetSummary) => (s.done >= s.total && s.total > 0 ? 'done' : s.done > 0 ? 'next' : 'later');

/** The set that is open right now, with one action. */
export function NowPanel({
  set,
  when,
  allDone,
  onContinue,
}: {
  set: SetSummary | null;
  when: string;
  allDone: boolean;
  onContinue: () => void;
}) {
  if (!set || allDone) {
    return (
      <section className="tint-panel rounded-[22px] p-5 sm:p-7" aria-label="Today">
        <p className="text-[13px] font-semibold opacity-80">Today</p>
        <h2 className="mt-1 text-[24px] font-bold leading-tight">Every set is done</h2>
        <p className="mt-1 text-[14px] opacity-85">BārakAllāhu fīk. They open again tomorrow.</p>
      </section>
    );
  }
  const left = set.total - set.done;
  return (
    <section
      className="tint-panel grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-4 rounded-[22px] p-5 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:p-7"
      aria-label={`${set.title} adhkār, ${set.done} of ${set.total} done`}
    >
      <div className="min-w-0">
        <p className="text-[13px] font-semibold opacity-80">{when}</p>
        <h2 className="mt-1 text-[24px] font-bold leading-tight sm:text-[26px]">{set.title} adhkār</h2>
        <p className="mt-1 text-[14px] opacity-85">
          {left === 0 ? 'Done' : `${left} ${left === 1 ? 'reading' : 'readings'} left`}
        </p>
      </div>
      <BigNumber size={52} className="!text-[inherit]">
        {set.done}/{set.total}
      </BigNumber>
      <button type="button" onClick={onContinue} className="s-btn s-btn--secondary col-span-2 px-5 sm:col-span-1">
        {set.done === 0 ? 'Start' : 'Continue'}
      </button>
    </section>
  );
}

export function SetTile({ set, icon, onOpen }: { set: SetSummary; icon: DhikrlyIconName; onOpen: () => void }) {
  const pct = set.total > 0 ? Math.round((set.done / set.total) * 100) : 0;
  return (
    <button
      type="button"
      onClick={onOpen}
      className="z-tile row-press flex w-full flex-col gap-3 p-4 text-left"
      aria-label={`${set.title}, ${set.done} of ${set.total} done`}
    >
      <span className="flex w-full items-center gap-3">
        <StateIcon name={icon} state={tileState(set)} label={set.title} />
        <span className="min-w-0 flex-1">
          <span className="block text-[16px] font-semibold text-ink">{set.title}</span>
          <span className="block text-[13px] text-ink-2">{set.subtitle}</span>
        </span>
        <span className="tabular text-[14px] text-ink-2">
          {set.done}/{set.total}
        </span>
      </span>
      <span className="z-bar block w-full">
        <span style={{ width: `${pct}%` }} />
      </span>
    </button>
  );
}

/** The last 12 weeks of daily adhkār, one square a day, from what is stored on this device. */
export function WeeksStrip({ total, weeks = 12 }: { total: number; weeks?: number }) {
  const [version, setVersion] = useState(0);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    queueMicrotask(() => setMounted(true));
    const bump = () => setVersion((v) => v + 1);
    window.addEventListener('dhikrly:adhkar-updated', bump);
    return () => window.removeEventListener('dhikrly:adhkar-updated', bump);
  }, []);

  const cells = useMemo(() => {
    void version;
    const all = mounted ? load<Record<string, Record<string, boolean>>>(STORAGE_KEY, {}) : {};
    const end = new Date();
    // Finish on the coming Saturday so columns are whole weeks.
    end.setDate(end.getDate() + (6 - end.getDay()));
    const out: { key: string; ratio: number; future: boolean }[] = [];
    const today = new Date();
    for (let i = weeks * 7 - 1; i >= 0; i--) {
      const d = new Date(end);
      d.setDate(end.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const day = all[key] ?? {};
      const cnt = Object.values(day).filter(Boolean).length;
      out.push({ key, ratio: total > 0 ? Math.min(1, cnt / total) : 0, future: d > today });
    }
    return out;
  }, [mounted, total, weeks, version]);

  return (
    <div className="grid grid-flow-col grid-rows-7 justify-start gap-[3px]" role="img" aria-label={`Daily adhkār over the last ${weeks} weeks`}>
      {cells.map((c) => (
        <span
          key={c.key}
          className="h-[11px] w-[11px] rounded-[3px]"
          style={{
            background: c.future
              ? 'transparent'
              : c.ratio === 0
                ? 'var(--fill)'
                : `color-mix(in srgb, var(--tint) ${Math.round(25 + c.ratio * 75)}%, var(--fill))`,
          }}
        />
      ))}
    </div>
  );
}

/** One reading as a compact row: tick it, or open it to read. */
export function ReadingRow({
  dua,
  checked,
  onToggle,
  onRead,
  onDelete,
}: {
  dua: Dua;
  checked: boolean;
  onToggle: () => void;
  onRead: () => void;
  onDelete?: () => void;
}) {
  return (
    <li className="flex min-h-[60px] items-center gap-3 px-4 py-2.5">
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={checked}
        aria-label={checked ? `Mark ${dua.title} as not done` : `Mark ${dua.title} as done`}
        className="grid h-11 w-11 flex-none place-items-center -ml-2"
      >
        <Check checked={checked} size={24} />
      </button>
      <button type="button" onClick={onRead} className="min-w-0 flex-1 text-left">
        <span className={`block text-[15.5px] ${checked ? 'text-ink-3 line-through' : 'text-ink'}`}>{dua.title}</span>
        <span className="block text-[13px] text-ink-2">{dua.count}</span>
      </button>
      {onDelete && (
        <button type="button" onClick={onDelete} className="s-quiet text-[13px] text-ink-2">
          Remove
        </button>
      )}
      <button type="button" onClick={onRead} className="s-quiet min-h-11 text-[13px]">
        Read
      </button>
    </li>
  );
}
