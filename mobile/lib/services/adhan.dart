// The adhān at prayer time: which voices there are, which one this phone
// plays, and the files on the phone. The files are built from openly licensed
// recordings (scripts/adhan/) and served from dhikrly.com/adhan/; each voice
// is downloaded once, when it's chosen, so it plays without a connection.
// Android plays it (android_overlay/kotlin/AdhanAlarms.kt).

import 'dart:async';
import 'dart:io';

import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;

import '../core/config.dart';
import 'phone.dart';

enum AdhanKind { regular, fajr }

class AdhanVoice {
  const AdhanVoice({
    required this.id,
    required this.name,
    required this.about,
    required this.kind,
    required this.credit,
    required this.licence,
    required this.licenceUrl,
    required this.source,
    required this.megabytes,
  });

  final String id;
  final String name;
  final String about;
  final AdhanKind kind;
  final String credit;
  final String licence;
  final String licenceUrl;
  final String source;

  /// The full file and, for a regular adhān, its short version.
  final double megabytes;

  bool get hasShort => kind == AdhanKind.regular;
}

/// Every voice, with its credit and licence (scripts/adhan/CREDITS.md).
const adhanVoices = <AdhanVoice>[
  AdhanVoice(
    id: 'makkah',
    name: 'Makkah',
    about: 'Heard in the Masjid al-Ḥarām, 2013',
    kind: AdhanKind.regular,
    credit: 'Recorded by Seyfula Islam at the Great Mosque of Mecca, 21 January 2013',
    licence: 'CC BY 3.0',
    licenceUrl: 'https://creativecommons.org/licenses/by/3.0/',
    source: 'https://commons.wikimedia.org/wiki/File:Adhan,_Great_Mosque_of_Mecca_-_Jan_21,_2013.webm',
    megabytes: 1.7,
  ),
  AdhanVoice(
    id: 'madinah',
    name: 'Madinah',
    about: 'Heard at the Prophet’s Mosque',
    kind: AdhanKind.regular,
    credit: 'Recorded by ejaz215 at the Prophet’s Mosque, Madinah',
    licence: 'CC BY 3.0',
    licenceUrl: 'https://creativecommons.org/licenses/by/3.0/',
    source: 'https://commons.wikimedia.org/wiki/File:33937_ejaz215_call-to-prayer-from-the-prophet-s-mo.ogg',
    megabytes: 1.6,
  ),
  AdhanVoice(
    id: 'aaqib',
    name: 'Aaqib Azeez',
    about: 'Plain and gentle, recorded in a studio',
    kind: AdhanKind.regular,
    credit: 'Aaqib Azeez',
    licence: 'CC0',
    licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    source: 'https://commons.wikimedia.org/wiki/File:The_Adhan_-_Muslim_Call_to_Prayer_-_Aaqib_Azeez.mp3',
    megabytes: 0.7,
  ),
  AdhanVoice(
    id: 'khalaf',
    name: 'Ahmed Khalaf',
    about: 'Slow and melodic',
    kind: AdhanKind.regular,
    credit: 'Ahmed Khalaf, from the open-source app Athan',
    licence: 'CC BY 4.0',
    licenceUrl: 'https://creativecommons.org/licenses/by/4.0/',
    source: 'https://github.com/nandxorandor/Athan',
    megabytes: 1.3,
  ),
  AdhanVoice(
    id: 'malmo-fajr',
    name: 'Malmö Mosque',
    about: 'Fajr, with “prayer is better than sleep”',
    kind: AdhanKind.fajr,
    credit: 'Besim Azemi, Islamic Center Malmö, 19 August 2012',
    licence: 'CC BY 3.0',
    licenceUrl: 'https://creativecommons.org/licenses/by/3.0/',
    source: 'https://commons.wikimedia.org/wiki/File:Eid_al-Fitr_Fajr_azan_at_Malm%C3%B6_Mosque_-_19_August_2012.webm',
    megabytes: 1.9,
  ),
  AdhanVoice(
    id: 'khalaf-fajr',
    name: 'Ahmed Khalaf',
    about: 'Fajr, with “prayer is better than sleep”',
    kind: AdhanKind.fajr,
    credit: 'Ahmed Khalaf, from the open-source app Athan',
    licence: 'CC BY 4.0',
    licenceUrl: 'https://creativecommons.org/licenses/by/4.0/',
    source: 'https://github.com/nandxorandor/Athan',
    megabytes: 0.8,
  ),
];

AdhanVoice? adhanVoice(String id) {
  for (final v in adhanVoices) {
    if (v.id == id) return v;
  }
  return null;
}

/// This phone's adhān: kept on the phone only, like which prayers it chimes
/// for, since each device decides whether it makes a sound.
const adhanKey = 'dhikrly_adhan_v1';

class AdhanPrefs {
  const AdhanPrefs({this.on = false, this.voice = 'makkah', this.fajr = 'malmo-fajr', this.short = const {}});

