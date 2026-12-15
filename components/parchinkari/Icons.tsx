'use client';

interface IconProps {
  className?: string;
}

const baseProps = {
  width: 20,
  height: 20,
  viewBox: '0 0 20 20',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'square' as const,
  strokeLinejoin: 'miter' as const,
  'aria-hidden': true as const,
};

export function SearchOutlineIcon({ className }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <circle cx="8.5" cy="8.5" r="5" />
      <path d="M12.5 12.5L17 17" />
    </svg>
  );
}

export function PlusOutlineIcon({ className }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M10 3.5V16.5M3.5 10H16.5" />
    </svg>
  );
}

export function CloseOutlineIcon({ className }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M4.5 4.5L15.5 15.5M15.5 4.5L4.5 15.5" />
    </svg>
  );
}

export function MoonOutlineIcon({ className }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M15.8 11.8A6.5 6.5 0 0 1 8.2 4.2a6.5 6.5 0 1 0 7.6 7.6Z" />
    </svg>
  );
}

export function SunOutlineIcon({ className }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <circle cx="10" cy="10" r="3.5" />
      <path d="M10 2.5V4M10 16V17.5M2.5 10H4M16 10H17.5M4.7 4.7L5.8 5.8M14.2 14.2L15.3 15.3M15.3 4.7L14.2 5.8M5.8 14.2L4.7 15.3" />
    </svg>
  );
}

export function SettingsOutlineIcon({ className }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <circle cx="10" cy="10" r="2.8" />
      <path d="M10 2.5V4.5M10 15.5V17.5M2.5 10H4.5M15.5 10H17.5M4.7 4.7L6.1 6.1M13.9 13.9L15.3 15.3M15.3 4.7L13.9 6.1M6.1 13.9L4.7 15.3" />
    </svg>
  );
}

export function GridOutlineIcon({ className }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <rect x="3" y="3" width="5.5" height="5.5" />
      <rect x="11.5" y="3" width="5.5" height="5.5" />
      <rect x="3" y="11.5" width="5.5" height="5.5" />
      <rect x="11.5" y="11.5" width="5.5" height="5.5" />
    </svg>
  );
}

export function CheckOutlineIcon({ className }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M4 10.5L8.2 14.5L16 5.5" />
    </svg>
  );
}
