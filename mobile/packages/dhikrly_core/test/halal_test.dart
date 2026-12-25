// The halal check against the website's own answers (fixtures/halal.json,
// scripts/mobile/gen-halal-fixtures.mjs).

import 'package:dhikrly_core/dhikrly_core.dart';

import 'support.dart';

void run() {
  final f = loadFixture('halal.json');
  group('halal check matches the website', () {
    test('the same additives, in the same order', () {
      expect((f['codes']! as List).join(','), commonAdditives.keys.join(','));
    });
    for (final c in (f['cases']! as List).cast<Map<String, Object?>>()) {
      test('"${c['text']}" ${c['tags']}', () {
        final text = c['text']! as String;
        final r = analyzeIngredients(
          ingredientsText: text,
          additiveTags: (c['tags']! as List).cast<String>(),
          name: text.isEmpty ? null : 'Product',
        );
        expect(r.status, c['status'], reason: 'status');
        expect(r.summary, c['summary'], reason: 'summary');
        expect(r.flagged.map((a) => a.code).join(','), (c['flagged']! as List).join(','), reason: 'flagged');
        expect(r.name, c['name'], reason: 'name');
        expect(r.noIngredients, c['noIngredients'], reason: 'noIngredients');
      });
    }
    for (final l in (f['lookups']! as List).cast<Map<String, Object?>>()) {
      test('lookup "${l['q']}"', () => expect(lookupAdditive(l['q']! as String)?.code, l['code']));
    }
  });
  group('barcodes', () {
    test('8 to 14 digits', () {
      expect(cleanBarcode('8 901058 851'), '8901058851');
      expect(cleanBarcode('1234'), null);
    });
    test('the website\'s answer', () {
      expect(halalFromApi({'found': false, 'barcode': '123'}, '123'), null);
      final r = halalFromApi({
        'found': true,
        'name': 'Biscuits',
        'ingredientsText': 'gelatine',
        'additiveTags': ['en:e471']
      }, '890')!;
      expect(r.barcode, '890');
      expect(r.status, 'mushbooh');
    });
  });
}
