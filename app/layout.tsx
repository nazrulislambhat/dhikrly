import type { Metadata, Viewport } from 'next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import OfflineSyncNotifier from '@/components/OfflineSyncNotifier';
import ThemeSync from '@/components/ThemeSync';
import AppearanceSync from '@/components/AppearanceSync';
import DeviceSync from '@/components/DeviceSync';
import HandoffImport from '@/components/HandoffImport';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://dhikrly.com'),
  title: "Dhikrly — Adhkār, Qur’an & Ṣalāh",
  description:
    'Read and listen to the Quran, track daily remembrances and supplications, and keep a record of your prayers.',
  manifest: '/manifest.json',
  icons: {
    icon: [
      { url: '/favicon/favicon.ico', sizes: '48x48' },
      { url: '/favicon/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon/favicon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon/favicon-16.png', sizes: '16x16', type: 'image/png' },
    ],
    apple: [
      { url: '/favicon/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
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
        url: '/social/dhikrly-link-preview-og-1200x630.png',
        width: 1200,
        height: 630,
        alt: 'Dhikrly: prayer times, the Qur’an and adhkār in one app',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: "Dhikrly — Adhkār, Qur’an & Ṣalāh",
    description:
      'Read and listen to the Quran, track daily remembrances and supplications, and keep a record of your prayers.',
    images: ['/social/dhikrly-link-preview-og-1200x630.png'],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0e1116' },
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
        <link rel="icon" href="/favicon/favicon.ico" sizes="48x48" />
        <link rel="icon" href="/favicon/favicon.svg" type="image/svg+xml" />
        <link rel="icon" href="/favicon/favicon-32.png" type="image/png" sizes="32x32" />
        <link rel="icon" href="/favicon/favicon-16.png" type="image/png" sizes="16x16" />
        <link rel="apple-touch-icon" href="/favicon/apple-touch-icon.png" />
        <link rel="mask-icon" href="/favicon/safari-pinned-tab.svg" color="#0B7A50" />
        <meta name="msapplication-config" content="/favicon/browserconfig.xml" />

        {/* Chrome & Android browser address bar & status bar theme color */}
        <meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content="#0e1116" media="(prefers-color-scheme: dark)" />
        <meta name="theme-color" content="#ffffff" />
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
            __html: `(function(){try{var s=JSON.parse(localStorage.getItem('duas_settings_v3')||'{}');var md=s.themeMode;var isD=md==='night'||(md==='system'&&window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches)||(!md&&!!s.dark);var root=document.documentElement;root.dataset.theme=isD?'night':'glaze';root.classList.toggle('dark',isD);root.style.colorScheme=isD?'dark':'light';var a=localStorage.getItem('dhikrly_accent_v1');if(a&&a!=='emerald'&&a!=='green'&&/^[a-z]+$/.test(a)){root.setAttribute('data-accent',a);}var m=document.querySelectorAll('meta[name="theme-color"]');m.forEach(function(el){el.setAttribute('content',isD?'#0e1116':'#ffffff');});}catch(e){}})();`,
          }}
        />
      </head>
      <body suppressHydrationWarning>
        <ThemeSync />
        <AppearanceSync />
        <DeviceSync />
        <HandoffImport />
        <OfflineSyncNotifier />
        {children}
        <SpeedInsights />
      </body>
    </html>
  );
}
