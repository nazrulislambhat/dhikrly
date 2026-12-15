'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { InlayFlower } from '@/components/parchinkari/Ornaments';
import { CloseOutlineIcon, SearchOutlineIcon } from '@/components/parchinkari/Icons';

interface CommandItem {
  id: string;
  title: string;
  subtitle: string;
  category: 'Pillars' | 'Companions' | 'Heart' | 'Seasons' | 'Account';
  href: string;
  keywords?: string[];
}

const COMMAND_ITEMS: CommandItem[] = [
  // 4 Main Pillars
  {
    id: 'adhkar',
    title: 'Daily Adhkār & Du‘ās',
    subtitle: 'Morning, evening and post-prayer remembrances',
    category: 'Pillars',
    href: '/adhkar',
    keywords: ['morning', 'evening', 'azkar', 'fortress', 'hisn', 'dua', 'supplication'],
  },
  {
    id: 'salah',
    title: 'Ṣalāh Prayer Times & Tracker',
    subtitle: 'Accurate times, azan alerts, sunnah & local masjids',
    category: 'Pillars',
    href: '/salah',
    keywords: ['namaz', 'prayer', 'fajr', 'dhuhr', 'asr', 'maghrib', 'isha', 'azan', 'iqamah'],
  },
  {
    id: 'quran',
    title: 'Noble Qur’an (Mushaf & Audio)',
    subtitle: 'Read, listen with reciters, word-by-word and khatmah tracker',
    category: 'Pillars',
    href: '/quran',
    keywords: ['surah', 'ayah', 'recitation', 'mushaf', 'khatam', 'fatiha', 'kahf', 'yasin'],
  },
  {
    id: 'tasbeeh',
    title: 'Digital Tasbīḥ Counter',
    subtitle: 'Tasbīḥ counter, Subḥān Allāh, Alḥamdulillāh, post-ṣalāh',
    category: 'Pillars',
    href: '/tasbeeh',
    keywords: ['subhah', 'misbaha', 'dhikr', 'counter', 'subhanallah', 'salawat', 'astaghfirullah'],
  },

  // Deen Companions
  {
    id: 'qibla',
    title: 'Qibla Compass',
    subtitle: 'Accurate Ka’bah direction from anywhere in the world',
    category: 'Companions',
    href: '/qibla',
    keywords: ['direction', 'makkah', 'mecca', 'kaaba', 'compass'],
  },
  {
    id: 'masjids',
    title: 'Masjid Finder',
    subtitle: 'Find nearby mosques & prayer congregations',
    category: 'Companions',
    href: '/masjids',
    keywords: ['mosque', 'masjid', 'jamaat', 'nearby', 'maps'],
  },
  {
    id: 'halal',
    title: 'Halal Food & E-Number Scanner',
    subtitle: 'Barcode lookup & additive permissibility',
    category: 'Companions',
    href: '/halal',
    keywords: ['food', 'scanner', 'barcode', 'e-numbers', 'ingredients', 'haram'],
  },
  {
    id: 'qada',
    title: 'Qadā Prayer Tracker',
    subtitle: 'Calculate & systematically repay missed prayers',
    category: 'Companions',
    href: '/qada',
    keywords: ['missed', 'repay', 'qadaa', 'salah history'],
  },

  // Heart & Tadabbur
  {
    id: 'names',
    title: '99 Names of Allāh (Asmā’ al-Ḥusnā)',
    subtitle: 'Arabic calligraphy, audio pronunciation & memorization tracker',
    category: 'Heart',
    href: '/names',
    keywords: ['asma', 'husna', 'attributes', 'god', 'names', 'audio'],
  },
  {
    id: 'tadabbur',
    title: 'Situational Du‘ā & Tadabbur',
    subtitle: 'Du‘ās for anxiety, grief, gratitude, travel, illness & exams',
    category: 'Heart',
    href: '/tadabbur',
    keywords: ['emotions', 'anxiety', 'sadness', 'depression', 'stress', 'healing', 'ruqyah'],
  },
  {
    id: 'sunnah',
    title: 'Daily Prophetic Sunnah',
    subtitle: 'Daily traditions of Prophet Muhammad ﷺ',
    category: 'Heart',
    href: '/sunnah',
    keywords: ['hadith', 'prophet', 'lifestyle', 'habits', 'sunan'],
  },
  {
    id: 'books',
    title: 'Sunni Fiqh Library & Books',
    subtitle: 'Recommended books across the 4 Madhhabs & where to buy',
    category: 'Heart',
    href: '/books',
    keywords: ['books', 'fiqh', 'hanafi', 'shafii', 'maliki', 'hanbali', 'madhhab', 'jurisprudence', 'library', 'buy'],
  },

  // Seasons & Obligation
  {
    id: 'ramadan',
    title: 'Ramaḍān Hub & Fasting Tracker',
    subtitle: 'Suhoor/Iftar times, Tarāwīḥ & Khatmah progress',
    category: 'Seasons',
    href: '/ramadan',
    keywords: ['fasting', 'sawm', 'iftar', 'suhoor', 'tarawih', 'laylatul qadr'],
  },
  {
    id: 'zakat',
    title: 'Zakāt & Nisāb Calculator',
    subtitle: 'Gold & silver rates with multi-asset wealth assessment',
    category: 'Seasons',
    href: '/zakat',
    keywords: ['charity', 'nisab', 'gold', 'silver', 'wealth', 'tax', 'sadaqah'],
  },
  {
    id: 'umrah',
    title: 'Ḥajj & ‘Umrah Companion',
    subtitle: 'Ṭawāf & Sa‘ī round counters with Talbiyah player',
    category: 'Seasons',
    href: '/umrah',
    keywords: ['pilgrimage', 'tawaf', 'sai', 'safaa', 'marwah', 'talbiyah', 'ihram'],
  },
  {
    id: 'ambient',
    title: 'Ambient Focus & Dhikr Breath',
    subtitle: 'Calm rain, Makkah ambience & mindful dhikr pacing',
    category: 'Heart',
    href: '/ambient',
    keywords: ['sounds', 'meditation', 'breathing', 'relax', 'audio', 'soundscape'],
  },
  {
    id: 'insights',
    title: 'Spiritual Insights & Consistency',
    subtitle: 'Long-term prayer trends & practice records',
    category: 'Account',
    href: '/insights',
    keywords: ['stats', 'analytics', 'charts', 'consistency', 'habits'],
  },
  {
    id: 'pro',
    title: 'Support Dhikrly & Community Waqf',
    subtitle: 'Community-supported to keep every feature free',
    category: 'Account',
    href: '/pro',
    keywords: ['support', 'donation', 'waqf', 'khidmah', 'coffee', 'contribute'],
  },
  {
    id: 'settings',
    title: 'Settings & Cloud Sync',
    subtitle: 'Calculation methods, notification sounds & account management',
    category: 'Account',
    href: '/settings',
    keywords: ['profile', 'login', 'sync', 'notifications', 'athan', 'method'],
  },
  {
    id: 'download',
    title: 'Download App & Install PWA',
    subtitle: 'Instant PWA and offline device install',
    category: 'Account',
    href: '/download',
    keywords: ['download', 'install', 'ios', 'android', 'mac', 'macos', 'pwa', 'iphone', 'playstore', 'appstore'],
  },
];

