// The Dart sync must make and apply exactly the website's ops
// (fixtures/sync.json, recorded from lib/sync/ops.ts).

import 'dart:convert';
import 'dart:io';

import 'package:dhikrly_core/sync.dart';

import 'support.dart';

Object? _v(Object? x) => x == '__undefined__' ? undefined : _ordered(x);

/// Fixture values pass through jsParse so their key order is JavaScript's.
Object? _ordered(Object? x) => x == null ? null : jsParse(jsonEncode(x));

String _opsJson(List<SyncOp> ops) => jsStringify([
      for (final o in ops)
        {'key': o.key, 'type': o.type.name, 'path': o.path, if (!isUndefined(o.value)) 'value': o.value},
    ]);

String _queueJson(List<SyncOp> ops) => jsStringify([for (final o in ops) o.toQueueJson()]);

/// The JS op objects as the fixture stores them, in the Dart queue's field order.
String _fixtureQueueJson(List<Object?> ops) => jsStringify([
      for (final o in ops.cast<Map<String, Object?>>())
        {
          'key': o['key'],
          'type': o['type'],
          'path': o['path'],
          if (o.containsKey('value')) 'value': _ordered(o['value']),
          'op_id': o['op_id'],
          'client_ts': o['client_ts'],
          if (o.containsKey('device_id')) 'device_id': o['device_id'],
          if (o.containsKey('id')) 'id': o['id'],
        },
    ]);

KeySpec _spec(String name) {
  for (final s in keySpecs) {
    if (s.name == name) return s;
  }
  return switch (name) {
    'counters-sets' => const KeySpec(
        name: 'counters-sets',
        key: 'test_cs',
        prefix: null,
        depth: 2,
        counters: ['*.count', 'count'],
        sets: ['*.history', 'history'],
        local: ['note'],
        raw: false,
        routes: [],
        event: null,
      ),
    'flat' => const KeySpec(
        name: 'flat',
        key: 'test_flat',
        prefix: null,
        depth: 0,
        counters: null,
        sets: null,
        local: null,
        raw: false,
        routes: [],
        event: null),
    'deep' => const KeySpec(
        name: 'deep',
        key: 'test_deep',
        prefix: null,
        depth: 3,
        counters: null,
        sets: null,
        local: null,
        raw: false,
        routes: [],
        event: null),
    _ => throw StateError('No spec $name'),
  };
}

List<SyncOp> _opsFrom(Object? list) => [
      for (final o in (list! as List).cast<Map<String, Object?>>())
        SyncOp.fromQueueJson({...o, if (o.containsKey('value')) 'value': _ordered(o['value'])}),
    ];

void run() {
  final here = File.fromUri(Platform.script).parent.path;
  final file = [File('$here/fixtures/sync.json'), File('test/fixtures/sync.json')].firstWhere((f) => f.existsSync());
  final fx = jsonDecode(file.readAsStringSync()) as Map<String, Object?>;

  group('sync matches the website', () {
    test('diffValue makes the same ops, and replaying them gives the same value', () {
      for (final d in (fx['diffs']! as List).cast<Map<String, Object?>>()) {
        final spec = _spec(d['spec']! as String);
        final key = d['key']! as String;
        final ops = diffValue(key, _v(d['before']), _v(d['after']), spec);
        final want = jsStringify(_ordered(d['ops']));
        expect(_opsJson(ops), want, reason: '${d['spec']} ${jsStringify(d['before'])} → ${jsStringify(d['after'])}');
        Object? replay = _v(d['before']);
        for (final o in ops) {
          replay = applyOp(replay, o);
        }
        expect(isUndefined(replay) ? null : jsStringify(replay), d['replayJson'], reason: 'replay ${d['spec']}');
      }
    });

    test('mergeForJoin keeps the same values', () {
      for (final m in (fx['merges']! as List).cast<Map<String, Object?>>()) {
        final merged = mergeForJoin(_v(m['local']), _v(m['server']), _spec(m['spec']! as String));
        expect(isUndefined(merged) ? null : jsStringify(merged), m['mergedJson'], reason: '${m['spec']}');
      }
    });

    test('coalesce shrinks queues the same way', () {
      for (final c in (fx['coalesces']! as List).cast<Map<String, Object?>>()) {
        final out = coalesce(_opsFrom(c['queue']));
        expect(_queueJson(out), _fixtureQueueJson(c['out']! as List), reason: _fixtureQueueJson(c['queue']! as List));
      }
    });

    test('applyBatch changes the same keys to the same values', () {
      for (final b in (fx['batches']! as List).cast<Map<String, Object?>>()) {
        final values = {for (final e in (b['values']! as Map).cast<String, Object?>().entries) e.key: _v(e.value)};
        final changed = applyBatch(values, _opsFrom(b['batch']), 'me', _opsFrom(b['pending']));
        final want = (b['changedJson']! as Map).cast<String, Object?>();
        expect(changed.keys.toSet().length, want.length, reason: 'keys ${changed.keys} vs ${want.keys}');
        for (final e in want.entries) {
          final got = changed.containsKey(e.key) ? changed[e.key] : undefined;
          expect(isUndefined(got) ? null : jsStringify(got), e.value, reason: 'key ${e.key}');
        }
      }
    });

    test('stableId gives the same ids', () {
      for (final i in (fx['ids']! as List).cast<Map<String, Object?>>()) {
        expect(stableId(i['text']! as String), i['id']);
      }
    });

    test('JSON text is the same as JSON.stringify', () {
      for (final s in (fx['stringify']! as List).cast<Map<String, Object?>>()) {
        expect(jsStringify(_ordered(s['value'])), s['json']);
      }
    });
  });
}
