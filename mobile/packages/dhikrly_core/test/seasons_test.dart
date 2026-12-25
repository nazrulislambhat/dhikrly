import 'package:dhikrly_core/dhikrly_core.dart';

import 'support.dart';

void run() {
  group('Ramadan', () {
    test('a day keeps the website’s fields and its own changes', () {
      var s = RamadanDay.of(null, 3).withField(null, 'fasted', true, date: '2027-02-10');
      s = RamadanDay.of(s, 3).withField(s, 'tarawih', true);
      final d = RamadanDay.of(s, 3);
      expect(d.fasted && d.tarawih, true);
      expect(d.raw['date'], '2027-02-10');
      expect(d.raw['prayersCount'], 0);
      expect(d.score, 2);
    });
    test('the khatmah ticks and unticks a juzʾ', () {
      var k = withKhatmahJuz(null, 5, true);
      k = withKhatmahJuz(k, 1, true);
      expect(khatmahJuz(k).length, 2);
      expect((k['completedJuz'] as List).first, 1);
      expect(khatmahJuz(withKhatmahJuz(k, 5, false)).length, 1);
    });
  });
  group('zakāt', () {
    test('is due at the nisāb and is 2.5% over a lunar year', () {
      final r = zakatFor(assets: 10000, debts: 1000, pricePerGram: 10, silver: true);
      expect(r.net, 9000.0);
      expectTrue((r.nisab - 6123.6).abs() < 0.01);
      expect(r.due, true);
      expectTrue((r.owed - 225).abs() < 0.001);
      expect(zakatFor(assets: 100, debts: 0, pricePerGram: 10, silver: true).due, false);
      expect(zakatFor(assets: 100000, debts: 0, pricePerGram: 0, silver: false).due, false);
    });
  });
}
