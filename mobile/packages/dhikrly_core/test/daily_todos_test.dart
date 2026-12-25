import 'package:dhikrly_core/dhikrly_core.dart';

import 'support.dart';

void run() {
  group('daily list', () {
    test('starts with the website’s six', () {
      final d = DailyTodos.forDay(null, '2026-12-25');
      expect(d.items.length, 6);
      expect(d.items.first.id, 'salah_5');
      expect(d.done, 0);
    });
    test('a new day unticks everything and keeps your own items', () {
      final y = DailyTodos.forDay(null, '2026-12-24').toggled('salah_5').withCustom(' Walk ', id: 'custom_1');
      final t = DailyTodos.forDay(y.toJson(), '2026-12-25');
      expect(t.date, '2026-12-25');
      expect(t.done, 0);
      expect(t.items.last.title, 'Walk');
      expect(t.items.last.isCustom, true);
      expect(DailyTodos.forDay(y.toJson(), '2026-12-24').done, 1);
    });
    test('merges with the account like the website', () {
      final local = DailyTodos.forDay(null, '2026-12-25').toggled('quran_daily');
      final remote = DailyTodos.forDay(null, '2026-12-25').toggled('salah_5').withCustom('Call mum', id: 'custom_9');
      final m = local.mergedWith(remote.toJson());
      expect(m.done, 2);
      expect(m.items.length, 7);
      final old = DailyTodos.forDay(null, '2026-12-24').toggled('salah_5');
      expect(local.mergedWith(old.toJson()).done, 1);
      expect(local.mergedWith('junk').done, 1);
    });
    test('only your own items can be removed', () {
      final d = DailyTodos.forDay(null, '2026-12-25').withCustom('x', id: 'custom_2');
      expect(d.without('salah_5').items.length, 7);
      expect(d.without('custom_2').items.length, 6);
      expect(d.withCustom('   ', id: 'custom_3').items.length, 7);
    });
  });
}
