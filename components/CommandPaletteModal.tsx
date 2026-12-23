'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  BookOpen,
  CalendarCheck,
  CircleDot,
  Clock3,
  Compass,
  Headphones,
  HeartHandshake,
  Landmark,
  LineChart,
  MoonStar,
  Scale,
  Search,
  ShieldCheck,
  Heart,
  UserRound,
  X,
  ArrowRight,
  Smartphone,
} from '@/components/icons/glyphs';
import {
  TOOL_ICON,
  ToolIcon,
  type DhikrlyIconName,
} from '@/components/icons/DhikrlyIcon';

/** The Dhikrly icon for a route, falling back to the search glyph. */
function iconForHref(href: string): DhikrlyIconName {
  const key =
    href.replace(/^\//, '').split(/[?#]/)[0].replace('/', '-') || 'adhkar';
  return TOOL_ICON[key] ?? 'search';
}

interface CommandItem {
  id: string;
  title: string;
  subtitle: string;
  category: 'Pillars' | 'Companions' | 'Heart' | 'Seasons' | 'Account';
  href: string;
  Icon: React.ComponentType<{ className?: string }>;
  keywords?: string[];
}

const COMMAND_ITEMS: CommandItem[] = [
  // 4 Main Pillars
  {
    id: 'adhkar',
    title: 'Daily Adhkār & Du‘ās',
    subtitle: 'Morning, evening and post-prayer remembrances',
    category: 'Pillars',
    href: '/',
    Icon: Heart,
    keywords: [
      'morning',
      'evening',
      'azkar',
      'fortress',
      'hisn',
      'dua',
      'supplication',
    ],
  },
  {
    id: 'salah',
    title: 'Ṣalāh Prayer Times & Tracker',
    subtitle: 'Accurate times, azan alerts, sunnah & local masjids',
    category: 'Pillars',
    href: '/salah',
    Icon: Clock3,
    keywords: [
      'namaz',
      'prayer',
      'fajr',
      'dhuhr',
      'asr',
      'maghrib',
      'isha',
      'azan',
      'iqamah',
    ],
  },
  {
    id: 'quran',
    title: 'Noble Qur’an (Mushaf & Audio)',
    subtitle: 'Read, listen with reciters, word-by-word and khatmah tracker',
    category: 'Pillars',
    href: '/quran',
    Icon: BookOpen,
    keywords: [
      'surah',
      'ayah',
      'recitation',
      'mushaf',
      'khatam',
      'fatiha',
      'kahf',
      'yasin',
    ],
  },
  {
    id: 'tasbeeh',
    title: 'Digital Tasbīḥ Counter',
    subtitle: 'Tactile counter, subhanallah, alhamdulillah, 100 post-salah',
    category: 'Pillars',
    href: '/tasbeeh',
    Icon: CircleDot,
    keywords: [
      'subhah',
      'misbaha',
      'dhikr',
      'counter',
      'subhanallah',
      'salawat',
      'astaghfirullah',
    ],
  },

  // Deen Companions
  {
    id: 'qibla',
    title: 'Qibla Compass',
    subtitle: 'Accurate Ka’bah direction from anywhere in the world',
    category: 'Companions',
    href: '/qibla',
    Icon: Compass,
    keywords: ['direction', 'makkah', 'mecca', 'kaaba', 'compass'],
  },
  {
    id: 'masjids',
    title: 'Masjid Finder',
    subtitle: 'Find verified nearby mosques & prayer congregations',
    category: 'Companions',
    href: '/masjids',
    Icon: Landmark,
    keywords: ['mosque', 'masjid', 'jamaat', 'nearby', 'maps'],
  },
  {
    id: 'halal',
    title: 'Halal Food & E-Number Scanner',
    subtitle: 'Instant barcode lookup & additive permissibility',
    category: 'Companions',
    href: '/halal',
    Icon: ShieldCheck,
    keywords: [
      'food',
      'scanner',
      'barcode',
      'e-numbers',
      'ingredients',
      'haram',
    ],
  },
  {
    id: 'qada',
    title: 'Qadā Prayer Tracker',
    subtitle: 'Calculate & systematically repay missed prayers',
    category: 'Companions',
    href: '/qada',
    Icon: CalendarCheck,
    keywords: ['missed', 'repay', 'qadaa', 'salah history'],
  },

  // Heart & Tadabbur
  {
    id: 'names',
    title: '99 Names of Allāh (Asmā’ al-Ḥusnā)',
    subtitle: 'Arabic calligraphy, audio pronunciation & memorization tracker',
    category: 'Heart',
    href: '/names',
    Icon: Compass,
    keywords: ['asma', 'husna', 'attributes', 'god', 'names', 'audio'],
  },
  {
    id: 'tadabbur',
    title: 'Situational Du‘ā & Tadabbur',
    subtitle: 'Du‘ās for anxiety, grief, gratitude, travel, illness & exams',
    category: 'Heart',
    href: '/tadabbur',
    Icon: BookOpen,
    keywords: [
      'emotions',
      'anxiety',
      'sadness',
      'depression',
      'stress',
      'healing',
      'ruqyah',
    ],
  },
  {
    id: 'sunnah',
    title: 'Daily Prophetic Sunnah',
    subtitle: 'Revive daily traditions of Prophet Muhammad ﷺ',
    category: 'Heart',
    href: '/sunnah',
    Icon: HeartHandshake,
    keywords: ['hadith', 'prophet', 'lifestyle', 'habits', 'sunan'],
  },
  {
    id: 'books',
    title: 'Sunni Fiqh Library & Books',
    subtitle: 'Recommended books across the 4 Madhhabs & where to buy',
    category: 'Heart',
    href: '/books',
    Icon: BookOpen,
    keywords: [
      'books',
      'fiqh',
      'hanafi',
      'shafii',
      'maliki',
      'hanbali',
      'madhhab',
      'jurisprudence',
      'library',
      'buy',
    ],
  },

  // Seasons & Obligation
  {
    id: 'ramadan',
    title: 'Ramaḍān Hub & Fasting Tracker',
    subtitle: 'Suhoor/Iftar countdowns, Tarawih & Khatmah progress',
    category: 'Seasons',
    href: '/ramadan',
    Icon: MoonStar,
    keywords: [
      'fasting',
      'sawm',
      'iftar',
      'suhoor',
      'tarawih',
      'laylatul qadr',
    ],
  },
  {
    id: 'zakat',
    title: 'Zakāt & Nisāb Calculator',
    subtitle: 'Gold and silver rates, and what is due on what you own',
    category: 'Seasons',
    href: '/zakat',
    Icon: Scale,
    keywords: [
      'charity',
      'nisab',
      'gold',
      'silver',
      'wealth',
      'tax',
      'sadaqah',
    ],
  },
  {
    id: 'umrah',
    title: 'Ḥajj & ‘Umrah Companion',
    subtitle: 'Live Ṭawāf & Sa‘ī round counters with authentic Talbiyah player',
    category: 'Seasons',
    href: '/umrah',
    Icon: Compass,
    keywords: [
      'pilgrimage',
      'tawaf',
      'sai',
      'safaa',
      'marwah',
      'talbiyah',
      'ihram',
    ],
  },
  {
    id: 'ambient',
    title: 'Ambient Focus & Dhikr Breath',
    subtitle: 'Sacred rain, Makkah ambience & mindful dhikr pacing',
    category: 'Heart',
    href: '/ambient',
    Icon: Headphones,
    keywords: [
      'sounds',
      'meditation',
      'breathing',
      'relax',
      'audio',
      'soundscape',
    ],
  },
  {
    id: 'insights',
    title: 'Spiritual Insights & Consistency',
    subtitle: 'Long-term prayer trends, streak heatmaps & spiritual balance',
    category: 'Account',
    href: '/insights',
    Icon: LineChart,
    keywords: ['stats', 'analytics', 'charts', 'consistency', 'habits'],
  },
  {
    id: 'pro',
    title: 'Support Dhikrly & Community Waqf',
    subtitle: 'We work on donations to keep every feature 100% free forever',
    category: 'Account',
    href: '/pro',
    Icon: HeartHandshake,
    keywords: [
      'support',
      'donation',
      'waqf',
      'khidmah',
      'coffee',
      'contribute',
    ],
  },
  {
    id: 'settings',
    title: 'Settings & Cloud Sync',
    subtitle: 'Calculation methods, notification sounds & account management',
    category: 'Account',
    href: '/settings',
    Icon: UserRound,
    keywords: ['profile', 'login', 'sync', 'notifications', 'athan', 'method'],
  },
  {
    id: 'download',
    title: 'Download App & Install PWA',
    subtitle: 'iOS, Android & macOS coming soon, Instant PWA live now',
    category: 'Account',
    href: '/download',
    Icon: Smartphone,
    keywords: [
      'download',
      'install',
      'ios',
      'android',
      'mac',
      'macos',
      'pwa',
      'iphone',
      'playstore',
      'appstore',
    ],
  },
];

interface CommandPaletteModalProps {
  dark?: boolean;
  isOpen: boolean;
  onClose: () => void;
}

export default function CommandPaletteModal({
  isOpen,
  onClose,
}: CommandPaletteModalProps) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus input when opened
  useEffect(() => {
    if (!isOpen) return;
    queueMicrotask(() => {
      setQuery('');
      setSelectedIndex(0);
    });
    const t = setTimeout(() => inputRef.current?.focus(), 50);
    return () => clearTimeout(t);
  }, [isOpen]);

  const filteredItems = useMemo(() => {
    if (!query.trim()) return COMMAND_ITEMS;
    const q = query.toLowerCase().trim();
    return COMMAND_ITEMS.filter((item) => {
      if (item.title.toLowerCase().includes(q)) return true;
      if (item.subtitle.toLowerCase().includes(q)) return true;
      if (item.category.toLowerCase().includes(q)) return true;
      if (item.keywords?.some((k) => k.toLowerCase().includes(q))) return true;
      return false;
    });
  }, [query]);

  // Handle keyboard arrow navigation & enter
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex(
          (prev) => (prev + 1) % Math.max(1, filteredItems.length),
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex(
          (prev) =>
            (prev - 1 + filteredItems.length) %
            Math.max(1, filteredItems.length),
        );
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const selected = filteredItems[selectedIndex];
        if (selected) {
          router.push(selected.href);
          onClose();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, selectedIndex, filteredItems, router, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center p-3 pt-16 sm:p-6 sm:pt-24 bg-[var(--ink)]/40"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Quick Command Search"
    >
      <div
        className="relative w-full max-w-2xl overflow-hidden rounded-[22px] border border-line bg-alt text-ink"
        style={{ boxShadow: 'var(--shadow-dialog)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 border-b border-line px-5 py-4">
          <Search className="h-5 w-5 text-tint shrink-0" strokeWidth={2} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Search Dhikrly tools, surahs, prayers, or adhkār..."
            className="w-full bg-transparent text-[15px] font-normal text-ink px-2 outline-none placeholder:text-ink-2 rounded-full"
            aria-label="Search Dhikrly command palette"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="grid min-h-[44px] min-w-[44px] place-items-center text-ink-2 hover:text-ink border-0 bg-transparent cursor-pointer"
            >
              <X className="h-4 w-4" strokeWidth={2} />
            </button>
          )}
          <span className="hidden sm:inline-flex items-center gap-1 rounded-[10px] border border-line bg-fill px-2.5 py-1 text-[12px] font-medium text-ink-2 ">
            ESC
          </span>
        </div>

        {/* Results List */}
        <div className="max-h-[60vh] overflow-y-auto px-4 py-2">
          {filteredItems.length === 0 ? (
            <div className="py-12 text-center">
              <Search className="mx-auto h-7 w-7 text-ink-2" strokeWidth={2} />
              <p className="mt-2 font-sans text-[20px] font-semibold text-ink">
                No matching tools found
              </p>
              <p className="mt-1 text-[14px] text-ink-2">
                Try searching for &quot;Morning adhkar&quot;,
                &quot;Qur&apos;an&quot;, &quot;Salah&quot;, or &quot;Qibla&quot;
              </p>
            </div>
          ) : (
            filteredItems.map((item, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    router.push(item.href);
                    onClose();
                  }}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`s-opt flex w-full items-center gap-3.5 rounded-[14px] px-3.5 py-3 text-left border-0 ${isSelected ? 'is-on' : ''}`}
                >
                  <ToolIcon
                    name={iconForHref(item.href)}
                    className={isSelected ? '!bg-tint !text-on-tint' : '!bg-bg'}
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[15px] font-medium text-ink truncate">
                        {item.title}
                      </span>
                      <span className="rounded-full bg-fill px-2.5 py-0.5 text-[11px] font-medium text-ink-2">
                        {item.category}
                      </span>
                    </div>
                    <p className="text-[13px] text-ink-2 truncate mt-0.5 m-0">
                      {item.subtitle}
                    </p>
                  </div>

                  <ArrowRight
                    className={`h-4 w-4 shrink-0 ${
                      isSelected ? 'text-tint' : 'opacity-0'
                    }`}
                    strokeWidth={2}
                  />
                </button>
              );
            })
          )}
        </div>

        {/* Footer info */}
        <div className="flex items-center justify-between border-t border-line bg-fill px-5 py-3 text-[12px] text-ink-2">
          <div className="flex items-center gap-2">
            <span>Navigate with</span>
            <span className="rounded-[6px] border border-line bg-alt px-1.5 py-0.5 text-[11px]">
              ↑
            </span>
            <span className="rounded-[6px] border border-line bg-alt px-1.5 py-0.5 text-[11px]">
              ↓
            </span>
            <span>and</span>
            <span className="rounded-[6px] border border-line bg-alt px-2 py-0.5 text-[11px]">
              ↵ Enter
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
