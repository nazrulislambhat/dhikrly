import 'juz.dart';

/// The Madīnah muṣḥaf: 604 pages. The page of each verse comes with the
/// Qur'an text the website serves; these are the pages each surah starts on,
/// the same list as lib/quran.ts on the website.
const mushafPages = 604;

const surahStartPages = <int>[
  1, 2, 50, 77, 106, 128, 151, 177, 187, 208, 221, 235, 249, 255, 262, 267, 282, 293, 305, 312, //
  322, 332, 342, 350, 359, 367, 377, 385, 396, 404, 411, 415, 418, 428, 434, 440, 446, 453, 458, //
  467, 477, 483, 489, 496, 499, 502, 507, 511, 515, 518, 520, 523, 526, 528, 531, 534, 537, 542, //
  545, 549, 551, 553, 554, 556, 558, 560, 562, 564, 566, 568, 570, 572, 574, 575, 577, 578, 580, //
  582, 583, 585, 586, 587, 587, 589, 590, 591, 591, 592, 593, 594, 595, 595, 596, 596, 597, 597, //
  598, 598, 599, 599, 600, 600, 601, 601, 601, 602, 602, 602, 603, 603, 603, 604, 604, 604, //
];

/// The page surah [surah] starts on.
int surahStartPage(int surah) => surah >= 1 && surah <= 114 ? surahStartPages[surah - 1] : 1;

/// The surahs with at least one verse on [page], in order. A surah that ends
/// at the top of the next surah's first page may be listed without verses on
/// it; filter by each verse's page.
List<int> surahsOnPage(int page) {
  final out = <int>[];
  for (var s = 1; s <= 114; s++) {
    final start = surahStartPage(s);
    final end = s < 114 ? surahStartPage(s + 1) : mushafPages;
    if (start <= page && page <= end) out.add(s);
  }
  return out;
}

/// The juz' that verse [surah]:[ayah] is in.
int juzOfVerse(int surah, int ayah) {
  var juz = 1;
  for (final j in juzStarts) {
    if (surah > j.surah || (surah == j.surah && ayah >= j.ayah)) juz = j.juz;
  }
  return juz;
}

const _arabicDigits = '٠١٢٣٤٥٦٧٨٩';

/// [n] in Arabic digits, as printed in a muṣḥaf.
String arabicNumber(int n) => n.toString().split('').map((c) => _arabicDigits[int.parse(c)]).join();

final _basmala = RegExp(r'^\uFEFF?\s*بِسْمِ\s+\S+\s+\S+\s+\S+\s*');

/// Verse 1 of every surah but al-Fātiḥah and at-Tawbah may carry the
/// basmalah; the page shows it on its own line instead.
String withoutBasmala(int surah, int ayah, String text) {
  final clean = text.replaceFirst('\uFEFF', '');
  if (ayah != 1 || surah == 1 || surah == 9) return clean;
  final stripped = clean.replaceFirst(_basmala, '');
  return stripped.isEmpty ? clean : stripped;
}