  /// The adhān instead of the chime, at the prayers chosen in Reminders.
  final bool on;
  final String voice;
  final String fajr;

  /// Prayers that get only the opening «الله أكبر، الله أكبر».
  final Set<PrayerName> short;

  static AdhanPrefs fromStored(Object? v) {
    final m = v is Map ? v : const {};
    String pick(Object? id, AdhanKind kind, String fallback) =>
        id is String && adhanVoice(id)?.kind == kind ? id : fallback;
    final s = m['short'];
    return AdhanPrefs(
      on: m['on'] == true,
      voice: pick(m['voice'], AdhanKind.regular, 'makkah'),
      fajr: pick(m['fajr'], AdhanKind.fajr, 'malmo-fajr'),
      short: {
        if (s is List)
          for (final p in PrayerName.values)
            if (s.contains(p.name)) p,
      },
    );
  }

  Map<String, Object?> toStored() => {
    'on': on,
    'voice': voice,
    'fajr': fajr,
    'short': [for (final p in short) p.name],
  };

  AdhanPrefs copyWith({bool? on, String? voice, String? fajr, Set<PrayerName>? short}) =>
      AdhanPrefs(on: on ?? this.on, voice: voice ?? this.voice, fajr: fajr ?? this.fajr, short: short ?? this.short);

  /// The voice and length for [p]. Fajr always plays its own adhān in full.
  ({AdhanVoice voice, bool short}) forPrayer(PrayerName p) => p == PrayerName.fajr
      ? (voice: adhanVoice(fajr)!, short: false)
      : (voice: adhanVoice(voice)!, short: short.contains(p));

  @override
  String toString() => '$on $voice $fajr ${short.map((p) => p.name).join(',')}';
}

/// The voices on this phone, and downloading the ones chosen.
class AdhanFiles extends ChangeNotifier {
  AdhanFiles._();

  static final instance = AdhanFiles._();

  String? _dir;

  /// Voice id to how far its download has got, 0 to 1, while it runs.
  final progress = <String, double>{};
  final failed = <String>{};

  Future<String?> _folder() async {
    if (_dir != null) return _dir;
    final base = await Phone.filesDir();
    if (base == null) return null;
    final d = Directory('$base/adhan');
    if (!d.existsSync()) d.createSync(recursive: true);
    return _dir = d.path;
  }

  /// Where the file is once downloaded; null until [init] has run.
  String? pathOf(AdhanVoice v, {bool short = false}) =>
      _dir == null ? null : '$_dir/${v.id}${short && v.hasShort ? '-short' : ''}.mp3';

  bool has(AdhanVoice v) {
    final full = pathOf(v);
    if (full == null || !File(full).existsSync()) return false;
    return !v.hasShort || File(pathOf(v, short: true)!).existsSync();
  }

  Future<void> init() async {
    await _folder();
    notifyListeners();
  }

  /// Downloads the voice's files if they aren't on the phone. True once they are.
  Future<bool> fetch(AdhanVoice v) async {
    if (await _folder() == null) return false;
    if (has(v)) return true;
    if (progress.containsKey(v.id)) return false;
    failed.remove(v.id);
    progress[v.id] = 0;
    notifyListeners();
    try {
      final names = ['${v.id}.mp3', if (v.hasShort) '${v.id}-short.mp3'];
      for (var i = 0; i < names.length; i++) {
        final res = await _get(names[i]);
        // Written beside the final name first, so a half file never plays.
        final tmp = File('$_dir/${names[i]}.part');
        await tmp.writeAsBytes(res.bodyBytes, flush: true);
        await tmp.rename('$_dir/${names[i]}');
        progress[v.id] = (i + 1) / names.length;
        notifyListeners();
      }
      return true;
    } catch (e) {
      debugPrint('Could not download the ${v.id} adhān: $e');
      failed.add(v.id);
      return false;
    } finally {
      progress.remove(v.id);
      notifyListeners();
    }
  }

  /// From dhikrly.com, or the same file in the public repository if the site
  /// can't be reached.
  static Future<http.Response> _get(String name) async {
    Object? last;
    for (final base in ['${Config.webBase}/adhan', _repo]) {
      try {
        final res = await http.get(Uri.parse('$base/$name')).timeout(const Duration(minutes: 2));
        if (res.statusCode == 200 && res.bodyBytes.length > 10000) return res;
        last = HttpException('${res.statusCode} from $base');
      } catch (e) {
        last = e;
      }
    }
    throw last ?? const HttpException('no source');
  }

  static const _repo = 'https://raw.githubusercontent.com/nazrulislambhat/dhikrly/main/public/adhan';

  void play(AdhanVoice v, {bool short = false}) {
    final path = pathOf(v, short: short);
    if (path == null) return;
    unawaited(Phone.adhanPlay(title: v.name, body: 'Playing the adhān', path: path));
  }

  void stop() => unawaited(Phone.adhanStop());
}
