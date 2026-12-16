'use client';

import { useState } from 'react';
import { Download } from 'lucide-react';

type DeviceCategory = 'desktop' | 'phone' | 'tablet';

interface WallpaperResolution {
  label: string;
  href: string;
}

interface WallpaperPack {
  id: 'marble' | 'onyx' | 'verse';
  title: string;
  subtitle: string;
  badge: string;
  badgeClass: string;
  preview: Record<DeviceCategory, string>;
  files: Record<DeviceCategory, WallpaperResolution[]>;
}

const WALLPAPER_PACKS: WallpaperPack[] = [
  {
    id: 'marble',
    title: 'Makrana Marble',
    subtitle: 'Sunlit off-white stone ground with woven floral sprig & gemstone inlay.',
    badge: 'Marble · Light',
    badgeClass: 'pk-badge pk-badge--lapis',
    preview: {
      desktop: '/assets/wallpapers/marble/desktop/dhikrly-parchinkari-marble-desktop-1080p-1920x1080.png',
      phone: '/assets/wallpapers/marble/phone/dhikrly-parchinkari-marble-iphone-pro-1179x2556.png',
      tablet: '/assets/wallpapers/marble/tablet/dhikrly-parchinkari-marble-ipad-landscape-2732x2048.png',
    },
    files: {
      desktop: [
        { label: '1080p (1920×1080)', href: '/assets/wallpapers/marble/desktop/dhikrly-parchinkari-marble-desktop-1080p-1920x1080.png' },
        { label: '1440p (2560×1440)', href: '/assets/wallpapers/marble/desktop/dhikrly-parchinkari-marble-desktop-1440p-2560x1440.png' },
        { label: '4K (3840×2160)', href: '/assets/wallpapers/marble/desktop/dhikrly-parchinkari-marble-desktop-4k-3840x2160.png' },
        { label: 'MacBook Pro 16"', href: '/assets/wallpapers/marble/desktop/dhikrly-parchinkari-marble-macbook-pro-16-3456x2234.png' },
        { label: 'Ultrawide (3440×1440)', href: '/assets/wallpapers/marble/desktop/dhikrly-parchinkari-marble-ultrawide-3440x1440.png' },
      ],
      phone: [
        { label: 'iPhone Pro (1179×2556)', href: '/assets/wallpapers/marble/phone/dhikrly-parchinkari-marble-iphone-pro-1179x2556.png' },
        { label: 'iPhone Pro Max (1290×2796)', href: '/assets/wallpapers/marble/phone/dhikrly-parchinkari-marble-iphone-pro-max-1290x2796.png' },
        { label: 'Android FHD (1080×2400)', href: '/assets/wallpapers/marble/phone/dhikrly-parchinkari-marble-android-fhd-1080x2400.png' },
        { label: 'Android QHD (1440×3200)', href: '/assets/wallpapers/marble/phone/dhikrly-parchinkari-marble-android-qhd-1440x3200.png' },
      ],
      tablet: [
        { label: 'iPad Landscape (2732×2048)', href: '/assets/wallpapers/marble/tablet/dhikrly-parchinkari-marble-ipad-landscape-2732x2048.png' },
        { label: 'iPad Portrait (2048×2732)', href: '/assets/wallpapers/marble/tablet/dhikrly-parchinkari-marble-ipad-portrait-2048x2732.png' },
      ],
    },
  },
  {
    id: 'onyx',
    title: 'Carved Onyx',
    subtitle: 'Night-watch obsidian stone with warm stone veining and luminous mineral inlay.',
    badge: 'Onyx · Dark',
    badgeClass: 'pk-badge pk-badge--later',
    preview: {
      desktop: '/assets/wallpapers/onyx/desktop/dhikrly-parchinkari-onyx-desktop-1080p-1920x1080.png',
      phone: '/assets/wallpapers/onyx/phone/dhikrly-parchinkari-onyx-iphone-pro-1179x2556.png',
      tablet: '/assets/wallpapers/onyx/tablet/dhikrly-parchinkari-onyx-ipad-landscape-2732x2048.png',
    },
    files: {
      desktop: [
        { label: '1080p (1920×1080)', href: '/assets/wallpapers/onyx/desktop/dhikrly-parchinkari-onyx-desktop-1080p-1920x1080.png' },
        { label: '1440p (2560×1440)', href: '/assets/wallpapers/onyx/desktop/dhikrly-parchinkari-onyx-desktop-1440p-2560x1440.png' },
        { label: '4K (3840×2160)', href: '/assets/wallpapers/onyx/desktop/dhikrly-parchinkari-onyx-desktop-4k-3840x2160.png' },
        { label: 'MacBook Pro 16"', href: '/assets/wallpapers/onyx/desktop/dhikrly-parchinkari-onyx-macbook-pro-16-3456x2234.png' },
        { label: 'Ultrawide (3440×1440)', href: '/assets/wallpapers/onyx/desktop/dhikrly-parchinkari-onyx-ultrawide-3440x1440.png' },
      ],
      phone: [
        { label: 'iPhone Pro (1179×2556)', href: '/assets/wallpapers/onyx/phone/dhikrly-parchinkari-onyx-iphone-pro-1179x2556.png' },
        { label: 'iPhone Pro Max (1290×2796)', href: '/assets/wallpapers/onyx/phone/dhikrly-parchinkari-onyx-iphone-pro-max-1290x2796.png' },
        { label: 'Android FHD (1080×2400)', href: '/assets/wallpapers/onyx/phone/dhikrly-parchinkari-onyx-android-fhd-1080x2400.png' },
        { label: 'Android QHD (1440×3200)', href: '/assets/wallpapers/onyx/phone/dhikrly-parchinkari-onyx-android-qhd-1440x3200.png' },
      ],
      tablet: [
        { label: 'iPad Landscape (2732×2048)', href: '/assets/wallpapers/onyx/tablet/dhikrly-parchinkari-onyx-ipad-landscape-2732x2048.png' },
        { label: 'iPad Portrait (2048×2732)', href: '/assets/wallpapers/onyx/tablet/dhikrly-parchinkari-onyx-ipad-portrait-2048x2732.png' },
      ],
    },
  },
  {
    id: 'verse',
    title: 'Ar-Ra‘d 13:28 Edition',
    subtitle: 'Framed Marble calligraphy: “Truly, in the remembrance of Allah do hearts find rest.”',
    badge: 'Verse Edition',
    badgeClass: 'pk-badge pk-badge--prayed',
    preview: {
      desktop: '/assets/wallpapers/verse/desktop/dhikrly-parchinkari-verse-desktop-1080p-1920x1080.png',
      phone: '/assets/wallpapers/verse/phone/dhikrly-parchinkari-verse-iphone-pro-1179x2556.png',
      tablet: '/assets/wallpapers/verse/tablet/dhikrly-parchinkari-verse-ipad-landscape-2732x2048.png',
    },
    files: {
      desktop: [
        { label: '1080p (1920×1080)', href: '/assets/wallpapers/verse/desktop/dhikrly-parchinkari-verse-desktop-1080p-1920x1080.png' },
        { label: '1440p (2560×1440)', href: '/assets/wallpapers/verse/desktop/dhikrly-parchinkari-verse-desktop-1440p-2560x1440.png' },
        { label: '4K (3840×2160)', href: '/assets/wallpapers/verse/desktop/dhikrly-parchinkari-verse-desktop-4k-3840x2160.png' },
        { label: 'MacBook Pro 16"', href: '/assets/wallpapers/verse/desktop/dhikrly-parchinkari-verse-macbook-pro-16-3456x2234.png' },
        { label: 'Ultrawide (3440×1440)', href: '/assets/wallpapers/verse/desktop/dhikrly-parchinkari-verse-ultrawide-3440x1440.png' },
      ],
      phone: [
        { label: 'iPhone Pro (1179×2556)', href: '/assets/wallpapers/verse/phone/dhikrly-parchinkari-verse-iphone-pro-1179x2556.png' },
        { label: 'iPhone Pro Max (1290×2796)', href: '/assets/wallpapers/verse/phone/dhikrly-parchinkari-verse-iphone-pro-max-1290x2796.png' },
        { label: 'Android FHD (1080×2400)', href: '/assets/wallpapers/verse/phone/dhikrly-parchinkari-verse-android-fhd-1080x2400.png' },
        { label: 'Android QHD (1440×3200)', href: '/assets/wallpapers/verse/phone/dhikrly-parchinkari-verse-android-qhd-1440x3200.png' },
      ],
      tablet: [
        { label: 'iPad Landscape (2732×2048)', href: '/assets/wallpapers/verse/tablet/dhikrly-parchinkari-verse-ipad-landscape-2732x2048.png' },
        { label: 'iPad Portrait (2048×2732)', href: '/assets/wallpapers/verse/tablet/dhikrly-parchinkari-verse-ipad-portrait-2048x2732.png' },
      ],
    },
  },
];

