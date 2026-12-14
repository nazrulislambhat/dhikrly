'use client';

import { useEffect } from 'react';
import { RotateCcw, Home, RotateCw } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[Dhikrly Global Error]', error);
  }, [error]);

  return (
    <html lang="en">
      <body className="min-h-screen bg-[#FBF8F1] text-[#0F1C19] flex items-center justify-center p-4 font-sans antialiased">
        <div className="w-full max-w-lg rounded-3xl border border-amber-500/30 bg-white p-6 sm:p-8 shadow-2xl text-center space-y-6">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-amber-500/10 border border-amber-500/20 text-amber-600">
            <RotateCw className="h-8 w-8" />
          </div>

          <div className="space-y-2">
            <p className="font-display text-2xl text-amber-800">
              حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ
            </p>
            <p className="text-xs text-stone-500 italic">
              “Allah is sufficient for us, and He is an excellent Trustee.” (Surah Ali ‘Imran 3:173)
            </p>
          </div>

          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-stone-900">
              Application Error
            </h1>
            <p className="text-xs sm:text-sm text-stone-600 max-w-md mx-auto leading-relaxed">
              Dhikrly encountered a critical layout error. Your local records remain safely stored on your device.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => reset()}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-800 hover:bg-emerald-700 text-white px-5 py-3 text-xs font-bold transition-all shadow-md"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Restart App</span>
            </button>

            <button
              type="button"
              onClick={() => {
                window.location.href = '/';
              }}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl border border-stone-300 hover:bg-black/5 px-5 py-3 text-xs font-semibold text-stone-700 transition-all"
            >
              <Home className="h-3.5 w-3.5" />
              <span>Return Home</span>
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}

