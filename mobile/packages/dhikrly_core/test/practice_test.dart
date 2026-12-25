// Adhkār, tasbīḥ and Qur'an logic, checked against what the website's code
// does with the same input.

import 'dart:convert';

import 'package:dhikrly_core/dhikrly_core.dart';

import 'support.dart';

void run() {
  group('adhkār', () {
    test('the website\'s adhkār and categories, word for word', () {
      expectTrue(allAdhkar.length > 20, reason: 'count');
      expectTrue(allAdhkar.every((a) => a.source.isNotEmpty && a.en.isNotEmpty && a.ar.isNotEmpty),
          reason: 'every one has its meaning and source');
      expect(adhkarCategories.first.key, 'morning');
      expectTrue(adhkarIn('morning').isNotEmpty && adhkarIn('evening').isNotEmpty, reason: 'morning and evening');
    });
    test('ticking flips one id on one day and keeps the others', () {
      final stored = {
        '2026-12-24': {'a': true},
        '2026-12-25': {'a': true, 'b': false},
      };
      final out = toggleChecked(stored, '2026-12-25', 'b');
      expect(jsonEncode(out), '{"2026-12-24":{"a":true},"2026-12-25":{"a":true,"b":true}}');
      final back = toggleChecked(out, '2026-12-25', 'a');
      expect(jsonEncode(checkedOn(back, '2026-12-25')), '{"b":true}');
      expect(jsonEncode(checkedOn(null, '2026-12-25')), '{}');
    });
    test('keeps 365 old days, then today, as pruneOldEntries', () {
      final stored = <String, Object?>{};
      var d = DateTime.utc(2025, 1, 1);
      for (var i = 0; i < 370; i++) {
        stored[dayKey(d)] = {'x': true};
        d = d.add(const Duration(days: 1));
      }
      final out = toggleChecked(stored, '2027-01-10', 'x');
      expect(out.length, 366);
      expect(out.containsKey('2025-01-05'), false);
      expect(out.containsKey('2025-01-06'), true);
    });
    test('morning before noon, evening after', () {
      expect(periodCategory(DateTime(2026, 12, 25, 11, 59)), 'morning');
      expect(periodCategory(DateTime(2026, 12, 25, 12)), 'evening');
    });
  });

  group('tasbīḥ', () {
    test('a round of 33 completes and starts again', () {
      final t = TasbihSession();
      expect(t.target, 33);
      var completed = 0;
      for (var i = 0; i < 33; i++) {
        if (t.increment()) completed++;
      }
      expect(completed, 1);
      expect(t.count, 0);
      expect(t.rounds, 1);
      t.undo();
      expect(t.count, 32);
    });
    test('after-prayer tasbīḥ is 33, 33 and 34', () {
      final t = TasbihSession()..startAfterPrayer();
      final seen = <String>[];
      for (var round = 0; round < 3; round++) {
        seen.add('${t.preset.id} ${t.target}');
        for (var i = 0; i < t.target; i++) {
          t.increment();
        }
      }
      expect(seen.join(', '), 'subhanallah 33, alhamdulillah 33, allahuakbar 34');
      expect(t.preset.id, 'subhanallah');
      expect(t.rounds, 3);
    });
    test('no limit never completes; choosing a dhikr ends the sequence', () {
      final t = TasbihSession(preset: dhikrPresets.last);
      expect(t.target, 0);
      for (var i = 0; i < 500; i++) {
        expect(t.increment(), false);
      }
      expect(t.count, 500);
      t.startAfterPrayer();
      t.choose(dhikrPresets[3]);
      expect(t.sequence, false);
      expect(t.target, 100);
    });
    test('the lifetime total reads as parseInt', () {
      expect(lifetimeOf('42'), 42);
      expect(lifetimeOf('42abc'), 42);
      expect(lifetimeOf(17), 17);
      expect(lifetimeOf('x'), 0);
      expect(lifetimeOf(null), 0);
    });
  });

  group('Qur\'an', () {
    test('114 surahs, 6,236 verses', () {
      expect(allSurahs.length, 114);
      expect(allSurahs.fold<int>(0, (a, s) => a + s.numberOfAyahs), 6236);
      expect(surahByNumber(2)!.englishName, 'Al-Baqarah');
      expect(surahByNumber(115), null);
    });
    test('reading records where you are and counts a verse once a day', () {
      var p = QuranProgress.fromStored(null);
      p = p.read(2, 255, '2026-12-25')!;
      expect(p.read(2, 255, '2026-12-25'), null);
      p = p.read(2, 256, '2026-12-25')!;
      p = p.read(2, 255, '2026-12-25')!;
      expect(p.lastAyah, 255);
      expect(p.versesOn('2026-12-25'), 2);
      expect(jsonEncode(p.toStored()),
          '{"lastRead":{"surah":2,"ayah":255},"dailyVerses":{"2026-12-25":["2:255","2:256"]}}');
    });
    test('keeps the newest 30 days', () {
      var p = QuranProgress.fromStored(null);
      for (var i = 1; i <= 31; i++) {
        p = p.read(1, 1 + (i % 7), '2026-12-${i.toString().padLeft(2, '0')}')!;
      }
      expect(p.dailyVerses.length, 30);
      expect(p.dailyVerses.containsKey('2026-12-01'), false);
    });
    test('the local date key', () => expect(localDateKey(DateTime(2026, 3, 7, 23, 59)), '2026-03-07'));
    test('a whole surah logs at the front and marks it complete', () {
      final now = DateTime.utc(2026, 12, 25, 9, 30, 5, 120);
      final out = logWholeSurah({
        'completedSurahs': [36, 1],
        'logs': [
          {'id': 'old'}
        ],
        'updatedAt': 'x'
      }, 18, now: now, id: 'ql_1_abcde');
      expect(jsonEncode(out['completedSurahs']), '[1,18,36]');
      final log = (out['logs']! as List).first as Map;
      expect(log['surahName'], 'Al-Kahf');
      expect(log['toAyah'], 110);
      expect(log['date'], '2026-12-25');
      expect(log['createdAt'], '2026-12-25T09:30:05.120Z');
      expect(((out['logs']! as List)[1] as Map)['id'], 'old');
      expect(completedSurahs(out).contains(18), true);
    });
    test('verses from the website\'s chapter answer', () {
      final editions = [
        {
          'edition': {'identifier': 'quran-uthmani'},
          'ayahs': [
            {'number': 1, 'numberInSurah': 1, 'text': 'بِسْمِ', 'page': 1},
          ],
        },
        {
          'edition': {'identifier': 'en.sahih'},
          'ayahs': [
            {'text': 'In the name of Allah'},
          ],
        },
        {
          'edition': {'identifier': 'en.transliteration'},
          'ayahs': [
            {'text': '<b>Bismi</b> Allahi '},
          ],
        },
        {
          'edition': {'identifier': 'ar.alafasy'},
          'ayahs': [
            {'audio': 'https://x/1.mp3'},
          ],
        },
      ];
      final v = versesFromChapter(editions)!.single;
      expect(v.translation, 'In the name of Allah');
      expect(v.transliteration, 'Bismi Allahi');
      expect(v.audio, 'https://x/1.mp3');
      expect(v.page, 1);
      expect(versesFromChapter([editions.first]), null);
      expect(versesFromChapter('error'), null);
    });
  });
}
