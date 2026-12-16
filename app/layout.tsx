import type { Metadata, Viewport } from 'next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import ScrollRevealProvider from '@/components/ScrollRevealProvider';
import OfflineSyncNotifier from '@/components/OfflineSyncNotifier';
import HardenedLockEnforcer from '@/components/HardenedLockEnforcer';
import ThemeSync from '@/components/ThemeSync';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://dhikrly.com'),
  title: "Dhikrly — Adhkār, Qur’an & Ṣalāh",
  description:
    'Read and listen to the Quran, track daily remembrances and supplications, and keep a record of your prayers.',
  manifest: '/manifest.json',
  icons: {
    icon: [
      { url: '/assets/favicon/favicon.svg', type: 'image/svg+xml' },
      { url: '/assets/favicon/favicon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/assets/favicon/favicon-16.png', sizes: '16x16', type: 'image/png' },
      { url: '/assets/favicon/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/assets/favicon/favicon.ico', sizes: 'any' },
    ],
    apple: [
      { url: '/assets/favicon/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
    shortcut: ['/assets/favicon/favicon.ico'],
  },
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
    images: [
      {
        url: '/assets/social/dhikrly-parchinkari-link-preview-og-1200x630.png',
        width: 1200,
        height: 630,
        alt: 'Dhikrly — Set each prayer like a stone in marble',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: "Dhikrly — Adhkār, Qur’an & Ṣalāh",
    description:
      'Read and listen to the Quran, track daily remembrances and supplications, and keep a record of your prayers.',
    images: ['/assets/social/dhikrly-parchinkari-link-preview-og-1200x630.png'],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f4f4f1' },
    { media: '(prefers-color-scheme: dark)', color: '#1d1c1a' },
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
    <html lang="en" data-theme="marble" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/assets/favicon/favicon.ico" sizes="any" />
        <link rel="icon" href="/assets/favicon/favicon.svg" type="image/svg+xml" />
        <link rel="icon" type="image/png" sizes="32x32" href="/assets/favicon/favicon-32.png" />
        <link rel="icon" type="image/png" sizes="16x16" href="/assets/favicon/favicon-16.png" />
        <link rel="apple-touch-icon" sizes="180x180" href="/assets/favicon/apple-touch-icon.png" />
        <link rel="mask-icon" href="/assets/favicon/safari-pinned-tab.svg" color="#2b2a28" />
        <meta name="msapplication-TileColor" content="#2b2a28" />
        <meta name="msapplication-config" content="/assets/favicon/browserconfig.xml" />

        {/* Chrome & Android browser address bar & status bar theme color */}
        <meta name="theme-color" content="#f4f4f1" media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content="#1d1c1a" media="(prefers-color-scheme: dark)" />
        <meta name="theme-color" content="#f4f4f1" />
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
            __html: `(function(){try{var s=JSON.parse(localStorage.getItem('duas_settings_v3')||'{}');var isD=!!s.dark;var root=document.documentElement;root.dataset.theme=isD?'onyx':'marble';root.classList.toggle('dark',isD);root.style.colorScheme=isD?'dark':'light';var m=document.querySelectorAll('meta[name="theme-color"]');m.forEach(function(el){el.setAttribute('content',isD?'#1d1c1a':'#f4f4f1');});}catch(e){}})();`,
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