interface CommandPaletteModalProps {
  dark: boolean;
  isOpen: boolean;
  onClose: () => void;
}

export default function CommandPaletteModal({
  dark,
  isOpen,
  onClose,
}: CommandPaletteModalProps) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        setQuery('');
        setSelectedIndex(0);
        inputRef.current?.focus();
      }, 20);
      return () => clearTimeout(timer);
    }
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
        setSelectedIndex((prev) => (prev + 1) % Math.max(1, filteredItems.length));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + filteredItems.length) % Math.max(1, filteredItems.length));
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
      className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-14 sm:pt-20 bg-[rgba(29,28,26,0.56)]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Quick Launcher"
    >
      <div
        className="pk-frame pk-frame--raised relative w-full max-w-2xl p-0 text-ink"
        style={{ boxShadow: 'var(--shadow-overlay)' }}
        onClick={(e) => e.stopPropagation()}
        data-theme={dark ? 'onyx' : 'marble'}
      >
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 border-b border-vein px-[var(--space-6)] py-[var(--space-4)]">
          <SearchOutlineIcon className="text-frame shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Find a screen, prayer, surah, or tool"
            className="w-full min-h-[var(--tap-min)] bg-transparent text-[16px] text-ink outline-none placeholder:text-ink-subtle"
            aria-label="Search Dhikrly launcher"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="grid min-h-[var(--tap-min)] min-w-[var(--tap-min)] place-items-center text-ink-subtle hover:text-ink cursor-pointer"
            >
              <CloseOutlineIcon />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close launcher"
            className="grid min-h-[var(--tap-min)] min-w-[var(--tap-min)] place-items-center text-frame hover:text-lapis cursor-pointer"
          >
            <CloseOutlineIcon />
          </button>
        </div>

        {/* Results List */}
        <div className="max-h-[58vh] overflow-y-auto px-[var(--space-6)]">
          {filteredItems.length === 0 ? (
            <div className="py-[var(--space-10)] text-center">
              <p className="pk-display text-[24px] font-bold text-ink m-0">
                Nothing found
              </p>
              <p className="mt-2 text-[14px] text-ink-subtle">
                Try “Morning adhkār”, “Qur’an”, “Ṣalāh”, or “Qibla”.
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
                  className={`pk-row w-full text-left cursor-pointer px-2 ${
                    isSelected
                      ? 'bg-lapis-tint text-lapis font-bold'
                      : 'text-ink hover:bg-bg-panel'
                  }`}
                >
                  <InlayFlower tone={idx % 2 === 0 ? 'lapis' : 'carnelian'} />

                  <div className="min-w-0 flex-1">
                    <div className="text-[16px] leading-[1.4] truncate">
                      {item.title}
                    </div>
                    <p
                      className={`text-[13px] truncate mt-0.5 m-0 ${
                        isSelected ? 'text-lapis font-normal' : 'text-ink-subtle'
                      }`}
                    >
                      {item.subtitle}
                    </p>
                  </div>

                  <span
                    className={`pk-row__meta shrink-0 ${
                      isSelected ? '!text-lapis' : ''
                    }`}
                  >
                    {item.category}
                  </span>
                </button>
              );
            })
          )}
        </div>

        {/* Footer info */}
        <div className="flex items-center justify-between border-t border-vein px-[var(--space-6)] py-[var(--space-3)] text-[13px] text-ink-subtle">
          <span>Arrows to move, Enter to open, Esc to close</span>
          <span>Launcher</span>
        </div>
      </div>
    </div>
  );
}
