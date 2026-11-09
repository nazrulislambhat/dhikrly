import { expect, test, type Page, type Route } from '@playwright/test';
import surahsData from '../data/surahs.json';

/**
 * Generates valid MPEG-1 Layer III frames (128kbps, 44.1kHz, stereo, 417 bytes/frame)
 * so Chromium's audio element decodes & plays locally from CacheStorage blobs without errors.
 */
function createValidSilentMp3(frameCount = 8): Uint8Array {
  const frameSize = 417;
  const total = frameCount * frameSize;
  const buf = new Uint8Array(total);
  for (let f = 0; f < frameCount; f++) {
    const offset = f * frameSize;
    buf[offset] = 0xff;
    buf[offset + 1] = 0xfb;
    buf[offset + 2] = 0x90;
    buf[offset + 3] = 0x00;
  }
  return buf;
}

const VALID_MP3_BYTES = createValidSilentMp3(12); // ~5 KB genuine multi-frame MP3

function computeGlobalAyah(surahNum: number, ayahNum: number): number {
  let offset = 0;
  for (const s of surahsData) {
    if (s.number < surahNum) offset += s.numberOfAyahs;
    else break;
  }
  return offset + ayahNum;
}

function buildChapterEditions(surahNumber: number, reciterId: string, translationId: string) {
  const meta = surahsData.find((s) => s.number === surahNumber) ?? surahsData[107];
  const sampleArabicBySurah108 = [
    'إِنَّا أَعْطَيْنَاكَ الْكَوْثَرَ',
    'فَصَلِّ لِرَبِّكَ وَانْحَرْ',
    'إِنَّ شَانِئَكَ هُوَ الْأَبْتَرُ',
  ];
  const sampleTranslationBySurah108 = [
    'Indeed, We have granted you, [O Muhammad], al-Kawthar.',
    'So pray to your Lord and offer sacrifice [to Him alone].',
    'Indeed, your enemy is the one cut off.',
  ];

  const ayahs = Array.from({ length: meta.numberOfAyahs }, (_, idx) => {
    const numInSurah = idx + 1;
    const globalNum = computeGlobalAyah(surahNumber, numInSurah);
    return {
      number: globalNum,
      numberInSurah: numInSurah,
      text:
        surahNumber === 108
          ? sampleArabicBySurah108[idx]
          : `آية ${numInSurah} مِن ${meta.name}`,
      audio: `https://cdn.islamic.network/quran/audio/128/${reciterId}/${globalNum}.mp3`,
      page: surahNumber === 108 ? 602 : 1,
    };
  });

  return [
    { edition: { identifier: 'quran-uthmani' }, ayahs },
    {
      edition: { identifier: translationId },
      ayahs: ayahs.map((a, idx) => ({
        ...a,
        text:
          surahNumber === 108
            ? sampleTranslationBySurah108[idx]
            : `${meta.englishName} verse ${a.numberInSurah}`,
      })),
    },
    { edition: { identifier: reciterId }, ayahs },
    {
      edition: { identifier: 'en.transliteration' },
      ayahs: ayahs.map((a) => ({
        ...a,
        text: `Transliteration ${surahNumber}:${a.numberInSurah}`,
      })),
    },
  ];
}

function buildWbwPayload(surahNumber: number) {
  const meta = surahsData.find((s) => s.number === surahNumber) ?? surahsData[107];
  return {
    verses: Array.from({ length: meta.numberOfAyahs }, (_, idx) => ({
      verse_key: `${surahNumber}:${idx + 1}`,
      words: [
        {
          id: surahNumber * 100 + idx + 1,
          position: 1,
          text_uthmani: surahNumber === 108 && idx === 0 ? 'إِنَّا' : 'بِسْمِ',
          char_type_name: 'word',
          translation: { text: surahNumber === 108 && idx === 0 ? 'Indeed We' : 'In the name' },
          transliteration: { text: surahNumber === 108 && idx === 0 ? 'Innaa' : 'Bismi' },
        },
        {
          id: surahNumber * 100 + idx + 2,
          position: 2,
          text_uthmani: surahNumber === 108 && idx === 0 ? 'أَعْطَيْنَاكَ' : 'اللَّهِ',
          char_type_name: 'word',
          translation: { text: surahNumber === 108 && idx === 0 ? 'We have granted you' : 'Allah' },
          transliteration: { text: surahNumber === 108 && idx === 0 ? 'a‘taynaaka' : 'Allahi' },
        },
      ],
    })),
  };
}

interface MockApiController {
  holdAudioDownloads: () => void;
  releaseAudioDownloads: () => void;
}

