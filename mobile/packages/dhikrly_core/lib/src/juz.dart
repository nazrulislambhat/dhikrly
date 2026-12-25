import 'practice.dart';

/// Where a juz' begins, as lib/offline/juzData.ts on the website.
class JuzStart {
  const JuzStart(this.juz, this.name, this.arabicName, this.surah, this.ayah);

  final int juz;
  final String name;
  final String arabicName;
  final int surah;
  final int ayah;
}

/// The verses of one surah inside a juz', from [from] to [to].
typedef JuzSegment = ({int surah, int from, int to});

const juzStarts = <JuzStart>[
  JuzStart(1, 'Alif-Lām-Mīm', 'الم', 1, 1),
  JuzStart(2, 'Sayaqūl', 'سَيَقُولُ', 2, 142),
  JuzStart(3, 'Tilka ’r-Rusul', 'تِلْكَ الرُّسُلُ', 2, 253),
  JuzStart(4, 'Lan Tanālū', 'لَنْ تَنَالُوا', 3, 93),
  JuzStart(5, 'Wal-Muḥṣanāt', 'وَالْمُحْصَنَاتُ', 4, 24),
  JuzStart(6, 'Lā Yuḥibb Allāh', 'لَا يُحِبُّ اللَّهُ', 4, 148),
  JuzStart(7, 'Wa Idhā Sami‘ū', 'وَإِذَا سَمِعُوا', 5, 82),
  JuzStart(8, 'Wa Law Annanā', 'وَلَوْ أَنَّنَا', 6, 111),
  JuzStart(9, 'Qāl al-Mala’u', 'قَالَ الْمَلَأُ', 7, 88),
  JuzStart(10, 'Wa ‘lamū', 'وَاعْلَمُوا', 8, 41),
  JuzStart(11, 'Ya‘tadhirūn', 'يَعْتَذِرُونَ', 9, 93),
  JuzStart(12, 'Wa Mā Min Dābbah', 'وَمَا مِنْ دَابَّةٍ', 11, 6),
  JuzStart(13, 'Wa Mā Ubarri’u', 'وَمَا أُبَرِّئُ', 12, 53),
  JuzStart(14, 'Rubamā', 'رُبَمَا', 15, 1),
  JuzStart(15, 'Subḥānalladhī', 'سُبْحَانَ الَّذِي', 17, 1),
  JuzStart(16, 'Qāl Alam', 'قَالَ أَلَمْ', 18, 75),
  JuzStart(17, 'Iqtaraba lin-Nās', 'اقْتَرَبَ لِلنَّاسِ', 21, 1),
  JuzStart(18, 'Qad Aflaḥa', 'قَدْ أَفْلَحَ', 23, 1),
  JuzStart(19, 'Wa Qālalladhīna', 'وَقَالَ الَّذِينَ', 25, 21),
  JuzStart(20, 'A’man Khalaqa', 'أَمَّنْ خَلَقَ', 27, 56),
  JuzStart(21, 'Utlu Mā Ūḥiya', 'اتْلُ مَا أُوحِيَ', 29, 46),
  JuzStart(22, 'Wa Man Yaqnut', 'وَمَنْ يَقْنُتْ', 33, 31),
  JuzStart(23, 'Wa Mā Liya', 'وَمَا لِيَ', 36, 28),
  JuzStart(24, 'Fa Man Aẓlamu', 'فَمَنْ أَظْلَمُ', 39, 32),
  JuzStart(25, 'Ilayhi Yuraddu', 'إِلَيْهِ يُرَدُّ', 41, 47),
  JuzStart(26, 'Ḥā-Mīm', 'حم', 46, 1),
  JuzStart(27, 'Qāla Fa Mā Khaṭbukum', 'قَالَ فَمَا خَطْبُكُمْ', 51, 31),
  JuzStart(28, 'Qad Sami‘allāh', 'قَدْ سَمِعَ اللَّهُ', 58, 1),
  JuzStart(29, 'Tabārakalladhī', 'تَبَارَكَ الَّذِي', 67, 1),
  JuzStart(30, '‘Amma', 'عَمَّ', 78, 1),
];

/// The surah-by-surah verse ranges of juz' [juz] (1 to 30).
List<JuzSegment> juzSegments(int juz) {
  final start = juzStarts[juz - 1];
  final next = juz < 30 ? juzStarts[juz] : null;
  final out = <JuzSegment>[];
  for (var s = start.surah; s <= (next?.surah ?? 114); s++) {
    final count = surahByNumber(s)!.numberOfAyahs;
    final from = s == start.surah ? start.ayah : 1;
    final to = next != null && s == next.surah ? next.ayah - 1 : count;
    if (to >= from) out.add((surah: s, from: from, to: to));
  }
  return out;
}

/// How many verses juz' [juz] holds.
int juzVerseCount(int juz) => juzSegments(juz).fold(0, (n, g) => n + g.to - g.from + 1);
