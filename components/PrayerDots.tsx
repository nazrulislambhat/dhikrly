import { DIAL_PRAYERS } from '@/lib/prayerDial';

interface PrayerDotsProps {
  /** Which of the five prayers are logged. */
  logged: Partial<Record<string, boolean>>;
  /** The prayer due next, ringed in gold. Leave out for past days. */
  next?: string;
  /** Read out instead of the dots. */
  label: string;
}

/**
 * Dhikrly's signature: the day's five prayers as five dots, filled once
 * logged. Used wherever a day's farḍ is summarised.
 */
export default function PrayerDots({ logged, next, label }: PrayerDotsProps) {
  return (
    <span role="img" aria-label={label} className="flex gap-1.5">
      {DIAL_PRAYERS.map((p) => (
        <span
          key={p}
          className={`h-2.5 w-2.5 rounded-full ${
            logged[p]
              ? 'bg-[var(--color-accent)]'
              : p === next
                ? 'border-2 border-[var(--dhikrly-color-prayer-now)]'
                : 'border-2 border-[var(--color-border-emphasized)]'
          }`}
        />
      ))}
    </span>
  );
}
