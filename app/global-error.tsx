'use client';

import { useEffect } from 'react';
import { RotateCcw, Home } from 'lucide-react';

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
      <body className="min-h-screen bg-[#EEF2FB] text-[#0E1F4D] flex items-center justify-center p-4 font-sans antialiased">
        <div className="w-full max-w-lg rounded-[22px] border border-[#0E1F4D]/12 bg-white p-6 sm:p-8 text-center space-y-6">
          <div className="space-y-1.5">
            <p className="font-serif text-2xl text-[#0E1F4D]" dir="rtl" lang="ar">
              حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ
            </p>
            <p className="text-xs text-[#42527A]">
              “Sufficient for us is Allah, and He is the best Disposer of affairs.” (Āl ‘Imrān 3:173)
            </p>
          </div>

          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold tracking-tight text-[#0E1F4D]">
              Application error
            </h1>
            <p className="text-sm text-[#42527A] max-w-md mx-auto leading-relaxed">
              Your local records remain safely stored on your device.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => reset()}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#204BB3] hover:bg-[#193A8E] text-white px-5 py-3 text-xs font-semibold cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Restart app</span>
            </button>

            <button
              type="button"
              onClick={() => {
                window.location.href = '/';
              }}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full border border-[#0E1F4D]/15 bg-white hover:bg-[#EEF2FB] px-5 py-3 text-xs font-semibold text-[#0E1F4D] cursor-pointer"
            >
              <Home className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Return home</span>
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
