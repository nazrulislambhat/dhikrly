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
    test('Sunnah ticks live under the local day', () {
      expect(sunnahKeyFor(DateTime(2026, 12, 25, 23)), 'dhikrly_sunnah_completed_2026-12-25');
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
      expect(m.distanceText, '1.2 km straight line');
      expect(m.walkMinutes, 16);
      expect(m.facilities.join(','), 'Wuḍūʾ');
      expect(m.directions(fromLat: 34, fromLng: 74.7).toString(),
          'https://www.google.com/maps/dir/?api=1&origin=34.0,74.7&destination=34.1,74.8&travelmode=walking');
      final routed = masjidsFromApi({
        'ok': true,
        'radiusKm': 5,
        'masjids': [
          {
            'id': 'osm-2',
            'name': 'Masjid Behind Wall',
            'lat': 34.1,
            'lng': 74.8,
            'distance': 1.0,
            'routeDistance': 2.3,
            'walkMinutes': 31,
            'distanceSource': 'route',
            'bearing': 90,
            'cardinal': 'E',
            'facilities': [],
          },
        ],
      })!
          .masjids
          .single;
      expect(routed.isRouted, true);
      expect(routed.distanceText, '2.3 km walk');
      expect(routed.walkMinutes, 31);
      final withPending = masjidsFromApi({
        'ok': true,
        'radiusKm': 5,
        'masjids': [],
        'pendingMasjids': [
          {
            'id': '11111111-1111-4111-8111-111111111111',
            'name': 'Abu Hanifa Masjid',
            'address': 'Budshah Nagar, Natipora',
            'lat': 34.0394,
            'lng': 74.8146,
            'distance': 0.2,
            'confirmations': 1,
            'rejections': 0,
            'neededConfirmations': 2,
          },
        ],
      })!;
      expect(withPending.pendingMasjids.single.name, 'Abu Hanifa Masjid');
      expect(withPending.pendingMasjids.single.distanceText, '200 m');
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

  group('updates', () {
    test('later versions by number, not text', () {
      expectTrue(isLater('1.10.0', '1.9.1'), reason: '1.10.0 > 1.9.1');
      expectTrue(!isLater('1.0.0', '1.0.0'), reason: 'same');
      expectTrue(isLater('2', '1.9.9'), reason: 'short');
    });
    test('reads update.json and lists what was missed', () {
      final u = AppUpdate.parse(jsonEncode({
        'build': 12,
        'version': '1.2.0',
        'size': 31400000,
        'url': 'https://github.com/x/y/releases/download/build-12/dhikrly.apk',
        'notes': [
          {
            'version': '1.2.0',
            'added': ['Widgets'],
            'fixed': []
          },
          {
            'version': '1.1.0',
            'improved': ['Faster'],
            'removed': ['Old']
          },
          {
            'version': '1.0.0',
            'added': ['First']
          },
        ],
      }));
      expect(u.megabytes, '31 MB');
      expect(u.since('1.0.0').map((n) => n.version).join(','), '1.2.0,1.1.0');
      expect(u.since('1.2.0').single.version, '1.2.0');
      expect(u.notes[1].sections.map((s) => s.$1).join(','), 'Better,Removed');
      expect(u.notes[0].sections.length, 1);
    });
    test('the app\'s own list parses', () {
      final n = WhatsNew.parse('[{"version":"1.0.0","added":["A"],"improved":[]}]');
      expect(n.single.sections.single.$2.single, 'A');
    });
  });
}
