/**
 * Favourite: a bookmark with the Horizon half sun cut into its foot.
 * Outline when not kept, filled when kept.
 */
export function KeepIcon({ kept = false, size = 18, className = '' }: { kept?: boolean; size?: number; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" width={size} height={size} className={`shrink-0 ${className}`} fill="none">
      <path
        d="M5.5 2.75h9a1 1 0 0 1 1 1v13.1a.4.4 0 0 1-.64.32L10 13.5l-4.86 3.67a.4.4 0 0 1-.64-.32V3.75a1 1 0 0 1 1-1Z"
        fill={kept ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path d="M7.5 9a2.5 2.5 0 0 1 5 0Z" fill={kept ? 'var(--bg)' : 'currentColor'} />
    </svg>
  );
}
