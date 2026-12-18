'use client';

import { useEffect } from 'react';
import { Button, ButtonLink } from '@/components/ui';

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[Dhikrly Client Error]', error);
  }, [error]);

  return (
    <main className="flex min-h-dvh items-center bg-bg text-ink">
      <div className="mx-auto w-full max-w-[560px] px-[var(--gutter)] py-12">
        <h1 className="text-[32px] font-extrabold leading-[1.08] tracking-[-0.035em] md:text-[40px]">
          This screen stopped working.
        </h1>
        <p className="mt-3 text-[17px] leading-relaxed text-ink-2">
          Your prayers, bookmarks and settings are safe on this device. Try again, and if it keeps
          happening, tell us what you were doing so we can fix it.
        </p>
        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <Button size="lg" onClick={() => reset()}>
            Try again
          </Button>
          <ButtonLink href="/today" variant="soft" size="lg">
            Go to Today
          </ButtonLink>
          <ButtonLink href="/contact" variant="quiet" size="lg">
            Report it
          </ButtonLink>
        </div>
        {error?.digest && (
          <p className="mt-8 text-[13px] text-ink-3">
            Reference for the report: <span className="tabular-nums">{error.digest}</span>
          </p>
        )}
      </div>
    </main>
  );
}
