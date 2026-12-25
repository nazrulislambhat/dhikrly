// What a new Android build brings and whether it is newer, from
// mobile/assets/whats_new.json and the update.json each release publishes.

import 'dart:convert';

/// What changed in one version.
class WhatsNew {
  const WhatsNew(this.version, this.sections);

  factory WhatsNew.fromJson(Map<String, Object?> j) => WhatsNew('${j['version']}', [
        for (final (key, title) in const [
          ('added', 'New'),
          ('improved', 'Better'),
          ('fixed', 'Fixed'),
          ('removed', 'Removed'),
        ])
          if (j[key] case final List<Object?> lines when lines.isNotEmpty) (title, lines.whereType<String>().toList()),
      ]);

  final String version;
  final List<(String, List<String>)> sections;

  static List<WhatsNew> parse(String text) => listOf(jsonDecode(text));

  static List<WhatsNew> listOf(Object? list) => [
        if (list is List)
          for (final j in list)
            if (j is Map) WhatsNew.fromJson(j.cast<String, Object?>()),
      ];
}

/// Whether version [a] is later than [b], as 1.10.0 and 1.9.1.
bool isLater(String a, String b) {
  List<int> parts(String v) => [for (final p in v.split('.')) int.tryParse(p) ?? 0];
  final x = parts(a), y = parts(b);
  for (var i = 0; i < 3; i++) {
    final d = (i < x.length ? x[i] : 0) - (i < y.length ? y[i] : 0);
    if (d != 0) return d > 0;
  }
  return false;
}

/// A published build that can be installed over this one.
class AppUpdate {
  const AppUpdate(
      {required this.build, required this.version, required this.size, required this.url, required this.notes});

  factory AppUpdate.parse(String text) {
    final j = jsonDecode(text) as Map<String, Object?>;
    return AppUpdate(
      build: (j['build']! as num).toInt(),
      version: j['version']! as String,
      size: (j['size']! as num).toInt(),
      url: Uri.parse(j['url']! as String),
      notes: WhatsNew.listOf(j['notes']),
    );
  }

  final int build;
  final String version;
  final int size;
  final Uri url;
  final List<WhatsNew> notes;

  /// Everything since [installed], for people who skipped a few.
  List<WhatsNew> since(String installed) {
    final missed = [
      for (final n in notes)
        if (isLater(n.version, installed)) n,
    ];
    return missed.isEmpty ? notes.take(1).toList() : missed;
  }

  String get megabytes => '${(size / 1e6).round()} MB';
}
