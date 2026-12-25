import 'package:dhikrly_core/dhikrly_core.dart';
import 'support.dart';

void run() {
  group('juz', () {
    test('thirty parts cover all 6,236 verses once', () {
      var total = 0;
      for (var j = 1; j <= 30; j++) {
        total += juzVerseCount(j);
      }
      expect(total, 6236);
    });
    test('juz 1 is al-Fatihah and al-Baqarah to 141', () {
      expect(juzSegments(1).map((g) => '${g.surah}:${g.from}-${g.to}').join(','), '1:1-7,2:1-141');
    });
    test('juz 30 runs from an-Naba to an-Nas', () {
      final g = juzSegments(30);
      expect(g.first.surah, 78);
      expect(g.last.surah, 114);
      expect(g.length, 37);
    });
  });
}
