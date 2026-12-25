// A small test harness with no dependencies, so these tests run with the bare
// Dart SDK: `dart run test/run_all.dart` (CI and local alike).

import 'dart:convert';
import 'dart:io';

int _passed = 0;
final List<String> _failures = [];
String _group = '';

void group(String name, void Function() body) {
  final before = _group;
  _group = before.isEmpty ? name : '$before › $name';
  body();
  _group = before;
}

void test(String name, void Function() body) {
  final full = _group.isEmpty ? name : '$_group › $name';
  try {
    body();
    _passed++;
  } catch (e, s) {
    _failures.add('$full\n    $e\n${s.toString().split('\n').take(4).map((l) => '    $l').join('\n')}');
  }
}

class Failure implements Exception {
  Failure(this.message);
  final String message;
  @override
  String toString() => message;
}

void expect(Object? actual, Object? expected, {String? reason}) {
  if (actual != expected) {
    throw Failure('${reason == null ? '' : '$reason: '}expected <$expected>, got <$actual>');
  }
}

void expectTrue(bool v, {String? reason}) {
  if (!v) throw Failure(reason ?? 'expected true');
}

/// The website's recorded answers (scripts/mobile/gen-core-fixtures.mjs).
Map<String, Object?> loadWebFixtures() {
  final here = File.fromUri(Platform.script).parent.path;
  final candidates = ['$here/fixtures/web.json', 'test/fixtures/web.json'];
  for (final c in candidates) {
    final f = File(c);
    if (f.existsSync()) return jsonDecode(f.readAsStringSync()) as Map<String, Object?>;
  }
  throw StateError('No fixtures/web.json; run TZ=UTC node scripts/mobile/gen-core-fixtures.mjs');
}

/// Another recorded fixture by file name, such as today.json.
Map<String, Object?> loadFixture(String name) {
  final here = File.fromUri(Platform.script).parent.path;
  for (final c in ['$here/fixtures/$name', 'test/fixtures/$name']) {
    final f = File(c);
    if (f.existsSync()) return jsonDecode(f.readAsStringSync()) as Map<String, Object?>;
  }
  throw StateError('No fixtures/$name');
}

/// An ISO string as JavaScript's toISOString writes it, or null.
String? iso(DateTime? d) {
  if (d == null) return null;
  final u = d.toUtc();
  String two(int n) => n.toString().padLeft(2, '0');
  final ms = u.millisecond.toString().padLeft(3, '0');
  return '${u.year.toString().padLeft(4, '0')}-${two(u.month)}-${two(u.day)}T${two(u.hour)}:${two(u.minute)}:${two(u.second)}.${ms}Z';
}

/// Prints the result and sets the exit code.
void report() {
  for (final f in _failures) {
    stdout.writeln('✗ $f');
  }
  stdout.writeln('${_passed + _failures.length} tests, $_passed passed, ${_failures.length} failed');
  if (_failures.isNotEmpty) exitCode = 1;
}
