import { expect, test } from '@playwright/test';

test.describe('Qur’an single reader parity', () => {
  test('coerces legacy mushaf viewMode to the verse reader, keeps Hifz mode, and applies font sizes', async ({ page }) => {
    await page.addInitScript(() => {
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

    await page.route('**/api/quran**', async (route) => {
      const url = new URL(route.request().url());
      const resource = url.searchParams.get('resource');
      if (resource === 'surahs') {
        await route.fulfill({
          json: [
            {
              number: 1,
              name: 'سُورَةُ ٱلْفَاتِحَةِ',
              englishName: 'Al-Faatiha',
              englishNameTranslation: 'The Opening',
              numberOfAyahs: 1,
              revelationType: 'Meccan',
            },
          ],
        });
        return;
      }
      if (resource === 'languages') {
        await route.fulfill({ json: ['en'] });
        return;
      }
      if (resource === 'translations') {
        await route.fulfill({
          json: [
            {
              identifier: 'en.sahih',
              name: 'Saheeh International',
              englishName: 'Saheeh International',
              language: 'en',
              type: 'translation',
              format: 'text',
            },
          ],
        });
        return;
      }
      if (resource === 'reciters') {
        await route.fulfill({
          json: [
            {
              identifier: 'ar.alafasy',
              name: 'Alafasy',
              englishName: 'Mishary Rashid Alafasy',
              language: 'ar',
              type: 'versebyverse',
              format: 'audio',
            },
          ],
        });
        return;
      }
      if (resource === 'chapter') {
        await route.fulfill({
          json: [
            {
              number: 1,
              name: 'سُورَةُ ٱلْفَاتِحَةِ',
              englishName: 'Al-Faatiha',
              englishNameTranslation: 'The Opening',
              numberOfAyahs: 1,
              revelationType: 'Meccan',
              edition: { identifier: 'quran-uthmani', name: 'Uthmani', englishName: 'Uthmani', language: 'ar', type: 'quran', format: 'text' },
              ayahs: [{ number: 1, numberInSurah: 1, text: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ', page: 1 }],
            },
            {
              number: 1,
              name: 'سُورَةُ ٱلْفَاتِحَةِ',
              englishName: 'Al-Faatiha',
              englishNameTranslation: 'The Opening',
              numberOfAyahs: 1,
              revelationType: 'Meccan',
              edition: { identifier: 'en.sahih', name: 'Saheeh International', englishName: 'Saheeh International', language: 'en', type: 'translation', format: 'text' },
              ayahs: [{ number: 1, numberInSurah: 1, text: 'In the name of Allah, the Entirely Merciful, the Especially Merciful.', page: 1 }],
            },
            {
              number: 1,
              name: 'سُورَةُ ٱلْفَاتِحَةِ',
              englishName: 'Al-Faatiha',
              englishNameTranslation: 'The Opening',
              numberOfAyahs: 1,
              revelationType: 'Meccan',
              edition: { identifier: 'ar.alafasy', name: 'Alafasy', englishName: 'Mishary Rashid Alafasy', language: 'ar', type: 'versebyverse', format: 'audio' },
              ayahs: [{ number: 1, numberInSurah: 1, text: '', audio: 'https://example.com/1.mp3', page: 1 }],
            },
            {
              number: 1,
              name: 'سُورَةُ ٱلْفَاتِحَةِ',
              englishName: 'Al-Faatiha',
              englishNameTranslation: 'The Opening',
              numberOfAyahs: 1,
              revelationType: 'Meccan',
              edition: { identifier: 'en.transliteration', name: 'Transliteration', englishName: 'Transliteration', language: 'en', type: 'transliteration', format: 'text' },
              ayahs: [{ number: 1, numberInSurah: 1, text: 'Bismillaahir Rahmaanir Raheem', page: 1 }],
            },
            {
              number: 1,
              name: 'سُورَةُ ٱلْفَاتِحَةِ',
              englishName: 'Al-Faatiha',
              englishNameTranslation: 'The Opening',
              numberOfAyahs: 1,
              revelationType: 'Meccan',
              edition: { identifier: 'ur.jalandhry', name: 'Jalandhry', englishName: 'Jalandhry', language: 'ur', type: 'translation', format: 'text' },
              ayahs: [{ number: 1, numberInSurah: 1, text: 'شروع اللہ کے نام سے جو بڑا مہربان نہایت رحم والا ہے۔', page: 1 }],
            },
          ],
        });
        return;
      }
      await route.fulfill({ json: {} });
    });

    await page.goto('/quran', { waitUntil: 'domcontentloaded' });

    // Muṣḥaf switcher is gone; Hifz mode stays available.
    await expect(page.getByText('Muṣḥaf pages')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Hifz mode' })).toBeVisible();

    // Verse renders inline with transliteration and translations.
    await expect(page.getByTestId('reader-translit-1-1')).toBeVisible();
    await expect(page.getByTestId('reader-translation-en-1-1')).toBeVisible();
    await expect(page.getByTestId('reader-translation-ur-1-1')).toBeVisible();

    // Settings drawer opens with scrim and updates sizes live.
    await page.getByRole('button', { name: 'Open Quran settings' }).click();
    const translationSlider = page.getByTestId('translation-font-size-slider');
    await translationSlider.fill('22');
    await translationSlider.dispatchEvent('change');
    await page.keyboard.press('Escape');

    const enFontSize = await page.getByTestId('reader-translation-en-1-1').evaluate((el) => getComputedStyle(el).fontSize);
    expect(enFontSize).toBe('22px');
  });
});
