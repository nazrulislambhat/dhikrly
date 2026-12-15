'use client';

interface SessionPillProps {
  label: string;
  dark: boolean;
}

export default function SessionPill({ label, dark }: SessionPillProps) {
  const variant =
    label === 'Morning'
      ? 'pk-badge--next'
      : label === 'Evening'
        ? 'pk-badge--prayed'
        : 'pk-badge--later';

  return (
    <span data-theme={dark ? 'onyx' : 'marble'} className={`pk-badge ${variant}`}>
      {label}
    </span>
  );
}
