import { APP_ORIGIN, SITE_ORIGIN } from '@/lib/hosts';

/**
 * Moves what this browser saved on dhikrly.com to app.dhikrly.com, once.
 * The app opens this page in a hidden frame (components/HandoffImport.tsx);
 * it posts dhikrly.com's storage to the app's origin and nowhere else. Only
 * the app's origin may frame it.
 */
export function GET() {
  if (!SITE_ORIGIN || !APP_ORIGIN) return new Response('Not found', { status: 404 });
  const target = JSON.stringify(APP_ORIGIN);
  const html = `<!doctype html><meta charset="utf-8"><title>Dhikrly</title><script>
(function () {
  if (window.parent === window) return;
  var data = {};
  try {
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (k !== null) data[k] = localStorage.getItem(k);
    }
  } catch (e) {}
  window.parent.postMessage({ type: 'dhikrly-handoff', v: 1, data: data }, ${target});
})();
</script>`;
  return new Response(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Security-Policy': `default-src 'none'; script-src 'unsafe-inline'; frame-ancestors ${APP_ORIGIN}`,
      'X-Robots-Tag': 'noindex',
    },
  });
}
