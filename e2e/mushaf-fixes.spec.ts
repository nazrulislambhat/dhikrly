import { expect, test } from '@playwright/test';

function buildMushafPagePayload(page: number) {
  // Construct realistic multi-surah / page responses for pages 1, 2, 3, 440 (Surah 36), and 604 (Surahs 112-114)
  const makeVerse = (surahNum: number, ayahNum: number, globalNum: number, arabic: string, en: string, ur: string) => ({
    surahNum,
    ayahNum,
    globalNum,
    arabic,
    en,
    ur,
    tr: `Translit ${surahNum}:${ayahNum} Bismillaahir Rahmaan`,
  });

  let rows = Array.from({ length: 7 }, (_, i) =>
    makeVerse(
      1,
      i + 1,
      i + 1,
      `بِسْمِ اللّٰهِ آية ${i + 1}`,
      `Page ${page} English translation for verse ${i + 1}.`,
      `صفحہ ${page} اردو ترجمہ آیت ${i + 1}۔`,
    ),
  );

  if (page === 2) {
    rows = Array.from({ length: 5 }, (_, i) =>
      makeVerse(
        2,
        i + 1,
        7 + i + 1,
        `الم آية ${i + 1}`,
        `Al-Baqarah English verse ${i + 1}.`,
        `سورۃ البقرہ اردو ترجمہ آیت ${i + 1}۔`,
      ),
    );
  } else if (page === 3) {
    rows = Array.from({ length: 11 }, (_, i) =>
      makeVerse(
        2,
        i + 6,
        12 + i + 1,
        `إِنَّ الَّذِينَ آية ${i + 6}`,
        `Al-Baqarah English verse ${i + 6}.`,
        `سورۃ البقرہ اردو ترجمہ آیت ${i + 6}۔`,
      ),
    );
  } else if (page === 440) {
    rows = Array.from({ length: 12 }, (_, i) =>
      makeVerse(
        36,
        i + 1,
        3705 + i + 1,
        `يس آية ${i + 1}`,
        `Ya-Sin English verse ${i + 1}.`,
        `سورۃ یٰس اردو ترجمہ آیت ${i + 1}۔`,
      ),
    );
  } else if (page === 604) {
    rows = [
      makeVerse(112, 1, 6222, 'قُلْ هُوَ اللّٰهُ أَحَدٌ', 'Say, "He is Allah, [who is] One,"', 'کہو کہ وہ (ذات پاک جس کا نام) الله (ہے) ایک ہے۔'),
      makeVerse(112, 2, 6223, 'اللّٰهُ الصَّمَدُ', 'Allah, the Eternal Refuge.', 'معبود برحق جو بےنیاز ہے۔'),
      makeVerse(112, 3, 6224, 'لَمْ يَلِدْ وَلَمْ يُولَدْ', 'He neither begets nor is born,', 'نہ کسی کا باپ ہے اور نہ کسی کا بیٹا ہے۔'),
      makeVerse(112, 4, 6225, 'وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ', 'Nor is there to Him any equivalent.', 'اور کوئی اس کا ہمسر نہیں۔'),
      makeVerse(113, 1, 6226, 'قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ', 'Say, "I seek refuge in the Lord of daybreak"', 'کہو کہ میں صبح کے پروردگار کی پناہ مانگتا ہوں۔'),
      makeVerse(113, 2, 6227, 'مِن شَرِّ مَا خَلَقَ', 'From the evil of that which He created', 'ہر چیز کی بدی سے جو اس نے پیدا کی۔'),
      makeVerse(113, 3, 6228, 'وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ', 'And from the evil of darkness when it settles', 'اور شب تاریک کی برائی سے جب اس کا اندھیرا چھا جائے۔'),
      makeVerse(113, 4, 6229, 'وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ', 'And from the evil of the blowers in knots', 'اور گنڈوں پر پھونکنے والیوں کی برائی سے۔'),
      makeVerse(114, 1, 6231, 'قُلْ أَعُوذُ بِرَبِّ النَّاسِ', 'Say, "I seek refuge in the Lord of mankind,', 'کہو کہ میں لوگوں کے پروردگار کی پناہ مانگتا ہوں۔'),
      makeVerse(114, 2, 6232, 'مَلِكِ النَّاسِ', 'The Sovereign of mankind.', 'لوگوں کے حقیقی بادشاہ کی۔'),
    ];
  }

  const surahNames: Record<number, { name: string; englishName: string; englishNameTranslation: string; revelationType: string; numberOfAyahs: number }> = {
    1: { name: 'سُورَةُ ٱلْفَاتِحَةِ', englishName: 'Al-Faatiha', englishNameTranslation: 'The Opening', revelationType: 'Meccan', numberOfAyahs: 7 },
    2: { name: 'سُورَةُ البَقَرَةِ', englishName: 'Al-Baqara', englishNameTranslation: 'The Cow', revelationType: 'Medinan', numberOfAyahs: 286 },
    36: { name: 'سُورَةُ يسٓ', englishName: 'Yaseen', englishNameTranslation: 'Yaseen', revelationType: 'Meccan', numberOfAyahs: 83 },
    112: { name: 'سُورَةُ الإِخْلَاصِ', englishName: 'Al-Ikhlaas', englishNameTranslation: 'Sincerity', revelationType: 'Meccan', numberOfAyahs: 4 },
    113: { name: 'سُورَةُ الفَلَقِ', englishName: 'Al-Falaq', englishNameTranslation: 'The Dawn', revelationType: 'Meccan', numberOfAyahs: 5 },
    114: { name: 'سُورَةُ النَّاسِ', englishName: 'An-Naas', englishNameTranslation: 'Mankind', revelationType: 'Meccan', numberOfAyahs: 6 },
  };

  const toAyahs = (field: 'arabic' | 'en' | 'ur' | 'tr' | 'audio') =>
    rows.map((r) => ({
      number: r.globalNum,
      numberInSurah: r.ayahNum,
      text: field === 'audio' ? '' : r[field],
      ...(field === 'audio'
        ? { audio: `https://cdn.islamic.network/quran/audio/128/ar.alafasy/${r.globalNum}.mp3` }
        : {}),
      page,
      surah: {
        number: r.surahNum,
        ...surahNames[r.surahNum],
      },
    }));

  return {
    editions: [
      { edition: { identifier: 'quran-uthmani' }, ayahs: toAyahs('arabic') },
      { edition: { identifier: 'en.sahih' }, ayahs: toAyahs('en') },
      { edition: { identifier: 'ar.alafasy' }, ayahs: toAyahs('audio') },
      { edition: { identifier: 'ur.jalandhry' }, ayahs: toAyahs('ur') },
      { edition: { identifier: 'en.transliteration' }, ayahs: toAyahs('tr') },
    ],
    indopak: rows.map((r) => ({
      verse_key: `${r.surahNum}:${r.ayahNum}`,
      text_indopak: r.arabic,
    })),
  };
}

