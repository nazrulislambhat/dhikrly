'use client';

import { useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Coffee } from 'lucide-react';
import {
  CommandPalette,
  CommandPaletteInput,
  useCommandPaletteContext,
} from '@astryxdesign/core/CommandPalette';
import { createStaticSource } from '@astryxdesign/core/Typeahead';
import type { SearchableItem } from '@astryxdesign/core/Typeahead';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import SanctuaryIcon, { type SanctuaryGlyph } from '@/components/SanctuaryIcon';
import { ALL_ITEMS, NAV_GROUPS } from '@/lib/navigation';

/** Extra words people search with, per page. Labels already match on their own. */
const KEYWORDS: Record<string, string[]> = {
  '/today': ['home', 'dashboard'],
  '/salah': ['namaz', 'prayer', 'fajr', 'dhuhr', 'asr', 'maghrib', 'isha', 'azan', 'adhan', 'iqamah', 'salah'],
  '/adhkar': ['azkar', 'morning', 'evening', 'dhikr', 'remembrance'],
  '/quran': ['surah', 'ayah', 'recitation', 'mushaf', 'khatam', 'khatmah', 'fatiha', 'kahf', 'yasin', 'quran'],
  '/tasbeeh': ['tasbih', 'misbaha', 'counter', 'subhanallah', 'astaghfirullah', 'salawat'],
  '/sunnah': ['hadith', 'prophet', 'habits', 'sunan'],
  '/tadabbur': ['dua', 'supplication', 'anxiety', 'grief', 'gratitude', 'travel', 'illness', 'exams', 'ruqyah'],
  '/adhkar/library': ['hisn', 'fortress of the muslim', 'dua', 'library'],
  '/names': ['asma', 'husna', 'names of allah', 'attributes'],
  '/books': ['fiqh', 'hanafi', 'shafii', 'maliki', 'hanbali', 'madhhab', 'jurisprudence'],
  '/qibla': ['direction', 'makkah', 'mecca', 'kaaba', 'compass'],
  '/halal': ['food', 'barcode', 'e-number', 'ingredients', 'haram', 'additive'],
  '/masjids': ['mosque', 'masjid', 'jamaat', 'nearby', 'map'],
  '/qada': ['missed prayers', 'qadaa', 'make up'],
  '/ramadan': ['ramadhan', 'fasting', 'sawm', 'iftar', 'suhoor', 'tarawih', 'laylatul qadr'],
  '/zakat': ['charity', 'nisab', 'gold', 'silver', 'wealth', 'sadaqah'],
  '/umrah': ['hajj', 'pilgrimage', 'tawaf', 'sai', 'safa', 'marwah', 'talbiyah', 'ihram'],
  '/ambient': ['sounds', 'soundscape', 'rain', 'focus', 'tahajjud'],
  '/insights': ['stats', 'charts', 'streaks', 'history', 'consistency'],
  '/download': ['install', 'pwa', 'offline', 'ios', 'android', 'mac', 'app'],
  '/settings': ['profile', 'account', 'sign in', 'sync', 'notifications', 'theme', 'accent', 'calculation method'],
  '/pro': ['support', 'donate', 'donation', 'waqf', 'khidmah', 'coffee'],
};

type PageData = { href: string; glyph: SanctuaryGlyph | null; group: string; keywords: string[] };

interface PageResult extends SearchableItem<PageData> {
  auxiliaryData: PageData;
}

const groupTitle = (href: string) =>
  NAV_GROUPS.find((g) => g.items.some((item) => item.href === href))?.title ?? 'App';

const RESULTS: PageResult[] = [
  ...ALL_ITEMS.map((item) => ({
    id: item.href,
    label: item.label,
    auxiliaryData: {
      href: item.href,
      glyph: item.glyph,
      group: groupTitle(item.href),
      keywords: KEYWORDS[item.href] ?? [],
    },
  })),
  {
    id: '/pro',
    label: 'Support Dhikrly',
    auxiliaryData: { href: '/pro', glyph: null, group: 'App', keywords: KEYWORDS['/pro'] },
  },
];

/** While there is a query, keep the top result highlighted so Enter opens it. */
function HighlightTopResult() {
  const palette = useCommandPaletteContext();
  const hasQuery = Boolean(palette?.search.trim());
  const count = palette?.selectableItems.length ?? 0;
  const highlighted = palette?.highlightedIndex ?? -1;
  const setHighlighted = palette?.setHighlightedIndex;
  useEffect(() => {
    if (hasQuery && count > 0 && highlighted < 0) setHighlighted?.(0);
  }, [hasQuery, count, highlighted, setHighlighted]);
  return null;
}

interface CommandPaletteModalProps {
  /** Kept for the shell's API; the palette follows the theme on its own. */
  dark?: boolean;
  isOpen: boolean;
  onClose: () => void;
}

/** Search every page of the app (⌘K / Ctrl+K). */
export default function CommandPaletteModal({ isOpen, onClose }: CommandPaletteModalProps) {
  const router = useRouter();
  const source = useMemo(
    () => createStaticSource(RESULTS, { keywords: (item) => item.auxiliaryData.keywords }),
    [],
  );

  return (
    <CommandPalette<PageResult>
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      label="Search Dhikrly"
      searchSource={source}
      input={
        <>
          <CommandPaletteInput placeholder="Search" label="Search pages" />
          <HighlightTopResult />
        </>
      }
      emptySearchText="No page matches that"
      onValueChange={(href) => {
        router.push(href);
        onClose();
      }}
      renderItem={(item) => (
        <HStack gap={3} vAlign="center">
          {item.auxiliaryData.glyph ? (
            <SanctuaryIcon glyph={item.auxiliaryData.glyph} size={18} />
          ) : (
            <Coffee size={18} strokeWidth={1.75} aria-hidden="true" />
          )}
          <Text>{item.label}</Text>
        </HStack>
      )}
    />
  );
}
