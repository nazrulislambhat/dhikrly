'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { RotateCcw, Home } from 'lucide-react';
import { KhatamStar } from '@/components/zellige/KhatamStar';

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
    <div className="min-h-screen bg-page text-ink flex items-center justify-center p-4">
      <div className="z-tile w-full max-w-lg p-6 sm:p-8 text-center space-y-6">
        <div className="mx-auto grid place-items-center">
          <KhatamStar state="missed" size={44} />
        </div>

        <div className="space-y-1.5">
          <p className="font-quran text-2xl text-ink" dir="rtl" lang="ar">
            حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ
          </p>
          <p className="text-xs text-ink-2">
            “Sufficient for us is Allah, and He is the best Disposer of affairs.” (Āl ‘Imrān 3:173)
          </p>
        </div>

        <div className="space-y-1.5">
          <h1 className="font-display text-2xl font-bold text-ink">
            Something went wrong
          </h1>
          <p className="text-sm text-ink-2 max-w-md mx-auto leading-relaxed">
            Your prayers, bookmarks, and settings remain safe on this device.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="z-pill z-pill-primary w-full sm:w-auto h-11 px-5 text-xs justify-center"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Try again</span>
          </button>

          <Link
            href="/"
            className="z-pill z-pill-ghost w-full sm:w-auto h-11 px-5 text-xs justify-center"
          >
            <Home className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Today</span>
          </Link>
        </div>

        {error?.digest && (
          <p className="text-[11px] text-ink-3 font-mono">
            Error digest: {error.digest}
          </p>
        )}
      </div>
    </div>
  );
}