test.describe('Muṣḥaf reader fixes', () => {
  test('continuous recitation default, English & Urdu below Arabic, jump-free flip, and Surah selection in Muṣḥaf', async ({ page }) => {
    await page.addInitScript(() => {
      // Simulate pre-existing user localStorage from before continuous default migration
      localStorage.setItem(
        'quran_settings_v1',
        JSON.stringify({
          language: 'en',
          translation: 'en.sahih',
          reciter: 'ar.alafasy',
          playbackMode: 'verse',
          autoPlayNext: false,
          viewMode: 'mushaf',
          surah: 1,
        }),
      );
    });

    await page.context().route('**/api/quran**', async (route) => {
      const url = new URL(route.request().url());
      const resource = url.searchParams.get('resource');
      if (resource === 'languages') {
        await route.fulfill({ json: ['en', 'ur'] });
        return;
      }
      if (resource === 'translations') {
        await route.fulfill({
          json: [
            { identifier: 'en.sahih', name: 'Saheeh International', englishName: 'Saheeh International', language: 'en', type: 'translation', format: 'text' },
            { identifier: 'ur.jalandhry', name: 'Jalandhry', englishName: 'Fateh Muhammad Jalandhari', language: 'ur', type: 'translation', format: 'text' },
          ],
        });
        return;
      }
      if (resource === 'reciters') {
        await route.fulfill({
          json: [
            { identifier: 'ar.alafasy', name: 'Alafasy', englishName: 'Mishary Rashid Alafasy', language: 'ar', type: 'versebyverse', format: 'audio' },
          ],
        });
        return;
      }
      if (resource === 'page') {
        const num = Number(url.searchParams.get('number') || 1);
        if (num === 2) {
          // Small realistic delay so we verify stale-while-revalidate keeps content visible without skeleton jump
          await new Promise((r) => setTimeout(r, 80));
        }
        await route.fulfill({ json: buildMushafPagePayload(num) });
        return;
      }
      if (resource === 'chapter') {
        const num = Number(url.searchParams.get('number') || 1);
        const startPage = num === 36 ? 440 : num >= 112 ? 604 : num === 2 ? 2 : 1;
        await route.fulfill({
          json: [
            { edition: { identifier: 'quran-uthmani' }, ayahs: [{ number: 1, numberInSurah: 1, text: 'بِسْمِ اللّٰهِ', page: startPage }] },
            { edition: { identifier: 'en.sahih' }, ayahs: [{ number: 1, numberInSurah: 1, text: `Chapter ${num} English`, page: startPage }] },
            { edition: { identifier: 'ar.alafasy' }, ayahs: [{ number: 1, numberInSurah: 1, text: '', audio: 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/1.mp3', page: startPage }] },
            { edition: { identifier: 'ur.jalandhry' }, ayahs: [{ number: 1, numberInSurah: 1, text: `سورۃ ${num} اردو`, page: startPage }] },
          ],
        });
        return;
      }
      if (resource === 'segments') {
        await route.fulfill({ json: { segments: {} } });
        return;
      }
      await route.continue();
    });

    await page.goto('/quran', { waitUntil: 'domcontentloaded' });

    // 1. Continuous recitation is ON by default (even migrating prior 'verse' default)
    const continuousBtn = page.getByTestId('mushaf-continuous-toggle');
    await expect(continuousBtn).toBeVisible();
    await expect(continuousBtn).toHaveAttribute('aria-pressed', 'true');

    // 2. Every ayah has its transliteration + English & Urdu directly under it (before the next ayah)
    const mushafSection = page.getByLabel(/Mushaf page 1/);
    await expect(mushafSection).toBeVisible();
    await expect(mushafSection.getByTestId('mushaf-translit-1-1')).toBeVisible();
    await expect(mushafSection.getByTestId('mushaf-translation-en-1-1')).toBeVisible();
    await expect(mushafSection.getByTestId('mushaf-translation-ur-1-1')).toBeVisible();

    const inlineGeometry = await mushafSection.evaluate(() => {
      const ayah1 = document.querySelector('[data-ayah-key="1:1"]');
      const ayah2 = document.querySelector('[data-ayah-key="1:2"]');
      const arabic1 = ayah1?.querySelector('[lang="ar"]');
      const translit1 = document.querySelector('[data-testid="mushaf-translit-1-1"]');
      const en1 = document.querySelector('[data-testid="mushaf-translation-en-1-1"]');
      const ur1 = document.querySelector('[data-testid="mushaf-translation-ur-1-1"]');
      return {
        ayah1ContainsTranslit: Boolean(ayah1 && translit1 && ayah1.contains(translit1)),
        ayah1ContainsEn: Boolean(ayah1 && en1 && ayah1.contains(en1)),
        ayah1ContainsUr: Boolean(ayah1 && ur1 && ayah1.contains(ur1)),
        arabicBottom: arabic1?.getBoundingClientRect().bottom ?? 0,
        translitTop: translit1?.getBoundingClientRect().top ?? 0,
        enTop: en1?.getBoundingClientRect().top ?? 0,
        urBottom: ur1?.getBoundingClientRect().bottom ?? 0,
        ayah2Top: ayah2?.getBoundingClientRect().top ?? 0,
      };
    });
    expect(inlineGeometry.ayah1ContainsTranslit).toBe(true);
    expect(inlineGeometry.ayah1ContainsEn).toBe(true);
    expect(inlineGeometry.ayah1ContainsUr).toBe(true);
    expect(inlineGeometry.translitTop).toBeGreaterThanOrEqual(inlineGeometry.arabicBottom - 2);
    expect(inlineGeometry.enTop).toBeGreaterThanOrEqual(inlineGeometry.translitTop);
    expect(inlineGeometry.ayah2Top).toBeGreaterThanOrEqual(inlineGeometry.urBottom - 2);

    // 2b. Qur'an settings controls font sizes for transliteration and translations dynamically
    await page.getByLabel('Open Quran settings').click();
    const translitSlider = page.getByTestId('transliteration-font-size-slider');
    const translationSlider = page.getByTestId('translation-font-size-slider');
    await expect(translitSlider).toBeVisible();
    await expect(translationSlider).toBeVisible();

    await translitSlider.fill('20');
    await translitSlider.dispatchEvent('change');
    await translationSlider.fill('22');
    await translationSlider.dispatchEvent('change');
    await page.keyboard.press('Escape');

    const updatedSizes = await mushafSection.evaluate(() => {
      const tr = document.querySelector('[data-testid="mushaf-translit-1-1"]');
      const en = document.querySelector('[data-testid="mushaf-translation-en-1-1"]');
      const ur = document.querySelector('[data-testid="mushaf-translation-ur-1-1"]');
      return {
        trFontSize: tr ? getComputedStyle(tr).fontSize : '',
        enFontSize: en ? getComputedStyle(en).fontSize : '',
        urFontSize: ur ? getComputedStyle(ur).fontSize : '',
      };
    });
    expect(updatedSizes.trFontSize).toBe('20px');
    expect(updatedSizes.enFontSize).toBe('22px');
    expect(updatedSizes.urFontSize).toBe('25px');

    // 3. Selecting Surah 36 (Yaseen) in Mushaf works & keeps user in Mushaf mode on Page 440
    const surahSelect = page.getByTestId('mushaf-surah-select');
    await surahSelect.selectOption('36');
    await expect(surahSelect).toHaveValue('36');
    await expect(page.getByLabel('Mushaf page number')).toHaveValue('440');
    await expect(page.getByText('Ya-Sin English verse 1.')).toBeVisible();
    await expect(page.getByText('سورۃ یٰس اردو ترجمہ آیت 1۔')).toBeVisible();

    // Selecting Surah 114 (An-Naas, mid-page on shared Page 604) stays on 114 & shows Surah 114 Arabic + English + Urdu
    await surahSelect.selectOption('114');
    await expect(page.getByLabel('Mushaf page number')).toHaveValue('604');
    await expect(surahSelect).toHaveValue('114');
    await expect(page.getByText('Say, "I seek refuge in the Lord of mankind,')).toBeVisible();

    // Selecting a Surah from the Surah index drawer also keeps Mushaf view active!
    await page.getByTestId('toggle-surah-index-btn').click();
    await page.getByTestId('surah-index-item-2').click();
    await expect(surahSelect).toHaveValue('2');
    await expect(page.getByLabel('Mushaf page number')).toHaveValue('2');
    await expect(page.getByText('Al-Baqarah English verse 1.')).toBeVisible();

    // 4. Page flip keeps previous page rendered cleanly (no zero-height collapse or scroll jump)
    const activeMushafSection = page.locator('section[aria-label^="Mushaf page "]');
    const sectionHeightBefore = await activeMushafSection.evaluate((el) => el.getBoundingClientRect().height);
    expect(sectionHeightBefore).toBeGreaterThanOrEqual(420);
    // Short pages are grouped so at least 10 āyāt show; page 2 (5 āyāt) joins page 3.
    await expect(page.getByText('Al-Baqarah English verse 6.')).toBeVisible();
    await page.getByLabel('Next Mushaf page').click();
    await expect(page.getByLabel('Mushaf page number')).toHaveValue('4');
    await expect(page.getByText('Page 4 English translation for verse 1.').first()).toBeVisible();
    const sectionHeightAfter = await activeMushafSection.evaluate((el) => el.getBoundingClientRect().height);
    expect(sectionHeightAfter).toBeGreaterThanOrEqual(420);
  });
});
