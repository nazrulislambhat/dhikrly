'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { RotateCcw, Home, AlertTriangle } from 'lucide-react';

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
    <div className="min-h-screen bg-[#FBF8F1] dark:bg-[#06201C] text-[#0F1C19] dark:text-[#F7F2E8] flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-3xl border border-amber-500/30 bg-white dark:bg-[#0B2E28] p-6 sm:p-8 shadow-2xl text-center space-y-6">
        {/* Islamic Arch Decoration */}
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400">
          <AlertTriangle className="h-8 w-8" />
        </div>

        {/* Spiritual Comfort */}
        <div className="space-y-2">
          <p className="font-arabic text-2xl text-amber-700 dark:text-amber-300">
            حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ
          </p>
          <p className="text-xs text-stone-500 dark:text-stone-400 italic">
            “Allah is sufficient for us, and He is an excellent Trustee.” (Surah Ali ‘Imran 3:173)
          </p>
        </div>

        <div className="space-y-1">
          <h1 className="font-display text-[28px] font-bold leading-tight tracking-[-0.02em] text-ink sm:text-[34px]">
            A fleeting interruption occurred
          </h1>
          <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 max-w-md mx-auto leading-relaxed">
            Your sacred space experienced an unexpected hiccup. Your saved streaks, bookmarks, and local data remain safe.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-800 hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white px-5 py-3 text-xs font-bold transition-all shadow-md active:scale-95"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Try Again</span>
          </button>

          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl border border-stone-300 dark:border-stone-700 hover:bg-black/5 dark:hover:bg-white/5 px-5 py-3 text-xs font-semibold text-stone-700 dark:text-stone-200 transition-all no-underline"
          >
            <Home className="h-3.5 w-3.5" />
            <span>Return to Sanctuary</span>
          </Link>
        </div>

        {error?.digest && (
          <p className="text-[10px] text-stone-400 tabular-nums">
            Error digest: {error.digest}
          </p>
        )}
      </div>
    </div>
  );
}

