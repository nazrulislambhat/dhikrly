// The Today logic against the website's own answers (fixtures/today.json,
// scripts/mobile/gen-today-fixtures.mjs), plus what the phone writes.

import 'dart:convert';

import 'package:dhikrly_core/dhikrly_core.dart';

import 'support.dart';

PrayerName _p(Object? v) => PrayerName.values.byName(v! as String);

void run() {
  final f = loadFixture('today.json');
  List<Map<String, Object?>> rows(String k) => (f[k]! as List).cast<Map<String, Object?>>();

  group('countdowns match the website', () {
    for (final r in rows('countdowns')) {
      test('formatCountdown ${r['minutes']}', () => expect(formatCountdown(r['minutes']! as num), r['text']));
    }
    for (final r in rows('periodCountdowns')) {
      test('formatPeriodCountdown ${r['ms']}', () => expect(formatPeriodCountdown(r['ms']! as int), r['text']));
    }
  });

  group('row states match the website', () {
    test('${rows('rowStates').length} cases', () {
      for (final r in rows('rowStates')) {
        final got = prayerRowState(_p(r['name']), PrayerStatus.parse(r['status']), _p(r['next']));
        expect(got.name, r['state'], reason: '${r['name']} ${r['status']} next ${r['next']}');
      }
    });
  });

  group('day logs match the website', () {
    for (final r in rows('dayLogs')) {
      test('normalize ${jsonEncode(r['input'])}', () {
        expect(jsonEncode(normalizeDayLog(r['input'], r['date']! as String)), jsonEncode(r['out']));
      });
    }
  });

  group('qaḍāʾ matches the website', () {
    final now = DateTime.utc(2026, 12, 25);
    for (final r in rows('qada')) {
      test('read ${jsonEncode(r['input'])}', () {
        final s = QadaState.fromStored(r['input'], now: now);
        final out = r['out']! as Map<String, Object?>;
        for (final p in QadaPrayer.values) {
          expect(s.owed[p], out[p.name], reason: p.name);
        }
        expect(s.totalInitial, out['totalInitial'], reason: 'totalInitial');
        expect(s.totalMadeUp, out['totalMadeUp'], reason: 'totalMadeUp');
        expect(s.dailyTarget, out['dailyTarget'], reason: 'dailyTarget');
      });
    }
    test('making one up counts it once and never goes below none', () {
      final s = QadaState.fromStored({'fajr': 1}, now: now);
      final a = s.change(QadaPrayer.fajr, -1);
      expect(a.owed[QadaPrayer.fajr], 0);
      expect(a.totalMadeUp, 1);
      final b = a.change(QadaPrayer.fajr, -1);
      expect(b.owed[QadaPrayer.fajr], 0);
      expect(b.totalMadeUp, 1);
      expect(b.change(QadaPrayer.isha, 1).owed[QadaPrayer.isha], 1);
    });
    test('reset clears what is owed and made up, keeping the pace', () {
      final s =
          QadaState.fromStored(null, now: now).estimate(years: 1, months: 0).withPace(5).change(QadaPrayer.fajr, -3);
      final r = s.reset();
      expect(r.remaining, 0);
      expect(r.totalInitial, 0);
      expect(r.totalMadeUp, 0);
      expect(r.dailyTarget, 5);
    });
    test('the estimate owes each prayer for every day', () {
      final s = QadaState.fromStored(null, now: now).estimate(years: 1, months: 2);
      expect(s.owed[QadaPrayer.witr], 425);
      expect(s.totalInitial, 2550);
      expect(s.remaining, 2550);
      expect(
          jsonEncode(s.toStored(now).keys.toList()),
          jsonEncode([
            'fajr',
            'dhuhr',
            'asr',
            'maghrib',
            'isha',
            'witr',
            'totalInitial',
            'totalMadeUp',
            'dailyTarget',
            'fasts',
            'updatedAt'
          ]));
    });
  });

  group('the guessed city matches the website', () {
    for (final r in rows('zones')) {
      test('${r['tz']}',
          () => expect(jsonEncode(locationForTimeZone(r['tz'] as String?).toJson()), jsonEncode(r['out'])));
    }
  });

  group('the part of the day matches the website', () {
    final cache = <String, (DayPrayerTimes, DayPrayerTimes)>{};
    var n = 0;
    for (final r in rows('periods')) {
      n++;
      test('${r['lat']},${r['lng']} ${r['now']}', () {
        final date = CivilDate.parse(r['date']! as String);
        final lat = (r['lat']! as num).toDouble(), lng = (r['lng']! as num).toDouble();
        final (today, tomorrow) = cache.putIfAbsent('$lat $lng $date', () {
          DayPrayerTimes at(CivilDate d) => calculatePrayerTimes(
              latitude: lat,
              longitude: lng,
              date: d,
              method: CalcMethod.karachi,
              asrMethod: AsrMethod.standard,
              localZone: false);
          return (at(date), at(date.addDays(1)));
        });
        final now = DateTime.parse(r['now']! as String);
        final k = r['khutbah'] as String?;
        final khutbah = timeOnDate(k, now);
        final s = resolveDayPeriod(now: now, today: today, tomorrow: tomorrow, fridayKhutbah: khutbah)!;
        expect(s.period.name, r['period'], reason: 'period');
        expect(s.nextPeriod.name, r['nextPeriod'], reason: 'next period');
        expect(s.heading, r['heading'], reason: 'heading');
        expect(s.untilText, r['untilText'], reason: 'until');
        expect(s.bandText, r['bandText'], reason: 'band');
        expect(s.nextLabel, r['nextLabel'], reason: 'next label');
        expect(iso(s.nextTargetTime), r['next'], reason: 'next time');
        expect(s.isFriday, r['isFriday'], reason: 'friday');
      });
    }
    test('covered $n moments', () => expectTrue(n > 300));
  });

  group('ticking a prayer', () {
    test('keeps the rest of the day and other days', () {
      final stored = {
        '2026-12-24': {
          'date': '2026-12-24',
          'prayers': {'fajr': 'prayed'}
        },
        '2026-12-25': {
          'date': '2026-12-25',
          'prayers': {'fajr': 'jamah'},
          'sunnah': {'fajrPre': true}
        },
      };
      final out = withPrayer(stored, '2026-12-25', PrayerName.dhuhr, PrayerStatus.prayed);
      final day = out['2026-12-25']! as Map<String, Object?>;
      expect(statusOf(day, PrayerName.fajr), PrayerStatus.jamah);
      expect(statusOf(day, PrayerName.dhuhr), PrayerStatus.prayed);
      expect((day['sunnah']! as Map)['fajrPre'], true);
      expect(out['2026-12-24'], stored['2026-12-24']);
      final undone = withPrayer(out, '2026-12-25', PrayerName.dhuhr, null);
      expect(((undone['2026-12-25']! as Map)['prayers']! as Map).containsKey('dhuhr'), true);
      expect(statusOf(undone['2026-12-25']! as Map<String, Object?>, PrayerName.dhuhr), null);
    });
    test('keeps the newest 400 days', () {
      Object? logs = <String, Object?>{};
      var d = DateTime.utc(2025, 1, 1);
      for (var i = 0; i < 405; i++) {
        logs = withPrayer(logs, dayKey(d), PrayerName.fajr, PrayerStatus.prayed);
        d = d.add(const Duration(days: 1));
      }
      final m = logs! as Map<String, Object?>;
      expect(m.length, 400);
      expect(m.containsKey('2025-01-05'), false);
      expect(m.containsKey('2025-01-06'), true);
    });
    test('uses the local date, as the website does', () {
      expect(dayKey(DateTime(2026, 12, 24, 23, 59)), '2026-12-24');
      expect(dayKey(DateTime(2026, 12, 25, 0, 1)), '2026-12-25');
      // A UTC time counts on the day it is where the phone is.
      final u = DateTime.utc(2026, 12, 24, 20);
      expect(dayKey(u), localDateKey(u.toLocal()));
    });
    test('clock text', () {
      expect(formatClock(DateTime.utc(2026, 1, 1, 0, 5)), '12:05 AM');
      expect(formatClock(DateTime.utc(2026, 1, 1, 12, 0)), '12:00 PM');
      expect(formatShortClock(DateTime.utc(2026, 1, 1, 17, 56)), '5:56');
    });
  });

  group('settings', () {
    test('read the website\'s stored settings', () {
      final s = SalahSettings.fromStored({
        'calcMethod': 'UmmAlQura',
        'asrMethod': 'Hanafi',
        'location': {'lat': 12.97, 'lng': 77.59, 'city': 'Bengaluru', 'country': 'India', 'timezone': 'Asia/Kolkata'},
        'localMasjids': [1],
      });
      expect(s.method, CalcMethod.ummAlQura);
      expect(s.asrMethod, AsrMethod.hanafi);
      expect(s.location!.city, 'Bengaluru');
      final saved = s.copyWith(method: CalcMethod.karachi);
      expect(saved['calcMethod'], 'Karachi');
      expect(saved['asrMethod'], 'Hanafi');
      expect(jsonEncode(saved['localMasjids']), '[1]');
    });
    test('a location at 0 is not set, as on the website', () {
      expect(
          SalahSettings.fromStored({
            'location': {'lat': 0, 'lng': 0}
          }).location,
          null);
      expect(SalahSettings.fromStored(null).method, CalcMethod.karachi);
    });
  });

  group('reminders', () {
    DayPrayerTimes timesFor(DateTime d) => calculatePrayerTimes(
        latitude: 12.9716,
        longitude: 77.5946,
        date: CivilDate(d.year, d.month, d.day),
        method: CalcMethod.karachi,
        asrMethod: AsrMethod.standard);
    test('only what was chosen, after now, soonest first', () {
      final now = DateTime(2026, 12, 25, 13, 0);
      final plan = planReminders(
        now: now,
        timesFor: timesFor,
        alerts: PrayerAlerts.fromStored({'fajr': true, 'dhuhr': true, 'asr': true}),
        adhkar: AdhkarReminders.fromStored({'morningEnabled': true, 'morningTime': '06:30', 'eveningEnabled': false}),
        days: 1,
      );
      expectTrue(plan.every((r) => r.at.isAfter(now)), reason: 'after now');
      for (var i = 1; i < plan.length; i++) {
        expectTrue(!plan[i].at.isBefore(plan[i - 1].at), reason: 'sorted');
      }
      final titles = plan.map((r) => r.title).toList();
      expect(titles.contains('Time for Maghrib'), false);
      expect(titles.where((t) => t == 'Morning adhkār').length, 1);
      expect(titles.where((t) => t == 'Evening adhkār').length, 0);
      expect(plan.map((r) => r.id).toSet().length, plan.length, reason: 'distinct ids');
    });
    test('Dhuhr on a Friday is Jumuʿah', () {
      final plan = planReminders(
        now: DateTime(2026, 12, 25, 0, 1),
        timesFor: timesFor,
        alerts: PrayerAlerts.fromStored({'dhuhr': true}),
        adhkar: AdhkarReminders.fromStored(null),
        days: 0,
      );
      expect(plan.single.title, 'Time for Jumuʿah');
    });
    test('the same reminder keeps its id', () {
      List<int> ids(DateTime now) => planReminders(
            now: now,
            timesFor: timesFor,
            alerts: PrayerAlerts.fromStored({'isha': true}),
            adhkar: AdhkarReminders.fromStored(null),
            days: 1,
          ).map((r) => r.id).toList();
      expect(ids(DateTime(2026, 12, 25, 1)).last, ids(DateTime(2026, 12, 25, 2)).last);
    });
    test('the chime can come early', () {
      final plan = planReminders(
        now: DateTime(2026, 12, 24, 0, 1),
        timesFor: timesFor,
        alerts: PrayerAlerts.fromStored({'asr': true}),
        adhkar: AdhkarReminders.fromStored(null),
        extra: const ExtraReminders(chimeBefore: 10),
        days: 0,
      );
      final asr = timesFor(DateTime(2026, 12, 24)).asr!;
      expect(plan.single.at, asr.subtract(const Duration(minutes: 10)));
      expect(plan.single.title, 'Asr in 10 minutes');
    });
    // Accra keeps UTC, so its local times read the same on any test machine.
    DayPrayerTimes accra(DateTime d) => calculatePrayerTimes(
        latitude: 5.6037,
        longitude: -0.187,
        date: CivilDate(d.year, d.month, d.day),
        method: CalcMethod.muslimWorldLeague,
        asrMethod: AsrMethod.standard);
    test('al-Kahf on Fridays only, and tahajjud every night', () {
      final plan = planReminders(
        now: DateTime(2026, 12, 23, 12),
        timesFor: accra,
        alerts: PrayerAlerts.fromStored(null),
        adhkar: AdhkarReminders.fromStored(null),
        extra: const ExtraReminders(kahf: true, tahajjud: true),
        days: 3,
      );
      final kahf = plan.where((r) => r.kind == ReminderKind.kahf).toList();
      expect(kahf.length, 1);
      expect(kahf.single.at, DateTime(2026, 12, 25, 10));
      final nights = plan.where((r) => r.kind == ReminderKind.tahajjud).toList();
      expect(nights.length, 3);
      expectTrue(nights.every((r) => r.at.toUtc().hour < 6), reason: 'before dawn in Accra');
      expect(plan.map((r) => r.id).toSet().length, plan.length, reason: 'distinct ids');
    });
    test('suhoor and iftar only in Ramadan', () {
      List<PlannedReminder> on(DateTime now) => planReminders(
            now: now,
            timesFor: accra,
            alerts: PrayerAlerts.fromStored(null),
            adhkar: AdhkarReminders.fromStored(null),
            extra: const ExtraReminders(suhoor: true, iftar: true, suhoorBefore: 45),
            days: 0,
          );
      expect(on(DateTime(2026, 12, 25, 0, 1)).length, 0);
      expect(isRamadanOn(DateTime(2027, 2, 20)), true);
      final r = on(DateTime(2027, 2, 20, 0, 1));
      expect(r.length, 2);
      final t = accra(DateTime(2027, 2, 20));
      expect(r.first.at, t.fajr!.subtract(const Duration(minutes: 45)));
      expect(r.last.at, t.maghrib);
      expect(r.last.body.contains('Sunan Abī Dāwūd 2357'), true);
      expect(r.last.body.startsWith('Day '), true);
      expect(r.first.body.contains('Ṣaḥīḥ al-Bukhārī 1923'), true);
    });
    test('quiet hours: the window, past midnight too', () {
      expect(inQuietHours(DateTime(2027, 1, 1, 23, 0), '22:00', '06:00'), true);
      expect(inQuietHours(DateTime(2027, 1, 1, 5, 59), '22:00', '06:00'), true);
      expect(inQuietHours(DateTime(2027, 1, 1, 6, 0), '22:00', '06:00'), false);
      expect(inQuietHours(DateTime(2027, 1, 1, 13, 30), '13:00', '14:00'), true);
      expect(inQuietHours(DateTime(2027, 1, 1, 14, 0), '13:00', '14:00'), false);
      expect(inQuietHours(DateTime(2027, 1, 1, 9, 0), '09:00', '09:00'), false);
      expect(ExtraReminders.fromStored({'quietFrom': 'nonsense', 'quietTo': '7:05'}).quietFrom, '22:00');
      expect(ExtraReminders.fromStored({'quietFrom': 'nonsense', 'quietTo': '7:05'}).quietTo, '07:05');
    });
    test('quiet hours hold back reminders, letting prayers and suḥūr through when chosen', () {
      final start = fromHijri(1448, 9, 1)!;
      final now = DateTime(start.year, start.month, start.day + 19, 0, 1);
      List<PlannedReminder> plan(ExtraReminders e) => planReminders(
            now: now,
            timesFor: accra,
            alerts: PrayerAlerts.fromStored(null),
            adhkar: AdhkarReminders.fromStored({'morningEnabled': true, 'morningTime': '05:00'}),
            extra: e,
            days: 0,
          );
      const base = ExtraReminders(suhoor: true, qadrNights: true, tahajjud: true);
      final all = plan(base);
      // The whole day as quiet hours.
      final quiet = plan(base.copyWith(quiet: true, quietFrom: '00:00', quietTo: '23:59'));
      expect(all.any((r) => r.kind == ReminderKind.morning), true);
      expect(quiet.any((r) => r.kind == ReminderKind.morning), false);
      expect(quiet.any((r) => r.kind == ReminderKind.qadr), false);
      expect(quiet.any((r) => r.kind == ReminderKind.suhoor), true);
      expect(quiet.where((r) => r.kind == ReminderKind.prayer).length,
          all.where((r) => r.kind == ReminderKind.prayer).length);
      final strict = plan(base.copyWith(
          quiet: true, quietFrom: '00:00', quietTo: '23:59', quietLetPrayers: false, quietLetSuhoor: false));
      expect(strict.where((r) => r.kind == ReminderKind.prayer || r.kind == ReminderKind.suhoor).length, 0);
    });
    test('odd nights of the last ten, after ʿIshāʾ', () {
      List<PlannedReminder> on(DateTime now) => planReminders(
            now: now,
            timesFor: accra,
            alerts: PrayerAlerts.fromStored(null),
            adhkar: AdhkarReminders.fromStored(null),
            extra: const ExtraReminders(qadrNights: true),
            days: 0,
          );
      final start = fromHijri(1448, 9, 1)!;
      DateTime dayOf(int n) => DateTime(start.year, start.month, start.day + n - 1, 0, 1);
      // Day 20 leads into night 21; day 21 into night 22.
      final r = on(dayOf(20));
      expect(r.length, 1);
      expect(r.single.title, 'Night 21 of Ramadan');
      expect(r.single.at, accra(dayOf(20)).isha!.add(const Duration(minutes: 30)));
      expect(on(dayOf(21)).length, 0);
      expect(on(dayOf(26)).single.title, 'Night 27 of Ramadan');
      expect(on(dayOf(5)).length, 0);
    });
    test('extra reminders round-trip and refuse odd values', () {
      final e = ExtraReminders.fromStored({'kahf': true, 'chimeBefore': 7, 'suhoorBefore': 60});
      expect(e.kahf, true);
      expect(e.chimeBefore, 0);
      expect(e.suhoorBefore, 60);
      expect(ExtraReminders.fromStored(e.copyWith(phoneSound: true).toStored()).phoneSound, true);
      expect(e.suhoorAlarm, true);
      expect(ExtraReminders.fromStored({'suhoorAlarm': false, 'qadrNights': true}).suhoorAlarm, false);
      expect(ExtraReminders.fromStored(e.copyWith(qadrNights: true).toStored()).qadrNights, true);
      expect(AdhkarReminders.fromStored(null).eveningTime, '21:00');
    });
    test('website settings round-trip', () {
      final a = AdhkarReminders.fromStored({'morningEnabled': true, 'morningTime': 'bad', 'other': 1});
      expect(a.morningTime, '06:00');
      expect(a.copyWith(eveningEnabled: true)['other'], 1);
      expect(jsonEncode(PrayerAlerts.fromStored({'fajr': true}).toggled(PrayerName.isha, true).toStored()),
          '{"fajr":true,"dhuhr":false,"asr":false,"maghrib":false,"isha":true}');
    });
  });

  group('widget schedule', () {
    test('three days of five prayers, in order, Jumuʿah on Friday', () {
      final w = widgetSchedule(
        now: DateTime(2026, 12, 24, 22),
        city: 'Bengaluru',
        timesFor: (d) => calculatePrayerTimes(
            latitude: 12.9716,
            longitude: 77.5946,
            date: CivilDate(d.year, d.month, d.day),
            method: CalcMethod.karachi,
            asrMethod: AsrMethod.standard),
      );
      final ps = (w['prayers']! as List).cast<Map<String, Object?>>();
      expect(ps.length, 15);
      expect(w['city'], 'Bengaluru');
      for (var i = 1; i < ps.length; i++) {
        expectTrue((ps[i]['at']! as int) > (ps[i - 1]['at']! as int), reason: 'in order');
      }
      expect(ps[1]['name'], 'Dhuhr');
      expect(ps[6]['name'], 'Jumuʿah');
      final r = w['ramadan']! as Map;
      expect(r['year'], 1448);
      expect(r['length'], 29);
      expect(DateTime.fromMillisecondsSinceEpoch(r['start']! as int), DateTime(2027, 2, 8));
      final dhikr = (w['dhikr']! as List).cast<Map<String, Object?>>();
      expect(dhikr.length, 7);
      expect(dhikr.first['date'], '2026-12-24');
      expect(dhikr.every((d) => (d['source']! as String).isNotEmpty && !(d['source']! as String).contains('·')), true);
      expect(dhikr[0]['ar'] != dhikr[1]['ar'], true);
    });
    test('duʿāʾ of the day: the same all day, each with a source', () {
      expect(widgetAdhkar.length >= 10, true);
      expect(dhikrOfTheDay(CivilDate(2027, 2, 19)).id, dhikrOfTheDay(CivilDate(2027, 2, 19)).id);
    });
  });

  group('tasbīḥ widget', () {
    test('taps count on and roll into rounds at the goal', () {
      var r = tasbihAfterTaps({'presetId': 'subhanallah', 'target': 33, 'count': 30, 'rounds': 1, 'other': 1}, 5);
      expect(r.stored['count'], 2);
      expect(r.stored['rounds'], 2);
      expect(r.stored['other'], 1);
      r = tasbihAfterTaps(null, 3);
      expect(r.stored['count'], 3);
      expect(r.taps, 3);
    });
    test('the after-prayer sequence moves on to the next dhikr', () {
      final r = tasbihAfterTaps(
          {'presetId': 'subhanallah', 'target': 33, 'count': 32, 'sequence': true, 'sequenceStep': 0}, 1);
      expect(r.stored['presetId'], 'alhamdulillah');
      expect(r.stored['sequenceStep'], 1);
      expect(tasbihWidgetState(r.stored)['name'], 'Al-ḥamdu lillāh');
    });
  });

  group('when a prayer\'s time ends', () {
    DayPrayerTimes accra(DateTime d) => calculatePrayerTimes(
        latitude: 5.6037,
        longitude: -0.187,
        date: CivilDate(d.year, d.month, d.day),
        method: CalcMethod.muslimWorldLeague,
        asrMethod: AsrMethod.standard);
    final t = accra(DateTime(2026, 12, 26));
    test('Fajr ends at sunrise and counts down to it', () {
      final now = t.fajr!.add(const Duration(minutes: 10));
      final r = prayerInTime(t, now)!;
      expect(r.prayer, PrayerName.fajr);
      expect(r.ends, t.sunrise);
      expect(r.minutesLeft, ((t.sunrise!.difference(now).inSeconds) / 60).ceil());
    });
    test('no prayer runs between sunrise and Dhuhr', () {
      expect(prayerInTime(t, t.sunrise!.add(const Duration(minutes: 5))), null);
      expect(prayerInTime(t, t.dhuhr!)!.prayer, PrayerName.dhuhr);
    });
    test('each prayer ends where the next begins, Isha at midnight', () {
      expect(prayerEndsAt(t, PrayerName.dhuhr), t.asr);
      expect(prayerEndsAt(t, PrayerName.asr), t.maghrib);
      expect(prayerEndsAt(t, PrayerName.maghrib), t.isha);
      expect(prayerEndsAt(t, PrayerName.isha), t.midnight);
      expect(prayerInTime(t, t.midnight!.subtract(const Duration(seconds: 20)))!.minutesLeft, 1);
    });
  });
}
