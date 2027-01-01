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
    test('anything else is empty, not an error', () {
      expect(chapterWords(null).isEmpty, true);
      expect(chapterWords({'verses': 'x'}).isEmpty, true);
    });
  });
}