const CATEGORIES: { id: DeviceCategory; label: string }[] = [
  { id: 'desktop', label: 'Desktop & Ultrawide' },
  { id: 'phone', label: 'iPhone & Android' },
  { id: 'tablet', label: 'iPad & Tablet' },
];

export default function WallpapersGallery() {
  const [category, setCategory] = useState<DeviceCategory>('desktop');

  return (
    <section
      id="wallpapers"
      className="pk-frame p-6 sm:p-8 space-y-6"
      aria-labelledby="wallpapers-heading"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-vein pb-4">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-lapis">
            Parchinkari Wallpapers
          </span>
          <h2
            id="wallpapers-heading"
            className="font-display text-2xl sm:text-3xl font-semibold text-ink mt-1"
          >
            Marble, Onyx &amp; Verse Wallpapers
          </h2>
          <p className="text-xs sm:text-sm text-ink-2 mt-1">
            High-resolution Parchinkari stone wallpapers tailored for desktop displays, phones, and tablets.
          </p>
        </div>

        <div
          className="flex flex-wrap items-center gap-4 border-b border-vein sm:border-b-0"
          role="tablist"
          aria-label="Wallpaper device sizes"
        >
          {CATEGORIES.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={category === item.id}
              aria-current={category === item.id ? 'page' : undefined}
              onClick={() => setCategory(item.id)}
              className="pk-tab bg-transparent border-x-0 border-t-0 cursor-pointer min-h-[44px]"
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {WALLPAPER_PACKS.map((pack) => {
          const resolutions = pack.files[category];
          return (
            <article
              key={pack.id}
              className="border border-rule bg-bg-raised flex flex-col justify-between"
            >
              <div>
                <div className="border-b border-vein bg-bg-panel aspect-[16/10] overflow-hidden flex items-center justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={pack.preview[category]}
                    alt={`${pack.title} wallpaper preview (${category})`}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="p-5 space-y-2">
                  <span className={pack.badgeClass}>{pack.badge}</span>
                  <h3 className="font-display text-xl font-bold text-ink">{pack.title}</h3>
                  <p className="text-xs text-ink-2 leading-relaxed">{pack.subtitle}</p>
                </div>
              </div>

              <div className="px-5 pb-5 pt-3 border-t border-vein space-y-2">
                <span className="block font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3">
                  Download ({category})
                </span>
                <div className="flex flex-wrap gap-2">
                  {resolutions.map((res) => (
                    <a
                      key={res.href}
                      href={res.href}
                      download
                      className="pk-btn pk-btn--outline !min-h-[38px] !py-1.5 !px-3 text-xs no-underline inline-flex items-center gap-1.5"
                    >
                      <Download className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>{res.label}</span>
                    </a>
                  ))}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
