import 'package:dhikrly_core/dhikrly_core.dart';
import 'support.dart';

void run() {
  group('words', () {
    final body = {
      'verses': [
        {
          'verse_number': 5,
          'words': [
            {
              'position': 1,
              'char_type_name': 'word',
              'text_uthmani': 'إِيَّاكَ',
              'text_indopak': 'اِيَّاكَ',
              'translation': {'text': 'You Alone'}
            },
            {
              'position': 2,
              'char_type_name': 'word',
              'text_uthmani': 'نَعْبُدُ',
              'translation': {'text': 'we worship'}
            },
            {'position': 3, 'char_type_name': 'end', 'text_uthmani': '٥'},
          ],
        },
      ],
    };
    test('keeps the words and their meanings, drops the verse end', () {
      final w = chapterWords(body)[5]!;
      expect(w.map((x) => x.gloss).join('|'), 'You Alone|we worship');
      expect(w.map((x) => x.position).join(','), '1,2');
    });
    test('Indo-Pak spelling where there is one', () {
      final w = chapterWords(body)[5]!;
      expect(w[0].text, 'اِيَّاكَ');
      expect(w[1].text, 'نَعْبُدُ');
    });
    test('no Private Use Area marks, which showed as Chinese characters', () {
      // Al-Fātiḥah 1:7, words 4 and 9, as Quran.com sends them.
      final w = chapterWords({
        'verses': [
          {
            'verse_number': 7,
            'words': [
              {'position': 4, 'char_type_name': 'word', 'text_indopak': 'عَلَيۡهِمۡ \uE021ۙ\u200F'},
              {'position': 9, 'char_type_name': 'word', 'text_indopak': 'الضَّآلِّيۡنَ\uE022\u200F'},
            ],
          },
        ],
      })[7]!;
      expect(w.any((x) => RegExp(r'[\uE000-\uF8FF]').hasMatch(x.text)), false);
      expect(w[0].text.startsWith('عَلَيۡهِمۡۙ'), true);
    });
    test('anything else is empty, not an error', () {
      expect(chapterWords(null).isEmpty, true);
      expect(chapterWords({'verses': 'x'}).isEmpty, true);
    });
  });
}
