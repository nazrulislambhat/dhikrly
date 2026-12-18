'use client';

interface SessionPillProps {
  label: string;
  dark: boolean;
}

const SESSION_CLASSES: Record<string, { dark: string; light: string }> = {
  Morning: {
    dark: 'bg-tint/10 text-tint',
    light: 'bg-tint-soft text-tint',
  },
  Evening: {
    dark: 'bg-tint/10 text-tint',
    light: 'bg-tint-soft text-tint',
  },
  'After Ṣalāh': {
    dark: 'bg-tint/10 text-tint',
    light: 'bg-tint-soft text-tint',
  },
  Anytime: {
    dark: 'bg-ink-3/10 text-ink-3',
    light: 'bg-alt text-ink-2',
  },
};

export default function SessionPill({ label, dark }: SessionPillProps) {
  const cls = SESSION_CLASSES[label] ?? SESSION_CLASSES['Anytime'];
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
        dark ? cls.dark : cls.light
      }`}
    >
      {label}
    </span>
  );
}
