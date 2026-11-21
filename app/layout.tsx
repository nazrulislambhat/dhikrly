import type { Metadata, Viewport } from 'next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import ScrollRevealProvider from '@/components/ScrollRevealProvider';
import OfflineSyncNotifier from '@/components/OfflineSyncNotifier';
import HardenedLockEnforcer from '@/components/HardenedLockEnforcer';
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
        <link rel="apple-touch-icon" href="/icon-192.png" />
        <link rel="apple-touch-icon" sizes="152x152" href="/icon-192.png" />
        <link rel="apple-touch-icon" sizes="180x180" href="/icon-192.png" />
        <link rel="icon" type="image/png" sizes="32x32" href="/icon-192.png" />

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
            __html: `(function(){try{if(window.dhikrlyDesktop||navigator.userAgent.indexOf('Electron')!==-1||location.port==='39482'||location.search.indexOf('desktopApp=1')!==-1){document.documentElement.classList.add('desktop-app');document.documentElement.classList.add('dhikrly-dmg-app');window.__IS_DHIKRLY_DMG__=true;}var s=JSON.parse(localStorage.getItem('duas_settings_v3')||'{}');if(s.dark){document.documentElement.classList.add('dark');}var a=localStorage.getItem('dhikrly_accent_color_v1')||'forest';var leg={emerald:'forest',teal:'pine',sky:'forest',amber:'gold',rose:'gold',violet:'pine',ff3a20:'vermilion',red:'vermilion'};if(leg[a])a=leg[a];var p={forest:{l:{p:'#0B6E4F',h:'#073B3A',fg:'#ffffff'},d:{p:'#6BBF59',h:'#08A045',fg:'#073B3A'}},pine:{l:{p:'#073B3A',h:'#0B6E4F',fg:'#ffffff'},d:{p:'#0B6E4F',h:'#6BBF59',fg:'#ffffff'}},sunnah:{l:{p:'#08A045',h:'#0B6E4F',fg:'#ffffff'},d:{p:'#08A045',h:'#6BBF59',fg:'#ffffff'}},sage:{l:{p:'#6BBF59',h:'#0B6E4F',fg:'#073B3A'},d:{p:'#6BBF59',h:'#08A045',fg:'#073B3A'}},gold:{l:{p:'#DDB771',h:'#0B6E4F',fg:'#073B3A'},d:{p:'#DDB771',h:'#6BBF59',fg:'#073B3A'}},vermilion:{l:{p:'#FF3A20',h:'#D92A13',fg:'#ffffff'},d:{p:'#FF3A20',h:'#FF5A43',fg:'#ffffff'}}};var isD=s.dark||document.documentElement.classList.contains('dark');var c;if(p[a]){var pal=p[a];c=isD?pal.d:pal.l;}else if(/^#?[0-9a-fA-F]{3,6}$/.test(a)){var raw=a.replace(/^#/,'');if(raw.length===3)raw=raw[0]+raw[0]+raw[1]+raw[1]+raw[2]+raw[2];var h='#'+raw.toUpperCase();var r=parseInt(raw.substring(0,2),16),g=parseInt(raw.substring(2,4),16),b=parseInt(raw.substring(4,6),16);var yiq=(r*299+g*587+b*114)/1000;var fg=yiq>=160?'#073B3A':'#ffffff';c={p:h,h:h,fg:fg};}else{var pal=p.forest;c=isD?pal.d:pal.l;}document.documentElement.style.setProperty('--app-primary',c.p);document.documentElement.style.setProperty('--app-primary-hover',c.h);document.documentElement.style.setProperty('--app-primary-fg',c.fg);document.documentElement.style.setProperty('--app-accent',c.p);var m=document.querySelectorAll('meta[name="theme-color"]');m.forEach(function(el){el.setAttribute('content',isD?'#041D1C':'#F8FAF6');});}catch(e){}})();`,
          }}
        />
      </head>
      <body suppressHydrationWarning>
        <ScrollRevealProvider />
        <OfflineSyncNotifier />
        <HardenedLockEnforcer />
        {children}
        <SpeedInsights />
      </body>
    </html>
  );
}
