import { describe, expect, it } from 'vitest';
import page2 from '@/lib/__fixtures__/mushaf-page-2.json';
import { arabicNumber, clampPage, juzForPage, parsePageResponse, spreadFor, withoutBasmala } from '@/lib/mushaf';

describe('muṣḥaf pages', () => {
  it('pairs pages the way a printed muṣḥaf opens: odd on the right, even on the left', () => {
    expect(spreadFor(1)).toEqual([1, 2]);
    expect(spreadFor(2)).toEqual([1, 2]);
    expect(spreadFor(3)).toEqual([3, 4]);
    expect(spreadFor(604)).toEqual([603, 604]);
  });

  it('keeps page numbers inside 1 to 604', () => {
    expect(clampPage(0)).toBe(1);
    expect(clampPage(900)).toBe(604);
    expect(clampPage(Number.NaN)).toBe(1);
  });

  it('knows the juzʾ of a page', () => {
    expect(juzForPage(1)).toBe(1);
    expect(juzForPage(22)).toBe(2);
    expect(juzForPage(604)).toBe(30);
  });

  it('writes verse numbers in Arabic digits', () => {
    expect(arabicNumber(286)).toBe('٢٨٦');
  });

  it('moves the basmala off verse 1, except in al-Fātiḥah and at-Tawbah', () => {
    const basmala = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';
    expect(withoutBasmala(2, 1, `${basmala} الٓمٓ`)).toBe('الٓمٓ');
    expect(withoutBasmala(1, 1, basmala)).toBe(basmala);
    expect(withoutBasmala(2, 2, 'ذَٰلِكَ')).toBe('ذَٰلِكَ');
  });

  it('reads page 2 from the API: Al-Baqarah 1 to 5, juzʾ 1, with audio', () => {
    const page = parsePageResponse(2, page2);
    expect(page.juz).toBe(1);
    expect(page.verses.map((v) => `${v.surah}:${v.ayah}`)).toEqual(['2:1', '2:2', '2:3', '2:4', '2:5']);
    expect(page.verses[0].arabic).toBe('الٓمٓ');
    expect(page.verses[1].audio).toMatch(/\.mp3$/);
  });
});

describe('muṣḥaf page transliteration', () => {
  it('reads the transliteration edition when the API sends one', () => {
    const body = structuredClone(page2) as { editions: { edition: { identifier: string }; ayahs: { text: string }[] }[] };
    body.editions.push({
      edition: { identifier: 'en.transliteration' },
      ayahs: body.editions[0].ayahs.map((a, i) => ({ ...a, text: `line ${i + 1}` })),
    });
    const page = parsePageResponse(2, body);
    expect(page.verses.map((v) => v.transliteration)).toEqual(['line 1', 'line 2', 'line 3', 'line 4', 'line 5']);
    expect(page.verses[0].translation).not.toBe('line 1');
  });
});
