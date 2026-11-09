import surahsData from '@/data/surahs.json';
import type { JuzInfo, JuzSegment } from './types';

interface JuzStartMarker {
  juz: number;
  name: string;
  arabicName: string;
  surah: number;
  ayah: number;
}

const JUZ_START_MARKERS: JuzStartMarker[] = [
  { juz: 1, name: 'Alif-Lām-Mīm', arabicName: 'الم', surah: 1, ayah: 1 },
  { juz: 2, name: 'Sayaqūl', arabicName: 'سَيَقُولُ', surah: 2, ayah: 142 },
  { juz: 3, name: 'Tilka ’r-Rusul', arabicName: 'تِلْكَ الرُّسُلُ', surah: 2, ayah: 253 },
  { juz: 4, name: 'Lan Tanālū', arabicName: 'لَنْ تَنَالُوا', surah: 3, ayah: 93 },
  { juz: 5, name: 'Wal-Muḥṣanāt', arabicName: 'وَالْمُحْصَنَاتُ', surah: 4, ayah: 24 },
  { juz: 6, name: 'Lā Yuḥibb Allāh', arabicName: 'لَا يُحِبُّ اللَّهُ', surah: 4, ayah: 148 },
  { juz: 7, name: 'Wa Idhā Sami‘ū', arabicName: 'وَإِذَا سَمِعُوا', surah: 5, ayah: 82 },
  { juz: 8, name: 'Wa Law Annanā', arabicName: 'وَلَوْ أَنَّنَا', surah: 6, ayah: 111 },
  { juz: 9, name: 'Qāl al-Mala’u', arabicName: 'قَالَ الْمَلَأُ', surah: 7, ayah: 88 },
  { juz: 10, name: 'Wa ‘lamū', arabicName: 'وَاعْلَمُوا', surah: 8, ayah: 41 },
  { juz: 11, name: 'Ya‘tadhirūn', arabicName: 'يَعْتَذِرُونَ', surah: 9, ayah: 93 },
  { juz: 12, name: 'Wa Mā Min Dābbah', arabicName: 'وَمَا مِنْ دَابَّةٍ', surah: 11, ayah: 6 },
  { juz: 13, name: 'Wa Mā Ubarri’u', arabicName: 'وَمَا أُبَرِّئُ', surah: 12, ayah: 53 },
  { juz: 14, name: 'Rubamā', arabicName: 'رُبَمَا', surah: 15, ayah: 1 },
  { juz: 15, name: 'Subḥānalladhī', arabicName: 'سُبْحَانَ الَّذِي', surah: 17, ayah: 1 },
  { juz: 16, name: 'Qāl Alam', arabicName: 'قَالَ أَلَمْ', surah: 18, ayah: 75 },
  { juz: 17, name: 'Iqtaraba lin-Nās', arabicName: 'اقْتَرَبَ لِلنَّاسِ', surah: 21, ayah: 1 },
  { juz: 18, name: 'Qad Aflaḥa', arabicName: 'قَدْ أَفْلَحَ', surah: 23, ayah: 1 },
  { juz: 19, name: 'Wa Qālalladhīna', arabicName: 'وَقَالَ الَّذِينَ', surah: 25, ayah: 21 },
  { juz: 20, name: 'A’man Khalaqa', arabicName: 'أَمَّنْ خَلَقَ', surah: 27, ayah: 56 },
  { juz: 21, name: 'Utlu Mā Ūḥiya', arabicName: 'اتْلُ مَا أُوحِيَ', surah: 29, ayah: 46 },
  { juz: 22, name: 'Wa Man Yaqnut', arabicName: 'وَمَنْ يَقْنُتْ', surah: 33, ayah: 31 },
  { juz: 23, name: 'Wa Mā Liya', arabicName: 'وَمَا لِيَ', surah: 36, ayah: 28 },
  { juz: 24, name: 'Fa Man Aẓlamu', arabicName: 'فَمَنْ أَظْلَمُ', surah: 39, ayah: 32 },
  { juz: 25, name: 'Ilayhi Yuraddu', arabicName: 'إِلَيْهِ يُرَدُّ', surah: 41, ayah: 47 },
  { juz: 26, name: 'Ḥā-Mīm', arabicName: 'حم', surah: 46, ayah: 1 },
  { juz: 27, name: 'Qāla Fa Mā Khaṭbukum', arabicName: 'قَالَ فَمَا خَطْبُكُمْ', surah: 51, ayah: 31 },
  { juz: 28, name: 'Qad Sami‘allāh', arabicName: 'قَدْ سَمِعَ اللَّهُ', surah: 58, ayah: 1 },
  { juz: 29, name: 'Tabārakalladhī', arabicName: 'تَبَارَكَ الَّذِي', surah: 67, ayah: 1 },
  { juz: 30, name: '‘Amma', arabicName: 'عَمَّ', surah: 78, ayah: 1 },
];

const surahAyahCounts = new Map<number, number>(
  surahsData.map((s) => [s.number, s.numberOfAyahs]),
);

function buildJuzCatalog(): JuzInfo[] {
  return JUZ_START_MARKERS.map((marker, idx) => {
    const next = JUZ_START_MARKERS[idx + 1];
    // Exclusive upper bound
    const endMarkerSurah = next ? next.surah : 114;
    const endMarkerAyah = next ? next.ayah - 1 : surahAyahCounts.get(114) || 6;

    // If next Juz starts at ayah 1 of next.surah, previous Juz ends at final ayah of next.surah - 1
    let resolvedEndSurah = endMarkerSurah;
    let resolvedEndAyah = endMarkerAyah;
    if (next && next.ayah === 1) {
      resolvedEndSurah = next.surah - 1;
      resolvedEndAyah = surahAyahCounts.get(resolvedEndSurah) || 1;
    }

    const segments: JuzSegment[] = [];
    let totalAyahs = 0;

    for (let s = marker.surah; s <= resolvedEndSurah; s++) {
      const maxAyahs = surahAyahCounts.get(s) || 1;
      const startAyah = s === marker.surah ? marker.ayah : 1;
      const endAyah = s === resolvedEndSurah ? resolvedEndAyah : maxAyahs;
      if (endAyah >= startAyah) {
        segments.push({ surah: s, startAyah, endAyah });
        totalAyahs += endAyah - startAyah + 1;
      }
    }

    return {
      juz: marker.juz,
      name: marker.name,
      arabicName: marker.arabicName,
      segments,
      totalAyahs,
    };
  });
}

export const JUZ_CATALOG: JuzInfo[] = buildJuzCatalog();

export function getJuzInfo(juzNumber: number): JuzInfo | undefined {
  return JUZ_CATALOG.find((j) => j.juz === juzNumber);
}

export function getGlobalAyahNumber(surahNumber: number, ayahInSurah: number): number {
  let offset = 0;
  for (const s of surahsData) {
    if (s.number < surahNumber) {
      offset += s.numberOfAyahs;
    } else {
      break;
    }
  }
  return offset + ayahInSurah;
}

/**
 * Estimates total audio + metadata download size in bytes using ~78 KB average per Ayah
 * at 128kbps MP3 plus ~1.2 KB text/translation/WBW metadata per Ayah.
 */
export function estimateDownloadSizeBytes(ayahCount: number, includeText = true): number {
  const audioBytesPerAyah = 78_000;
  const metadataBytesPerAyah = includeText ? 1_200 : 0;
  return ayahCount * (audioBytesPerAyah + metadataBytesPerAyah);
}

