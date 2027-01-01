import 'package:dhikrly_core/dhikrly_core.dart';
import 'support.dart';

void run() {
  group('ramadan', () {
    test('before Ramadan 1448 it shows the coming one', () {
      final w = ramadanWhen(CivilDate(2027, 1, 1))!;
      expect(w.year, 1448);
      expect(w.running, false);
      expect(w.start.year, 2027);
      expect(w.start.month, 2);
      expect(w.length == 29 || w.length == 30, true);
    });
    test('day of Ramadan while it runs', () {
      final start = fromHijri(1448, 9, 1)!;
      final d = DateTime.utc(start.year, start.month, start.day).add(const Duration(days: 11));
      final w = ramadanWhen(CivilDate(d.year, d.month, d.day))!;
      expect(w.day, 12);
    });
    test('the odd nights of the last ten', () {
      expect(oddNights.join(','), '21,23,25,27,29');
      expect(isOddNight(27), true);
      expect(isOddNight(22), false);
    });
    test('a missed fast goes into qaḍāʾ, and comes off when marked fasted', () {
      var r = markFast(tracker: null, qada: {'fajr': 2}, day: 7, year: 1448, mark: FastMark.missed);
      expect(qadaFasts(r.qada), 1);
      expect(r.qada['fajr'], 2);
      expect(fastMarkOf(ramadanDayOf(r.tracker, 7, 1448)), FastMark.missed);
      r = markFast(tracker: r.tracker, qada: r.qada, day: 7, year: 1448, mark: FastMark.missed);
      expect(qadaFasts(r.qada), 1);
      r = markFast(tracker: r.tracker, qada: r.qada, day: 7, year: 1448, mark: FastMark.fasted);
      expect(qadaFasts(r.qada), 0);
      expect(fastMarkOf(ramadanDayOf(r.tracker, 7, 1448)), FastMark.fasted);
    });
    test('last year\'s days read as empty', () {
      final r = markFast(tracker: null, qada: null, day: 3, year: 1447, mark: FastMark.fasted);
      expect(fastMarkOf(ramadanDayOf(r.tracker, 3, 1448)), FastMark.none);
      expect(
          fastMarkOf(ramadanDayOf({
            '3': {'day': 3, 'fasted': true}
          }, 3, 1448)),
          FastMark.none);
    });
    test('other fields keep the year and the fast', () {
      final r = markFast(tracker: null, qada: null, day: 5, year: 1448, mark: FastMark.fasted);
      final t = setRamadanField(r.tracker, 5, 1448, 'tarawih', true);
      expect(ramadanDayOf(t, 5, 1448).tarawih, true);
      expect(ramadanDayOf(t, 5, 1448).fasted, true);
    });
    test('qaḍāʾ fasts never go below none', () {
      expect(qadaFasts(withQadaFasts({'fasts': 1}, -3)), 0);
      expect(qadaFasts(withQadaFasts(null, 2)), 2);
    });
  });

  group('khatmah plan', () {
    test('day 1 of 30 reads 21 pages, as ceil(604 / 30)', () {
      final p = khatmahPlan(null, year: 1448, today: 1, length: 30);
      expect(p.today, const KhatmahDay(1, 1, 21));
      expect(p.behind, 0);
      expect(p.coming.first, const KhatmahDay(2, 22, 42));
    });
    test('marking read moves the plan on and shows done for today', () {
      var s = markKhatmahRead(null, khatmahPlan(null, year: 1448, today: 1, length: 30), year: 1448, today: 1);
      final p = khatmahPlan(s, year: 1448, today: 1, length: 30);
      expect(p.doneToday, true);
      expect(p.read, 21);
      expect(p.today, const KhatmahDay(1, 1, 21));
      expect(p.coming.first.from, 22);
      s = unmarkKhatmahRead(s, p);
      expect(khatmahPlan(s, year: 1448, today: 1, length: 30).read, 0);
    });
    test('a missed day is shared over the days left', () {
      // Read through page 221 by day 11, nothing on day 12; now day 13.
      final s = {'year': 1448, 'completedPages': 221};
      final p = khatmahPlan(s, year: 1448, today: 13, length: 30);
      expect(p.today!.from, 222);
      // 383 pages over 18 days: 22 today.
      expect(p.today!.to, 243);
      expect(p.behind > 0, true);
      // The plan still ends on page 604 by day 30.
      var read = 221;
      for (var d = 13; d <= 30; d++) {
        read = khatmahPlan({'year': 1448, 'completedPages': read}, year: 1448, today: d, length: 30).today!.to;
      }
      expect(read, 604);
    });
    test('night 27 finishes by day 26, twice reads 1208 pages', () {
      expect(khatmahPlan({'goal': 'night27'}, year: 1448, today: 1, length: 30).endDay, 26);
      final t = khatmahPlan({'goal': 'twice'}, year: 1448, today: 1, length: 29);
      expect(t.total, 1208);
      expect(t.today!.to, 42);
      expect(mushafPageOf(605), 1);
      expect(mushafPageOf(604), 604);
    });
    test('last year\'s pages count as none read', () {
      final p = khatmahPlan({'year': 1447, 'completedPages': 604}, year: 1448, today: 1, length: 30);
      expect(p.read, 0);
      expect(
          withKhatmahGoal({'year': 1447, 'completedPages': 300}, KhatmahGoal.twice, year: 1448)['completedPages'], 0);
    });
    test('finished', () {
      final p = khatmahPlan({'year': 1448, 'completedPages': 604}, year: 1448, today: 28, length: 30);
      expect(p.finished, true);
      expect(p.today, null);
    });
  });
}
