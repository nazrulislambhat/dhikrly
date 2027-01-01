import 'package:dhikrly_core/dhikrly_core.dart';
import 'support.dart';

void run() {
  group('mushaf', () {
    test('surahs start where the printed muṣḥaf starts them', () {
      expect(surahStartPage(1), 1);
      expect(surahStartPage(2), 2);
      expect(surahStartPage(36), 440);
      expect(surahStartPage(114), 604);
    });
    test('page 50 holds the end of al-Baqarah and the start of Āl ʿImrān', () {
      expect(surahsOnPage(50).join(','), '2,3');
    });
    test('page 604 lists the last three surahs, and 111 which may end on 603', () {
      expect(surahsOnPage(604).join(','), '111,112,113,114');
    });
    test('juz of a verse', () {
      expect(juzOfVerse(1, 1), 1);
      expect(juzOfVerse(2, 141), 1);
      expect(juzOfVerse(2, 142), 2);
      expect(juzOfVerse(114, 6), 30);
    });
    test('Arabic digits', () => expect(arabicNumber(286), '٢٨٦'));
    test('basmalah moves off verse 1, not in al-Fātiḥah', () {
      const b = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';
      expect(withoutBasmala(2, 1, '$b الٓمٓ'), 'الٓمٓ');
      expect(withoutBasmala(1, 1, b), b);
      expect(withoutBasmala(2, 2, 'ذَٰلِكَ'), 'ذَٰلِكَ');
    });
  });
}
