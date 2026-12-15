// First: globals.css declares the cascade-layer order for Tailwind and Astryx.
import './globals.css';
import type { Metadata, Viewport } from 'next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import ScrollRevealProvider from '@/components/ScrollRevealProvider';
import OfflineSyncNotifier from '@/components/OfflineSyncNotifier';
import HardenedLockEnforcer from '@/components/HardenedLockEnforcer';
import AstryxTheme from '@/components/AstryxTheme';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://dhikrly.com'),
  title: "Dhikrly — Adhkār, Qur’an & Ṣalāh",
  description:
    'Prayer times with Makrūh windows, morning and evening adhkār, the Qur’an, tasbīḥ, Qibla and a halal scanner. Private, ad-free and works offline.',
  manifest: '/manifest.json',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon-16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon-48.png', sizes: '48x48', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Dhikrly',
    startupImage: ['/splash/dhikrly-splash-1290x2796.png'],
  },
  formatDetection: { telephone: false },
  openGraph: {
    type: 'website',
    title: "Dhikrly — Adhkār, Qur’an & Ṣalāh",
    description:
      'Prayer times with Makrūh windows, morning and evening adhkār, the Qur’an, tasbīḥ, Qibla and a halal scanner. Private, ad-free and works offline.',
    images: [
      {
        url: '/social/dhikrly-link-preview-1200x630.png',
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
      'Prayer times with Makrūh windows, morning and evening adhkār, the Qur’an, tasbīḥ, Qibla and a halal scanner. Private, ad-free and works offline.',
    images: ['/social/dhikrly-link-preview-1200x630.png'],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F8FAF6' },
    { media: '(prefers-color-scheme: dark)', color: '#041D1C' },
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
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16.png" />
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png" />
        <link rel="icon" type="image/png" sizes="48x48" href="/favicon-48.png" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
        <link rel="apple-touch-startup-image" href="/splash/dhikrly-splash-1290x2796.png" />

        {/* Chrome & Android browser address bar & status bar theme color */}
        <meta name="theme-color" content="#F8FAF6" media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content="#041D1C" media="(prefers-color-scheme: dark)" />
        <meta name="theme-color" content="#F8FAF6" />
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
            __html: `(function(){try{var s=JSON.parse(localStorage.getItem('duas_settings_v3')||'{}');if(s.dark){document.documentElement.classList.add('dark');}document.documentElement.setAttribute('data-theme',s.dark?'dark':'light');var a=localStorage.getItem('dhikrly_accent_color_v1')||'forest';var leg={emerald:'forest',teal:'pine',sky:'forest',amber:'gold',rose:'gold',violet:'pine',ff3a20:'vermilion',red:'vermilion'};if(leg[a])a=leg[a];var p={forest:{l:{p:'#0B6E4F',h:'#073B3A',fg:'#ffffff'},d:{p:'#0B6E4F',h:'#073B3A',fg:'#ffffff'}},pine:{l:{p:'#073B3A',h:'#0B6E4F',fg:'#ffffff'},d:{p:'#0B6E4F',h:'#6BBF59',fg:'#ffffff'}},sunnah:{l:{p:'#08A045',h:'#0B6E4F',fg:'#ffffff'},d:{p:'#08A045',h:'#6BBF59',fg:'#ffffff'}},sage:{l:{p:'#6BBF59',h:'#0B6E4F',fg:'#073B3A'},d:{p:'#6BBF59',h:'#08A045',fg:'#073B3A'}},gold:{l:{p:'#DDB771',h:'#0B6E4F',fg:'#073B3A'},d:{p:'#DDB771',h:'#6BBF59',fg:'#073B3A'}},vermilion:{l:{p:'#FF3A20',h:'#D92A13',fg:'#ffffff'},d:{p:'#FF3A20',h:'#FF5A43',fg:'#ffffff'}}};var isD=s.dark||document.documentElement.classList.contains('dark');var c;if(p[a]){var pal=p[a];c=isD?pal.d:pal.l;}else if(/^#?[0-9a-fA-F]{3,6}$/.test(a)){var raw=a.replace(/^#/,'');if(raw.length===3)raw=raw[0]+raw[0]+raw[1]+raw[1]+raw[2]+raw[2];var h='#'+raw.toUpperCase();var r=parseInt(raw.substring(0,2),16),g=parseInt(raw.substring(2,4),16),b=parseInt(raw.substring(4,6),16);var yiq=(r*299+g*587+b*114)/1000;var fg=yiq>=160?'#073B3A':'#ffffff';c={p:h,h:h,fg:fg};}else{var pal=p.forest;c=isD?pal.d:pal.l;}document.documentElement.style.setProperty('--app-primary',c.p);document.documentElement.style.setProperty('--app-primary-hover',c.h);document.documentElement.style.setProperty('--app-primary-fg',c.fg);document.documentElement.style.setProperty('--app-accent',c.p);var m=document.querySelectorAll('meta[name="theme-color"]');m.forEach(function(el){el.setAttribute('content',isD?'#041D1C':'#F8FAF6');});}catch(e){}})();`,
          }}
        />
      </head>
      <body suppressHydrationWarning>
        <AstryxTheme>
          <ScrollRevealProvider />
          <OfflineSyncNotifier />
          <HardenedLockEnforcer />
          {children}
        </AstryxTheme>
        <SpeedInsights />
      </body>
    </html>
  );
}
