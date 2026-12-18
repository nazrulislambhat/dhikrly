import type { ReactNode } from 'react';
import { DhikrlyIcon, type DhikrlyIconName } from '@/components/icons/DhikrlyIcon';

/** Heading for one group of settings: its icon, its name and what it changes. */
export function SettingsHead({
  id,
  icon,
  title,
  description,
  action,
}: {
  id: string;
  icon: DhikrlyIconName;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-3 flex items-start gap-3.5">
      <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-[13px] bg-bg text-tint shadow-[0_1px_2px_rgba(10,12,18,0.06)]">
        <DhikrlyIcon name={icon} size={23} />
      </span>
      <div className="min-w-0 flex-1 pt-0.5">
        <h2 id={id} className="text-[18px] font-bold leading-tight tracking-[-0.015em] text-ink">
          {title}
        </h2>
        <p className="mt-0.5 text-[14px] leading-snug text-ink-2">{description}</p>
      </div>
      {action && <div className="shrink-0 pt-1 text-[14px] font-semibold text-tint">{action}</div>}
    </div>
  );
}