async function installQuranMockRoutes(page: Page): Promise<MockApiController> {
  let audioHeld = false;
  let waiters: (() => void)[] = [];

  const holdAudioDownloads = () => {
    audioHeld = true;
  };
  const releaseAudioDownloads = () => {
    audioHeld = false;
    const toRelease = waiters;
    waiters = [];
    for (const resolve of toRelease) resolve();
  };

  await page.context().route('**/api/quran**', async (route: Route) => {
    const reqUrl = new URL(route.request().url());

    if (reqUrl.pathname === '/api/quran/audio') {
      if (audioHeld) {
        await new Promise<void>((resolve) => {
          waiters.push(resolve);
        });
      }

      const rangeHeader = route.request().headers()['range'];
      if (rangeHeader) {
        const m = /bytes=(\d+)-(\d*)/.exec(rangeHeader);
        const start = m ? Number(m[1]) : 0;
        const end = m?.[2]
          ? Math.min(VALID_MP3_BYTES.length - 1, Number(m[2]))
          : VALID_MP3_BYTES.length - 1;
        const slice = VALID_MP3_BYTES.slice(start, end + 1);
        await route.fulfill({
          status: 206,
          contentType: 'audio/mpeg',
          headers: {
            'Content-Range': `bytes ${start}-${end}/${VALID_MP3_BYTES.length}`,
            'Content-Length': String(slice.byteLength),
            'Accept-Ranges': 'bytes',
            ETag: '"mock-mp3-v1"',
          },
          body: Buffer.from(slice),
        });
        return;
      }

      await route.fulfill({
        status: 200,
        contentType: 'audio/mpeg',
        headers: {
          'Content-Length': String(VALID_MP3_BYTES.length),
          'Accept-Ranges': 'bytes',
          ETag: '"mock-mp3-v1"',
        },
        body: Buffer.from(VALID_MP3_BYTES),
      });
      return;
    }

    const resource = reqUrl.searchParams.get('resource');
    if (resource === 'catalog') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          surahs: surahsData,
          languages: ['en', 'ar'],
          reciters: [
            {
              identifier: 'ar.alafasy',
              language: 'ar',
              name: 'مشاري العفاسي',
              englishName: 'Mishary Rashid Alafasy',
              format: 'audio',
              type: 'versebyverse',
            },
            {
              identifier: 'ar.husary',
              language: 'ar',
              name: 'محمود خليل الحصري',
              englishName: 'Mahmoud Khalil Al-Husary',
              format: 'audio',
              type: 'versebyverse',
            },
            {
              identifier: 'ar.minshawi',
              language: 'ar',
              name: 'محمد صديق المنشاوي',
              englishName: 'Mohamed Siddiq El-Minshawi',
              format: 'audio',
              type: 'versebyverse',
            },
          ],
        }),
      });
      return;
    }

    if (resource === 'translations') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            identifier: 'en.sahih',
            language: 'en',
            name: 'Saheeh International',
            englishName: 'Saheeh International',
            format: 'text',
            type: 'translation',
          },
        ]),
      });
      return;
    }

    if (resource === 'chapter') {
      const num = Number(reqUrl.searchParams.get('number') || 1);
      const translationId = reqUrl.searchParams.get('translation') || 'en.sahih';
      const reciterId = reqUrl.searchParams.get('reciter') || 'ar.alafasy';
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(buildChapterEditions(num, reciterId, translationId)),
      });
      return;
    }

    if (resource === 'wbw') {
      const num = Number(reqUrl.searchParams.get('number') || 108);
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(buildWbwPayload(num)),
      });
      return;
    }

    await route.continue();
  });

  // Also fulfill external WBW fallback just in case clicked outside offline pack
  await page.context().route('https://api.quran.com/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ verse: { words: buildWbwPayload(108).verses[0].words } }),
    });
  });

  return { holdAudioDownloads, releaseAudioDownloads };
}

