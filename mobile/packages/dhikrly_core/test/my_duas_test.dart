import 'package:dhikrly_core/dhikrly_core.dart';

import 'support.dart';

void run() {
  group('my duʿāʾ', () {
    test('the count is the first number before ×', () {
      expect(duaTarget('1× morning & evening'), 1);
      expect(duaTarget('100x daily · reliance upon Allah'), 100);
      expect(duaTarget('7× morning · 7× evening'), 7);
      expect(duaTarget('1000x daily · expiates sins'), 1000);
      expect(duaTarget('In hardship — never rejected'), 1);
      expect(duaTarget('After every Fard Ṣalāh · Before sleep'), 1);
    });
    test('the line under the title', () {
      MyDua d(String c) =>
          MyDua(id: 'x', title: '', ar: '', transliteration: '', en: '', source: '', countLabel: c, sessions: const []);
      expect(d('1× after Fajr').when, 'Once, after Fajr');
      expect(d('7× morning · 7× evening').when, '7 times, morning, evening');
      expect(d('100× daily').when, '100 times, daily');
      expect(d('Anytime').when, 'Anytime');
    });
    test('every duʿāʾ shown has a source and a session', () {
      expectTrue(myDuas.length >= 20, reason: '${myDuas.length}');
      expectTrue(myDuas.every((d) => d.source.isNotEmpty && d.sessions.isNotEmpty));
      expect(myDuas.map((d) => d.id).toSet().length, myDuas.length);
    });
    test('counts are kept for today only', () {
      final s = withCount({
        '2026-12-25': {'a': 5}
      }, '2026-12-26', 'b', 3);
      expect(countsOn(s, '2026-12-26')['b'], 3);
      expect(countsOn(s, '2026-12-25').isEmpty, true);
    });
  });
}
