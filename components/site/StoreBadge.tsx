/**
 * Our own store-style badge for the native apps that are on the way. Drawn for
 * Dhikrly: no Apple or Google marks, since neither store listing exists yet.
 */
export function StoreBadge({ platform, href = '#waitlist-section' }: { platform: 'iphone' | 'android'; href?: string }) {
  const name = platform === 'iphone' ? 'iPhone' : 'Android';
  return (
    <a
      href={href}
      aria-label={`${name} app coming soon. Join the waitlist`}
      className="inline-flex h-11 items-center gap-2.5 rounded-[12px] bg-ink pl-2.5 pr-4 text-bg no-underline"
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="6.5" y="2.75" width="11" height="18.5" rx="2.75" />
        {platform === 'iphone' ? (
          <path d="M10.5 5.5h3" />
        ) : (
          <>
            <circle cx="12" cy="5.6" r="0.5" fill="currentColor" />
            <path d="M10.25 18.5h3.5" />
          </>
        )}
      </svg>
      <span className="flex flex-col leading-none">
        <span className="text-[10.5px] font-medium opacity-80">Coming soon for</span>
        <span className="mt-0.5 text-[16px] font-bold tracking-[-0.01em]">{name}</span>
      </span>
    </a>
  );
}