test.describe('Offline Qur’an Download Package & Storage Manager E2E', () => {
  test('full end-to-end flow: storage quota parity, pause/resume/cancel, offline audio playback, and purge', async ({
    page,
    context,
  }, testInfo) => {
    // Track Cumulative Layout Shift across Offline Qur'an workflows
    await page.addInitScript(() => {
      let cls = 0;
      (window as unknown as { __dhikrlyCls?: number }).__dhikrlyCls = 0;
      try {
        const obs = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            const shift = entry as PerformanceEntry & {
              hadRecentInput?: boolean;
              value?: number;
            };
            if (!shift.hadRecentInput && typeof shift.value === 'number') {
              cls += shift.value;
              (window as unknown as { __dhikrlyCls?: number }).__dhikrlyCls = cls;
            }
          }
        });
        obs.observe({ type: 'layout-shift', buffered: true });
      } catch {
        // unsupported PerformanceObserver entry type
      }
    });

    const mocks = await installQuranMockRoutes(page);

    // 1. Open Settings -> Offline Qur'an tab
    await page.goto('/settings?tab=offline-quran', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('storage-estimate-label')).toBeVisible();

    // Verify no horizontal overflow on current viewport (Desktop or Mobile)
    const overflowCheck = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1,
    );
    expect(overflowCheck).toBe(true);

    // Wait for navigator.storage.estimate() to resolve in Storage Inspector
    await expect(page.getByTestId('storage-estimate-label')).not.toHaveText(
      'Checking device storage…',
    );

    // Verify reported storage estimate matches navigator.storage.estimate() format
    const estimateLabelText = await page.getByTestId('storage-estimate-label').textContent();
    const browserEst = await page.evaluate(async () => {
      if (!navigator.storage?.estimate) return null;
      return navigator.storage.estimate();
    });
    if (browserEst && typeof browserEst.quota === 'number') {
      expect(estimateLabelText).toContain('used of');
    }

    // Check WCAG touch target sizing (>= 44px height) on primary controls
    const downloadAllBtnBox = await page.getByTestId('download-all-trigger').boundingBox();
    expect(downloadAllBtnBox).not.toBeNull();
    expect(downloadAllBtnBox!.height).toBeGreaterThanOrEqual(44);

    // Test "Download All" confirmation with size estimate before confirm
    await page.getByTestId('download-all-trigger').click();
    await expect(
      page.getByRole('region', { name: "Confirm full Qur'an download" }),
    ).toBeVisible();
    await expect(page.getByText(/6,236 Āyāt/)).toBeVisible();
    await page.getByRole('button', { name: 'Cancel' }).click();

    // Test Juz tab + Pause / Resume / Cancel on Juz 30 (only run heavy queue pause/cancel check on desktop to keep suite brisk)
    if (testInfo.project.name === 'chromium-desktop') {
      await page.getByRole('tab', { name: 'Juz (30)' }).click();
      mocks.holdAudioDownloads();
      await page.getByTestId('download-juz-30').click();
      const juzPauseBtn = page.getByRole('button', { name: /Pause Juz 30/i });
      await expect(juzPauseBtn).toBeVisible();
      await juzPauseBtn.click();
      await expect(page.getByRole('button', { name: /Resume Juz 30/i })).toBeVisible();
      await page.getByRole('button', { name: /Cancel Juz 30/i }).click();
      await expect(page.getByTestId('download-juz-30')).toBeVisible();
      mocks.releaseAudioDownloads();
      await page.getByRole('tab', { name: 'Surahs (114)' }).click();
    }

    // 2. Search & Download Surah 108 (Al-Kawthar, 3 ayahs) with Pause -> Resume -> Complete
    const searchInput = page.getByLabel('Filter Surahs by name or number');
    await searchInput.fill('108');
    await expect(page.getByTestId('offline-surah-row-108')).toBeVisible();

    mocks.holdAudioDownloads();
    await page.getByTestId('download-surah-108').click();

    // Pause while downloading
    const pauseSurahBtn = page.getByRole('button', { name: 'Pause download of Al-Kawthar' });
    await expect(pauseSurahBtn).toBeVisible();
    await pauseSurahBtn.click();
    await expect(page.getByTestId('offline-surah-row-108').getByText(/Paused/i)).toBeVisible();

    // Release gate & Resume download to completion
    mocks.releaseAudioDownloads();
    await page.getByRole('button', { name: 'Resume download of Al-Kawthar' }).click();

    // Verify Downloaded badge + screen-reader aria-live announcement
    await expect(page.getByTestId('offline-surah-row-108').getByText('Downloaded')).toBeVisible();
    await expect(page.locator('[role="status"][aria-live="polite"]')).toContainText(
      /Al-Kawthar downloaded completely/i,
    );

    // Check Storage Inspector shows per-reciter & per-Surah breakdown > 0 B
    await page.getByRole('tab', { name: 'Storage Inspector' }).click();
    await expect(page.getByRole('heading', { name: 'Mishary Rashid Alafasy' })).toBeVisible();
    await expect(page.getByText('108. Al-Kawthar')).toBeVisible();
    const packBytesText = await page.getByTestId('offline-packs-bytes').textContent();
    expect(packBytesText?.trim()).not.toBe('0 B');

    // 3. Visit /quran online briefly so Service Worker + initial assets cache cleanly, then verify index badge
    await page.goto('/quran', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('quran-offline-header-btn')).toBeVisible();

    // Check modal keyboard accessibility (open, Esc close, focus restore)
    await page.getByTestId('quran-offline-header-btn').focus();
    await page.getByTestId('quran-offline-header-btn').click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();

    // Open expandable Surah Index & verify "Offline" badge appears for Surah 108
    await page.getByTestId('toggle-surah-index-btn').click();
    await expect(page.getByTestId('surah-index-badge-108')).toBeVisible();

    // 4. GO OFFLINE via browser context (DevTools Offline equivalent)
    await context.setOffline(true);
    const isOnlineNow = await page.evaluate(() => navigator.onLine);
    expect(isOnlineNow).toBe(false);

    // Switch to Surah 108 while completely offline!
    await page.getByTestId('surah-index-item-108').click();
    await expect(page.getByRole('heading', { name: 'Al-Kawthar' })).toBeVisible();
    await expect(page.getByTestId('active-surah-offline-badge')).toHaveText(/Offline Ready/);
    await expect(page.getByText('إِنَّا أَعْطَيْنَاكَ الْكَوْثَرَ')).toBeVisible();
    await expect(
      page.getByText('Indeed, We have granted you, [O Muhammad], al-Kawthar.'),
    ).toBeVisible();

    // Verify Word-by-Word offline lookup works with zero network requests
    await page.locator('[data-word-key="108:1:0"]').click();
    await expect(page.getByRole('dialog', { name: 'Word analysis' })).toBeVisible();
    await expect(page.getByText('Indeed We')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Word analysis' })).toBeHidden();

    // Click Listen on Verse 1 while offline and verify `<audio>` resolves to local `blob:` URL & plays cleanly
    await page.getByRole('button', { name: 'Play verse 1' }).click();
    const audioElement = page.locator('audio');
    await expect
      .poll(async () => audioElement.evaluate((el: HTMLAudioElement) => el.currentSrc || el.src))
      .toMatch(/^blob:/);

    const playbackHealthy = await audioElement.evaluate(async (el: HTMLAudioElement) => {
      // Wait briefly for buffered metadata / play attempt
      await new Promise((r) => setTimeout(r, 150));
      return {
        src: el.src,
        hasError: Boolean(el.error),
      };
    });
    expect(playbackHealthy.src.startsWith('blob:')).toBe(true);
    expect(playbackHealthy.hasError).toBe(false);
    await expect(page.getByText(/Audio could not be played/i)).toHaveCount(0);

    // 5. Go back online -> Purge Surah 108 -> Verify immediate removal from UI + CacheStorage + IndexedDB
    await context.setOffline(false);
    await page.goto('/settings?tab=offline-quran', { waitUntil: 'domcontentloaded' });
    await page.getByLabel('Filter Surahs by name or number').fill('108');
    await expect(page.getByTestId('offline-surah-row-108').getByText('Downloaded')).toBeVisible();

    await page.getByTestId('purge-surah-108').click();
    await expect(page.getByRole('alertdialog')).toBeVisible();
    await page.getByTestId('confirm-purge-btn').click();

    await expect(
      page.getByTestId('offline-surah-row-108').getByText('Not downloaded'),
    ).toBeVisible();
    await expect(page.getByTestId('offline-packs-bytes')).toHaveText('0 B');

    // Verify both CacheStorage ('dhikrly-quran-audio-v2') and IndexedDB ('dhikrly_offline_quran_v2') are purged
    const storageCleared = await page.evaluate(async () => {
      const audioCache = await caches.open('dhikrly-quran-audio-v2');
      const audioKeys = await audioCache.keys();

      const idbKeyCount = await new Promise<number>((resolve) => {
        const req = indexedDB.open('dhikrly_offline_quran_v2');
        req.onerror = () => resolve(-1);
        req.onsuccess = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains('offline_packs')) {
            db.close();
            resolve(0);
            return;
          }
          const tx = db.transaction('offline_packs', 'readonly');
          const keysReq = tx.objectStore('offline_packs').getAllKeys();
          keysReq.onsuccess = () => {
            const keys = (keysReq.result as unknown[]).map(String);
            db.close();
            resolve(
              keys.filter((k) => k.startsWith('pack:text:') || k.startsWith('pack:audio:')).length,
            );
          };
          keysReq.onerror = () => {
            db.close();
            resolve(-1);
          };
        };
      });

      return { audioKeyCount: audioKeys.length, idbKeyCount };
    });

    expect(storageCleared).toEqual({ audioKeyCount: 0, idbKeyCount: 0 });

    const finalCls = await page.evaluate(
      () => (window as unknown as { __dhikrlyCls?: number }).__dhikrlyCls ?? 0,
    );
    expect(finalCls).toBeLessThan(0.1);
  });
});
