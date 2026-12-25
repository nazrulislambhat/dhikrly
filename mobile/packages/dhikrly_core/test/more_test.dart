// The 99 Names, Sunnah, books, masjids and qibla, as the website does them.

import 'dart:convert';

import 'package:dhikrly_core/dhikrly_core.dart';

import 'support.dart';

void run() {
  group('the website\'s data, word for word', () {
    test('99 names in order, each with a Qur\'anic reference', () {
      expect(divineNames.length, 99);
      for (var i = 0; i < 99; i++) {
        expect(divineNames[i].number, i + 1);
      }
      expectTrue(divineNames.every((n) => n.quranicReference.isNotEmpty), reason: 'references');
    });
    test('every Sunnah has its hadith and reference', () {
      expectTrue(sunnahItems.isNotEmpty, reason: 'items');
      expectTrue(sunnahItems.every((s) => s.hadith.isNotEmpty && s.reference.isNotEmpty), reason: 'sources');
      expectTrue(sunnahItems.every((s) => sunnahCategories.any((c) => c.key == s.category)), reason: 'categories');
    });
    test('books have authors and places to buy', () {
      expectTrue(fiqhBooks.isNotEmpty, reason: 'books');
      expectTrue(fiqhBooks.every((b) => b.author.isNotEmpty && b.buyLinks.isNotEmpty), reason: 'authors and links');
    });
  });

  group('flags and lists', () {
    test('a name flips as {...m, [n]: !m[n]}', () {
      final a = toggleFlag({'1': true, '2': false}, '2');
      expect(jsonEncode(a), '{"1":true,"2":true}');
      final b = toggleFlag(a, '1');
      expect(flagsOf(b).join(','), '2');
      expect(flagsOf(null).length, 0);
      expect(jsonEncode(toggleFlag(null, '7')), '{"7":true}');
    });
    test('Sunnah ticks live under the UTC day', () {
      expect(sunnahKeyFor(DateTime.utc(2026, 12, 25, 23)), 'dhikrly_sunnah_completed_2026-12-25');
    });
    test('saving and unsaving a book or masjid', () {
      expect(toggleId(['a', 'b'], 'c').join(','), 'a,b,c');
      expect(toggleId(['a', 'b'], 'a').join(','), 'b');
      expect(toggleId('junk', 'x').join(','), 'x');
    });
  });

  group('masjids', () {
    test('reads the website\'s answer', () {
      final r = masjidsFromApi({
        'ok': true,
        'radiusKm': 5,
        'masjids': [
          {
            'id': 'osm-1',
            'name': 'Jamia Masjid',
            'nameAr': '',
            'address': 'Nowhatta',
            'lat': 34.1,
            'lng': 74.8,
            'distance': 1.2,
            'bearing': 241.6,
            'cardinal': 'SW',
            'facilities': ['Wuḍūʾ', 3],
          },
          {'id': 'bad'},
        ],
      })!;
      final m = r.masjids.single;
      expect(r.radiusKm, 5);
      expect(m.nameAr, null);
      expect(m.bearing, 242);
      expect(m.distanceText, '1.2 km');
      expect(m.walkMinutes, 16);
      expect(m.facilities.join(','), 'Wuḍūʾ');
      expect(m.directions(fromLat: 34, fromLng: 74.7).toString(),
          'https://www.google.com/maps/dir/?api=1&origin=34.0,74.7&destination=34.1,74.8&travelmode=walking');
      expect(masjidsFromApi({'error': 'x'}), null);
    });
  });

  group('qibla', () {
    test('which way to turn', () {
      expect(qiblaInstruction(292.4, null), 'Face 292° from north.');
      expect(qiblaInstruction(292, 291), 'You are facing the qibla.');
      expect(qiblaInstruction(292, 280), 'Turn 12° right.');
      expect(qiblaInstruction(10, 350), 'Turn 20° right.');
      expect(qiblaInstruction(350, 10), 'Turn 20° left.');
    });
  });
}
