import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import DhikrFlowModal from './DhikrFlowModal';
import type { Dua } from '@/types';

const mockDuas: Dua[] = [
  {
    id: 'dua-100',
    title: 'SubhanAllah wa bihamdihi',
    titleAr: 'سبحان الله وبحمده',
    ar: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    en: 'Glory be to Allah and Praise be to Him.',
    transliteration: 'Subhanallahi wa bihamdihi',
    count: '100x daily · reliance upon Allah',
    session: ['morning', 'evening'],
    category: 'athkar',
    priority: true,
  },
  {
    id: 'dua-3',
    title: 'Ayat al-Kursi',
    titleAr: 'آية الكرسي',
    ar: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ',
    en: 'Allah! There is no deity except Him, the Ever-Living...',
    transliteration: 'Allahu la ilaha illa huwal hayyul qayyum',
    count: '3× morning & evening',
    session: ['morning'],
    category: 'quran',
    priority: true,
  },
  {
    id: 'dua-1000',
    title: 'Dhikr 1000x',
    titleAr: 'ذكر',
    ar: 'لَا إِلَهَ إِلَّا اللَّهُ',
    en: 'There is no god but Allah',
    transliteration: 'La ilaha illallah',
    count: '1000x daily · expiates sins',
    session: ['anytime'],
    category: 'athkar',
    priority: false,
  },
];

describe('DhikrFlowModal', () => {
  it('renders "Complete all" button for 100x count dua', () => {
    const html = renderToStaticMarkup(
      React.createElement(DhikrFlowModal, {
        isOpen: true,
        onClose: vi.fn(),
        duas: mockDuas,
        initialIndex: 0, // 100x dua
        checked: {},
        onToggle: vi.fn(),
        dark: false,
        soundEnabled: false,
      })
    );

    expect(html).toContain('Complete all (100×)');
    expect(html).toContain('Complete All (100×)');
  });

  it('renders "Complete all" button for 1000x count dua', () => {
    const html = renderToStaticMarkup(
      React.createElement(DhikrFlowModal, {
        isOpen: true,
        onClose: vi.fn(),
        duas: mockDuas,
        initialIndex: 2, // 1000x dua
        checked: {},
        onToggle: vi.fn(),
        dark: false,
        soundEnabled: false,
      })
    );

    expect(html).toContain('Complete all (1000×)');
    expect(html).toContain('Complete All (1000×)');
  });

  it('does NOT render "Complete all" button for a small count dua (e.g. 3x)', () => {
    const html = renderToStaticMarkup(
      React.createElement(DhikrFlowModal, {
        isOpen: true,
        onClose: vi.fn(),
        duas: mockDuas,
        initialIndex: 1, // 3x dua
        checked: {},
        onToggle: vi.fn(),
        dark: false,
        soundEnabled: false,
      })
    );

    expect(html).not.toContain('Complete all (3×)');
    expect(html).not.toContain('Complete All (3×)');
  });

  it('does NOT render "Complete all" when the 100x dua is already completed', () => {
    const html = renderToStaticMarkup(
      React.createElement(DhikrFlowModal, {
        isOpen: true,
        onClose: vi.fn(),
        duas: mockDuas,
        initialIndex: 0,
        checked: { 'dua-100': true }, // already checked
        onToggle: vi.fn(),
        dark: false,
        soundEnabled: false,
      })
    );

    expect(html).not.toContain('Complete all (100×)');
  });
});
