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
      <body className="min-h-screen bg-bg-page text-ink flex items-center justify-center p-4 font-sans antialiased">
        <div className="pk-frame pk-frame--raised w-full max-w-lg p-6 sm:p-8 text-center space-y-6">
          <div className="mx-auto grid h-14 w-14 place-items-center border border-jasper bg-bg-panel text-jasper">
            <RotateCw className="h-7 w-7" />
          </div>

          <div className="space-y-2">
            <p className="pk-ar text-2xl text-ink" dir="rtl" lang="ar">
              حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ
            </p>
            <p className="text-xs text-ink-subtle italic">
              “Allāh is sufficient for us, and He is an excellent Trustee.” (Sūrah Āl ‘Imrān 3:173)
            </p>
          </div>

          <div className="space-y-1">
            <h1 className="pk-display text-xl sm:text-2xl font-normal tracking-tight text-ink">
              Application Error
            </h1>
            <p className="text-xs sm:text-sm text-ink-muted max-w-md mx-auto leading-relaxed">
              Dhikrly encountered a critical layout error. Your local records remain safely stored on your device.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => reset()}
              className="pk-btn pk-btn--primary w-full sm:w-auto !py-2.5 !px-5 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Restart App</span>
            </button>

            <button
              type="button"
              onClick={() => {
                window.location.href = '/';
              }}
              className="pk-btn pk-btn--outline w-full sm:w-auto !py-2.5 !px-5 text-xs"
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

