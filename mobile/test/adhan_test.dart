import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:dhikrly/services/adhan.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('reads the stored adhān, with safe defaults', () {
    final empty = AdhanPrefs.fromStored(null);
    expect(empty.on, false);
    expect(empty.voice, 'makkah');
    expect(empty.fajr, 'malmo-fajr');

    // A Fajr voice can't be the everyday voice, and unknown ids fall back.
    final odd = AdhanPrefs.fromStored({
      'on': true,
      'voice': 'malmo-fajr',
      'fajr': 'nobody',
      'short': ['asr', 'x'],
    });
    expect(odd.voice, 'makkah');
    expect(odd.fajr, 'malmo-fajr');
    expect(odd.short, {PrayerName.asr});
  });

  test('Fajr plays its own adhān in full; the rest follow the choice', () {
    const a = AdhanPrefs(on: true, voice: 'aaqib', fajr: 'khalaf-fajr', short: {PrayerName.fajr, PrayerName.dhuhr});
    final fajr = a.forPrayer(PrayerName.fajr);
    expect(fajr.voice.id, 'khalaf-fajr');
    expect(fajr.short, false);
    expect(a.forPrayer(PrayerName.dhuhr).short, true);
    expect(a.forPrayer(PrayerName.asr).voice.id, 'aaqib');
    expect(AdhanPrefs.fromStored(a.toStored()).toString(), a.toString());
  });

  test('every voice has a credit, a licence and a source', () {
    for (final v in adhanVoices) {
      expect(v.credit, isNotEmpty);
      expect(v.licence, isNotEmpty);
      expect(v.source, startsWith('https://'));
    }
    expect(adhanVoices.where((v) => v.kind == AdhanKind.fajr), isNotEmpty);
  });
}
