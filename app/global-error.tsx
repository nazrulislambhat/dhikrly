'use client';

import { useEffect } from 'react';

/*
 * Shown when the root layout itself fails, so the app's stylesheet and fonts
 * may be missing. The Swiss token values are repeated here on purpose.
 */
const CSS = `
:root{--bg:#fff;--ink:#121a2b;--ink-2:#5f6777;--tint:#2b3fd6;--on-tint:#fff;--tint-soft:#eef0fd}
@media (prefers-color-scheme:dark){:root{--bg:#0e1116;--ink:#eef0f5;--ink-2:#9aa1b1;--tint:#8291ff;--on-tint:#0e1116;--tint-soft:#1d2350}}
*{box-sizing:border-box}
body{margin:0;min-height:100dvh;display:flex;align-items:center;background:var(--bg);color:var(--ink);font-family:Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased}
.w{width:100%;max-width:560px;margin:0 auto;padding:48px 20px}
h1{margin:0;font-size:34px;line-height:1.08;font-weight:800;letter-spacing:-.035em}
p{margin:12px 0 0;font-size:17px;line-height:1.55;color:var(--ink-2)}
.b{display:flex;flex-wrap:wrap;gap:10px;margin-top:24px}
button{height:56px;padding:0 24px;border:0;border-radius:14px;font-family:inherit;font-size:17px;font-weight:600;cursor:pointer}
.p{background:var(--tint);color:var(--on-tint)}.s{background:var(--tint-soft);color:var(--tint)}
`;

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
      <head>
        <title>Dhikrly couldn’t start</title>
        <style>{CSS}</style>
      </head>
      <body>
        <main className="w">
          <h1>Dhikrly couldn’t start.</h1>
          <p>Your prayers, bookmarks and settings are safe on this device. Restarting usually fixes it.</p>
          <div className="b">
            <button type="button" className="p" onClick={() => reset()}>
              Restart Dhikrly
            </button>
            <button
              type="button"
              className="s"
              onClick={() => {
                window.location.href = '/today';
              }}
            >
              Go to Today
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
