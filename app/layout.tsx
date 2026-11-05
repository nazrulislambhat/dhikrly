import type { Metadata, Viewport } from 'next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://dhikrly.com'),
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
    siteName: 'Dhikrly',
    title: "Dhikrly — Adhkār, Qur’an & Ṣalāh",
    description:
      'Read and listen to the Quran, track daily remembrances and supplications, and keep a record of your prayers.',
    images: [
      {
        url: '/dhikrly-cover-4k.svg',
        width: 1200,
        height: 630,
        alt: 'Dhikrly — Adhkār, Qur’an & Ṣalāh',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: "Dhikrly — Adhkār, Qur’an & Ṣalāh",
    description:
      'Read and listen to the Quran, track daily remembrances and supplications, and keep a record of your prayers.',
    images: ['/dhikrly-cover-4k.svg'],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FBF8F1' },
    { media: '(prefers-color-scheme: dark)', color: '#06201C' },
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
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="apple-touch-icon" href="/icon-192.png" />
        <link rel="apple-touch-icon" sizes="152x152" href="/icon-192.png" />
        <link rel="apple-touch-icon" sizes="180x180" href="/icon-192.png" />
        <link rel="icon" type="image/png" sizes="32x32" href="/icon-192.png" />

        {/* Chrome & Android browser address bar & status bar theme color */}
        <meta name="theme-color" content="#FBF8F1" media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content="#06201C" media="(prefers-color-scheme: dark)" />
        <meta name="theme-color" content="#FBF8F1" />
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
            __html: `(function(){try{if(window.dhikrlyDesktop||navigator.userAgent.indexOf('Electron')!==-1||location.port==='39482'||location.search.indexOf('desktopApp=1')!==-1){document.documentElement.classList.add('desktop-app');document.documentElement.classList.add('dhikrly-dmg-app');window.__IS_DHIKRLY_DMG__=true;}var s=JSON.parse(localStorage.getItem('duas_settings_v3')||'{}');if(s.dark){document.documentElement.classList.add('dark');document.documentElement.setAttribute('data-theme','dark');}else{document.documentElement.setAttribute('data-theme','light');}var a=localStorage.getItem('dhikrly_accent_color_v1')||'emerald';var p={emerald:{l:{p:'#0F766E',h:'#0F5C52',fg:'#fff'},d:{p:'#3AB5A5',h:'#5EEAD4',fg:'#06201C'}},amber:{l:{p:'#D99A1E',h:'#B27613',fg:'#fff'},d:{p:'#F2B934',h:'#FBD05E',fg:'#0A1412'}},teal:{l:{p:'#1A9A8C',h:'#0F766E',fg:'#fff'},d:{p:'#5EEAD4',h:'#A3E3D7',fg:'#06201C'}},sky:{l:{p:'#0F766E',h:'#0F5C52',fg:'#fff'},d:{p:'#3AB5A5',h:'#5EEAD4',fg:'#06201C'}},rose:{l:{p:'#B27613',h:'#8A5A10',fg:'#fff'},d:{p:'#F7C244',h:'#FFE08A',fg:'#0A1412'}},violet:{l:{p:'#0B453D',h:'#08322C',fg:'#fff'},d:{p:'#6FCFC0',h:'#A3E3D7',fg:'#06201C'}}};var pal=p[a]||p.emerald;var isD=s.dark||document.documentElement.classList.contains('dark');var c=isD?pal.d:pal.l;document.documentElement.style.setProperty('--app-primary',c.p);document.documentElement.style.setProperty('--app-primary-hover',c.h);document.documentElement.style.setProperty('--app-primary-fg',c.fg);document.documentElement.style.setProperty('--app-accent',c.p);var m=document.querySelectorAll('meta[name="theme-color"]');m.forEach(function(el){el.setAttribute('content',isD?'#06201C':'#FBF8F1');});}catch(e){}})();`,
          }}
        />
      </head>
      <body suppressHydrationWarning>
        {children}
        <SpeedInsights />
      </body>
    </html>
  );
}
