// Every answer the website's code gave (fixtures/web.json) must come out the
// same from the Dart port: prayer times to the millisecond, current and next
// prayer, makrooh windows, qibla, and Hijri dates.

import 'package:dhikrly_core/dhikrly_core.dart';

import 'support.dart';

PrayerName? _prayer(Object? v) => v == null ? null : PrayerName.values.byName(v as String);

void run() {
  final web = loadWebFixtures();

  group('prayer times match the website', () {
    final rows = (web['prayers']! as List).cast<Map<String, Object?>>();
    var compared = 0;
    for (final r in rows) {
      final date = CivilDate.parse(r['date']! as String);
      final label = '${r['place']} ${r['date']} ${r['method']} ${r['asrMethod']}';
      test(label, () {
        final t = calculatePrayerTimes(
          latitude: (r['lat']! as num).toDouble(),
          longitude: (r['lng']! as num).toDouble(),
          date: date,
          method: CalcMethod.fromStored(r['method'] as String?),
          asrMethod: AsrMethod.fromStored(r['asrMethod'] as String?),
          localZone: false,
        );
        expect(iso(t.fajr), r['fajr'], reason: 'fajr');
        expect(iso(t.sunrise), r['sunrise'], reason: 'sunrise');
        expect(iso(t.dhuhr), r['dhuhr'], reason: 'dhuhr');
        expect(iso(t.asr), r['asr'], reason: 'asr');
        expect(iso(t.maghrib), r['maghrib'], reason: 'maghrib');
        expect(iso(t.isha), r['isha'], reason: 'isha');
        expect(iso(t.lastThirdOfNight), r['lastThirdOfNight'], reason: 'last third');
        expect(iso(t.midnight), r['midnight'], reason: 'midnight');

        final moments = r['moments'] as List?;
        if (moments != null) {
          for (final m in moments.cast<Map<String, Object?>>()) {
            final now = DateTime.parse(m['now']! as String);
            final cn = getCurrentAndNextPrayer(t, now, localZone: false);
            expect(cn.current, _prayer(m['current']), reason: 'current at ${m['now']}');
            expect(cn.next, _prayer(m['next']), reason: 'next at ${m['now']}');
            expect(iso(cn.nextTime), m['nextTime'], reason: 'next time at ${m['now']}');
            expect(cn.minutesUntilNext, m['minutesUntilNext'], reason: 'minutes at ${m['now']}');
            final asr = AsrMethod.fromStored(r['asrMethod'] as String?);
            final mk = checkMakroohStatus(t, now, asrMethod: asr);
            expect(mk.activeInterval?.id.name, m['makrooh'], reason: 'makrooh at ${m['now']}');
            expect(mk.minutesRemaining, m['makroohMinutes'], reason: 'makrooh minutes at ${m['now']}');
          }
          final intervals = getMakroohIntervals(t, asrMethod: AsrMethod.fromStored(r['asrMethod'] as String?));
          final want = (r['makrooh']! as List).cast<Map<String, Object?>>();
          expect(intervals.length, want.length, reason: 'makrooh count');
          for (var i = 0; i < want.length; i++) {
            expect(intervals[i].id.name, want[i]['id']);
            expect(iso(intervals[i].start), want[i]['start']);
            expect(iso(intervals[i].end), want[i]['end']);
            expect(intervals[i].name, want[i]['name']);
          }
          final windows = getPrayerWindows(t);
          final wantW = (r['windows']! as Map).cast<String, Object?>();
          for (final p in PrayerName.values) {
            final w = (wantW[p.name]! as Map).cast<String, Object?>();
            expect(iso(windows[p]!.start), w['start'], reason: '${p.name} window start');
            expect(iso(windows[p]!.end), w['end'], reason: '${p.name} window end');
            expect(windows[p]!.endLabel, w['endLabel'], reason: '${p.name} window label');
          }
        }
      });
      compared++;
    }
    test('compared a meaningful number of days', () => expectTrue(compared > 1000, reason: '$compared days'));
  });

  group('qibla matches the website', () {
    for (final q in (web['qibla']! as List).cast<Map<String, Object?>>()) {
      test('${q['name']}', () {
        final lat = (q['lat']! as num).toDouble();
        final lng = (q['lng']! as num).toDouble();
        final bearing = calculateQiblaBearing(lat, lng);
        expect(bearing, (q['bearing']! as num).toDouble(), reason: 'bearing');
        final d = calculateDistanceToKaaba(lat, lng);
        expect(d.km, q['km'], reason: 'km');
        expect(d.miles, q['miles'], reason: 'miles');
        final c = (q['compass']! as Map).cast<String, Object?>();
        expect(getCompassDirection(bearing).en, c['en']);
        expect(getCompassDirection(bearing).ar, c['ar']);
      });
    }
  });

  group('Hijri dates match the website', () {
    final rows = (web['hijri']! as List).cast<Map<String, Object?>>();
    test('${rows.length} days', () {
      for (final h in rows) {
        final got = toHijri(CivilDate.parse(h['date']! as String))?.dayMonthYear ?? '';
        expect(got, h['text'], reason: h['date'] as String);
      }
    });
  });
}
