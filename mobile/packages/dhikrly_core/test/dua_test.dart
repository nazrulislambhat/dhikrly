import 'package:dhikrly_core/dhikrly_core.dart';

import 'support.dart';

void run() {
  final now = DateTime(2026, 12, 25, 10);
  final ids = istighfarFormulas.map((f) => f.id).toList();
  group('duʿāʾ data', () {
    test('every situational duʿāʾ belongs to a listed situation and has a source', () {
      final keys = situations.map((s) => s.key).toSet();
      for (final d in situationalDuas) {
        expect(keys.contains(d.category), true);
        expect(d.reference.isNotEmpty && d.arabic.isNotEmpty && d.translation.isNotEmpty, true);
      }
    });
    test('situation labels carry no emoji', () {
      for (final s in situations) {
        expect(RegExp(r'[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]', unicode: true).hasMatch(s.label), false);
      }
    });
  });
  group('your own duʿāʾ', () {
    test('adds and removes, keeping the website’s fields', () {
      final added = withCustomDua(
          null, const CustomDua(id: 'custom-1', title: 'For my parents', arabic: 'رَبِّ', meaning: 'My Lord'));
      expect(added.length, 1);
      expect(added.first['ar'], 'رَبِّ');
      expect(added.first['en'], 'My Lord');
      expect(added.first['custom'], true);
      expect(added.first['category'], 'dua');
      expect(CustomDua.listFrom(added).first.title, 'For my parents');
      expect(withoutCustomDua(added, 'custom-1').length, 0);
    });
  });
  group('10,000 istighfār', () {
    test('counts, records today, and completes a round at the target', () {
      var s = IstighfarState.fromStored(null, formulaIds: ids);
      s = IstighfarState.fromStored(s.add(33, now), formulaIds: ids);
      expect(s.count, 33);
      expect(s.todayOn(now), 33);
      final near = IstighfarState.fromStored({'count': 9990, 'target': 10000, 'history': [], 'dailyHistory': {}},
          formulaIds: ids);
      final done = IstighfarState.fromStored(near.add(10, now), formulaIds: ids);
      expect(done.completedRounds, 1);
      expect(done.completedAt != null, true);
    });
    test('undo takes back the last count, reset keeps the rounds', () {
      var s = IstighfarState.fromStored(null, formulaIds: ids);
      s = IstighfarState.fromStored(s.add(10, now), formulaIds: ids);
      s = IstighfarState.fromStored(s.add(1, now), formulaIds: ids);
      s = IstighfarState.fromStored(s.undo(now), formulaIds: ids);
      expect(s.count, 10);
      expect(s.todayOn(now), 10);
      final r = IstighfarState.fromStored({...s.raw, 'completedRounds': 2}, formulaIds: ids);
      final reset = IstighfarState.fromStored(r.reset(now), formulaIds: ids);
      expect(reset.count, 0);
      expect(reset.completedRounds, 2);
    });
    test('an unknown formula falls back to astaghfirullah', () {
      expect(IstighfarState.fromStored({'selectedFormulaId': 'nope'}, formulaIds: ids).formulaId, 'astaghfirullah');
    });
  });
}
