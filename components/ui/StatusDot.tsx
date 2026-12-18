import { cx } from './cx';

export type PrayerState = 'done' | 'next' | 'later' | 'missed';

const LABEL: Record<PrayerState, string> = { done: 'Prayed', next: 'Next', later: 'Later', missed: 'Missed' };

/** Prayer state as a circle: filled with a tick when prayed, ringed when next, empty when later, red ring when missed. */
export function StatusDot({ state, className }: { state: PrayerState; className?: string }) {
  if (state === 'done') {
    return (
      <span role="img" aria-label={LABEL[state]} className={cx('grid h-[22px] w-[22px] place-items-center rounded-full bg-tint', className)}>
        <svg width="12" height="10" viewBox="0 0 12 10" aria-hidden="true">
          <path d="M1.5 5.2l3 3 6-6.5" fill="none" stroke="var(--on-tint)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    );
  }
  if (state === 'next') {
    return (
      <span role="img" aria-label={LABEL[state]} className={cx('grid h-[22px] w-[22px] place-items-center rounded-full border-[2.5px] border-tint', className)}>
        <span className="h-2 w-2 rounded-full bg-tint" />
      </span>
    );
  }
  return (
    <span
      role="img"
      aria-label={LABEL[state]}
      className={cx('block h-[22px] w-[22px] rounded-full border-2', state === 'missed' ? 'border-danger' : 'border-ink-3', className)}
    />
  );
}
