import type { Metadata, Viewport } from 'next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import ScrollRevealProvider from '@/components/ScrollRevealProvider';
import OfflineSyncNotifier from '@/components/OfflineSyncNotifier';
import HardenedLockEnforcer from '@/components/HardenedLockEnforcer';
import ThemeSync from '@/components/ThemeSync';
import './globals.css';

export const metadata: Metadata = {
  title: "Dhikrly — Adhkār, Qur’an & Ṣalāh",
  description:
    'Read and listen to the Quran, track daily remembrances and supplications, and keep a record of your prayers.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Dhikrly',
  },
  formatDetection: { telephone: false },
  openGraph: {
    type: 'website',
    title: "Dhikrly — Adhkār, Qur’an & Ṣalāh",
    description:
      'Read and listen to the Quran, track daily remembrances and supplications, and keep a record of your prayers.',
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#eef2fb' },
    { media: '(prefers-color-scheme: dark)', color: '#0b1633' },
  ],
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-theme="glaze" suppressHydrationWarning>
      <head>
        <link rel="apple-touch-icon" href="/icon-192.png" />
        <link rel="apple-touch-icon" sizes="152x152" href="/icon-192.png" />
        <link rel="apple-touch-icon" sizes="180x180" href="/icon-192.png" />
        <link rel="icon" type="image/png" sizes="32x32" href="/icon-192.png" />

        {/* Chrome & Android browser address bar & status bar theme color */}
        <meta name="theme-color" content="#eef2fb" media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content="#0b1633" media="(prefers-color-scheme: dark)" />
        <meta name="theme-color" content="#eef2fb" />
        <meta name="color-scheme" content="light dark" />

        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta
          name="apple-mobile-web-app-status-bar-style"
          content="black-translucent"
        />
        <meta name="apple-mobile-web-app-title" content="Dhikrly" />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var s=JSON.parse(localStorage.getItem('duas_settings_v3')||'{}');var isD=!!s.dark;var root=document.documentElement;root.dataset.theme=isD?'night':'glaze';root.classList.toggle('dark',isD);root.style.colorScheme=isD?'dark':'light';var m=document.querySelectorAll('meta[name="theme-color"]');m.forEach(function(el){el.setAttribute('content',isD?'#0b1633':'#eef2fb');});}catch(e){}})();`,
          }}
        />
      </head>
      <body suppressHydrationWarning>
        <ThemeSync />
        <ScrollRevealProvider />
        <OfflineSyncNotifier />
        <HardenedLockEnforcer />
        {children}
        <SpeedInsights />
      </body>
    </html>
  );
}
