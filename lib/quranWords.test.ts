import { describe, expect, it } from 'vitest';
import { asSyncWords, parseChapterWords } from '@/lib/quranWords';

describe('word-by-word words', () => {
  const body = {
    verses: [
      {
        verse_number: 5,
        words: [
          { position: 1, char_type_name: 'word', text_uthmani: 'إِيَّاكَ', text_indopak: 'اِيَّاكَ', translation: { text: 'You Alone' } },
          { position: 2, char_type_name: 'word', text_uthmani: 'نَعْبُدُ', translation: { text: 'we worship' } },
          { position: 3, char_type_name: 'end', text_uthmani: '٥' },
        ],
      },
    ],
  };

  it('keeps the words, drops the verse-end mark, prefers the Indo-Pak spelling', () => {
    const words = parseChapterWords(body);
    expect(words[5].map((w) => w.gloss)).toEqual(['You Alone', 'we worship']);
    expect(words[5][0].text).toBe('اِيَّاكَ');
    expect(words[5][1].text).toBe('نَعْبُدُ');
    expect(words[5][1].position).toBe(2);
  });

  it('gives the word-sync code the same positions', () => {
    expect(asSyncWords(parseChapterWords(body)[5]).map((w) => w.position)).toEqual([1, 2]);
  });

  it('takes out the Private Use Area marks that showed as Chinese characters', () => {
    // Al-Fātiḥah 1:7, words 4 and 9, as Quran.com sends them.
    const words = parseChapterWords({
      verses: [
        {
          verse_number: 7,
          words: [
            { position: 4, char_type_name: 'word', text_uthmani: 'عَلَيْهِمْ', text_indopak: 'عَلَيۡهِمۡ \ue021ۙ\u200f' },
            { position: 9, char_type_name: 'word', text_uthmani: 'ٱلضَّآلِّينَ', text_indopak: 'الضَّآلِّيۡنَ\ue022\u200f' },
          ],
        },
      ],
    })[7];
    expect(words.some((w) => /[\uE000-\uF8FF]/.test(w.text))).toBe(false);
    expect(words[0].text.startsWith('عَلَيۡهِمۡۙ')).toBe(true);
  });
});
