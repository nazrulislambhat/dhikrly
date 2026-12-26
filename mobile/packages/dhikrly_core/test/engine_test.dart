// Two devices on one account, against an in-memory server that behaves like
// Supabase's sync_ops and sync_snapshots tables and the Realtime channel.

import 'dart:async';

import 'package:dhikrly_core/sync.dart';

import 'support.dart';

class MemoryStore implements KeyValueStore {
  final Map<String, String> data = {};
  @override
  String? get(String key) => data[key];
  @override
  void set(String key, String value) => data[key] = value;
  @override
  void remove(String key) => data.remove(key);
  @override
  Iterable<String> get keys => data.keys;
}

class FakeServer {
  final List<Map<String, Object?>> ops = [];
  Map<String, Object?>? snapshot;
  Map<String, Object?> legacy = {};
  final List<FakeBackend> connected = [];
  int nextId = 1;
  bool down = false;
}

class FakeBackend implements SyncBackend {
  FakeBackend(this.server, this.name);
  final FakeServer server;
  final String name;
  void Function()? _onNudge;
  bool dropNudges = false;

  void _check() {
    if (server.down) throw StateError('offline');
  }

  @override
  Future<void> insertOps(List<Map<String, Object?>> rows) async {
    _check();
    for (final r in rows) {
      final dup = server.ops.any((o) => o['user_id'] == r['user_id'] && o['op_id'] == r['op_id']);
      if (!dup) server.ops.add({...r, 'id': server.nextId++});
    }
  }

  @override
  Future<List<Map<String, Object?>>> fetchOps(String userId, int after, int limit) async {
    _check();
    return server.ops
        .where((o) => o['user_id'] == userId && (o['id']! as int) > after)
        .take(limit)
        .map((o) => {...o}..remove('user_id'))
        .toList();
  }

  @override
  Future<Map<String, Object?>?> fetchSnapshot(String userId) async {
    _check();
    final s = server.snapshot;
    return s == null ? null : jsParse(jsStringify(s)) as Map<String, Object?>;
  }

  @override
  Future<void> insertFirstSnapshot(String userId, Map<String, Object?> state) async {
    _check();
    server.snapshot ??= {'last_op_id': 0, 'state': jsParse(jsStringify(state))};
  }

  @override
  Future<void> saveSnapshot(String userId, int lastOpId, Map<String, Object?> state) async {
    _check();
    server.snapshot = {'last_op_id': lastOpId, 'state': jsParse(jsStringify(state))};
  }

  @override
  Future<Map<String, Object?>> readLegacyState(String userId) async => server.legacy;

  @override
  Future<void Function()> connect(String userId,
      {required void Function() onNudge, required void Function(bool live) onLive}) async {
    _onNudge = onNudge;
    server.connected.add(this);
    onLive(true);
    return () => server.connected.remove(this);
  }

  @override
  Future<void> nudge() async {
    for (final b in [...server.connected]) {
      if (!identical(b, this) && !b.dropNudges) b._onNudge?.call();
    }
  }
}

const uid = 'user-1';

({SyncEngine engine, MemoryStore store, FakeBackend backend}) device(FakeServer server, String name) {
  final store = MemoryStore();
  final backend = FakeBackend(server, name);
  var n = 0;
  final engine = SyncEngine(
    store: store,
    backend: backend,
    pushDelay: Duration.zero,
    retryDelay: const Duration(milliseconds: 20),
    joinRetryDelay: const Duration(milliseconds: 20),
    newId: () => '$name-${n++}',
  );
  return (engine: engine, store: store, backend: backend);
}

Future<void> settle([int ms = 60]) => Future<void>.delayed(Duration(milliseconds: ms));

Future<void> asyncTest(String name, Future<void> Function() body) async {
  final done = Completer<void>();
  Object? error;
  StackTrace? stack;
  try {
    await body();
  } catch (e, s) {
    error = e;
    stack = s;
  }
  done.complete();
  test(name, () {
    if (error != null) Error.throwWithStackTrace(error, stack!);
  });
}

Future<void> runEngine() async {
  await asyncTest('a prayer ticked on the phone shows on the other device, and back', () async {
    final server = FakeServer();
    final a = device(server, 'phone');
    final b = device(server, 'web');
    await a.engine.start(uid);
    await b.engine.start(uid);
    a.engine.write('salah_log_v1', {
      '2026-12-25': {'fajr': 'prayed'},
    });
    await settle();
    expect(jsStringify(b.engine.read('salah_log_v1')), '{"2026-12-25":{"fajr":"prayed"}}');
    b.engine.write('salah_log_v1', {
      '2026-12-25': {'fajr': null},
    });
    await settle();
    expect(jsStringify(a.engine.read('salah_log_v1')), '{"2026-12-25":{"fajr":null}}');
    await a.engine.dispose();
    await b.engine.dispose();
  });

  await asyncTest('a device that joined before a key synced shares what it has under it', () async {
    final server = FakeServer();
    final a = device(server, 'phone');
    final b = device(server, 'web');
    await a.engine.start(uid);
    await a.engine.dispose();
    // The phone joined under an older list: its meta has no specs, and it kept
    // its prayer settings to itself.
    final meta = a.store.data.keys.firstWhere((k) => k.contains('meta'));
    a.store.set(meta, a.store.get(meta)!.replaceFirst(RegExp(r',"specs":"[^"]*"'), ''));
    a.store.set('salah_settings_v1', '{"calcMethod":"Karachi","location":{"city":"Srinagar","lat":34.08,"lng":74.8}}');
    final again = device(server, 'phone');
    again.store.data.addAll(a.store.data);
    await again.engine.start(uid);
    await settle();
    await b.engine.start(uid);
    await settle();
    final s = b.engine.read('salah_settings_v1')! as Map;
    expect((s['location']! as Map)['city'], 'Srinagar');
    expect(jsParse(again.store.get(meta)!) is Map && (jsParse(again.store.get(meta)!)! as Map)['specs'] == specsVersion,
        true);
    await again.engine.dispose();
    await b.engine.dispose();
  });

  await asyncTest('taps on two devices both count', () async {
    final server = FakeServer();
    final a = device(server, 'phone');
    final b = device(server, 'web');
    await a.engine.start(uid);
    await b.engine.start(uid);
    for (var i = 1; i <= 5; i++) {
      a.engine.write('dhikrly_tasbeeh_lifetime_v1', i);
    }
    for (var i = 1; i <= 3; i++) {
      b.engine.write('dhikrly_tasbeeh_lifetime_v1', i);
    }
    await settle(120);
    await a.engine.syncNow();
    await b.engine.syncNow();
    expect(a.engine.read('dhikrly_tasbeeh_lifetime_v1'), 8);
    expect(b.engine.read('dhikrly_tasbeeh_lifetime_v1'), 8);
    final incrs = server.ops.where((o) => o['type'] == 'incr').length;
    expectTrue(incrs <= 8, reason: '$incrs incr ops');
    await a.engine.dispose();
    await b.engine.dispose();
  });

  await asyncTest('theme mode and accent sync, but dark stays on each device', () async {
    final server = FakeServer();
    final a = device(server, 'phone');
    final b = device(server, 'web');
    b.store.set('duas_settings_v3', '{"dark":false,"sound":true,"themeMode":"glaze"}');
    await a.engine.start(uid);
    await b.engine.start(uid);
    await settle();
    final seen = <String>{};
    final sub = b.engine.applied.listen(seen.addAll);
    a.engine.write('duas_settings_v3', {'themeMode': 'night', 'dark': true, 'sound': false});
    a.engine.write('dhikrly_accent_v1', 'rose');
    await settle();
    final s = b.engine.read('duas_settings_v3')! as Map;
    expect(s['themeMode'], 'night');
    expect(s['dark'], false, reason: 'dark is the web’s own');
    expect(s['sound'], true, reason: 'sound is the web’s own');
    expect(b.store.get('dhikrly_accent_v1'), 'rose', reason: 'the accent is stored as a plain string');
    expectTrue(seen.contains('duas_settings_v3') && seen.contains('dhikrly_accent_v1'), reason: '$seen');
    expectTrue(!server.ops.any((o) => (o['path']! as List).contains('dark')), reason: 'no op carries dark');
    await sub.cancel();
    await a.engine.dispose();
    await b.engine.dispose();
  });

  await asyncTest('a device joining keeps its own taps and favourites', () async {
    final server = FakeServer();
    final a = device(server, 'web');
    a.store.set('dhikrly_tasbeeh_lifetime_v1', '40');
    a.store.set('dhikrly_favorite_masjids_v1', '["m1","m2"]');
    await a.engine.start(uid);
    await settle();
    final b = device(server, 'phone');
    b.store.set('dhikrly_tasbeeh_lifetime_v1', '55');
    b.store.set('dhikrly_favorite_masjids_v1', '["m3"]');
    await b.engine.start(uid);
    await settle();
    await a.engine.syncNow();
    expect(b.engine.read('dhikrly_tasbeeh_lifetime_v1'), 55, reason: 'the larger count');
    expect(a.engine.read('dhikrly_tasbeeh_lifetime_v1'), 55);
    expect(jsStringify(b.engine.read('dhikrly_favorite_masjids_v1')), '["m1","m2","m3"]');
    expect(jsStringify(a.engine.read('dhikrly_favorite_masjids_v1')), '["m1","m2","m3"]');
    await a.engine.dispose();
    await b.engine.dispose();
  });

  await asyncTest('joining twice sends the catch-up only once', () async {
    final server = FakeServer();
    final a = device(server, 'web');
    await a.engine.start(uid);
    await settle();
    final b = device(server, 'phone');
    b.store.set('dhikrly_names_memorized_v1', '{"1":true,"2":true}');
    await b.engine.start(uid);
    await settle();
    final count = server.ops.length;
    b.engine.eraseThisDevice(const []);
    b.engine.stop();
    b.store.remove(metaKey(uid));
    await b.engine.start(uid);
    await settle();
    expect(server.ops.length, count, reason: 'same stable ids, nothing added');
    await a.engine.dispose();
    await b.engine.dispose();
  });

  await asyncTest('the first device brings in what the old sync kept', () async {
    final server = FakeServer()
      ..legacy = {
        'salah_log_v1': {
          '2026-12-01': {'fajr': 'prayed'},
        },
        'dhikrly_tasbeeh_lifetime_v1': 11,
      };
    final a = device(server, 'phone');
    a.store.set('dhikrly_tasbeeh_lifetime_v1', '7');
    await a.engine.start(uid);
    await settle();
    expect(jsStringify(a.engine.read('salah_log_v1')), '{"2026-12-01":{"fajr":"prayed"}}');
    expect(a.engine.read('dhikrly_tasbeeh_lifetime_v1'), 11, reason: 'the larger count');
    expectTrue(server.snapshot != null, reason: 'the first device made the starting snapshot');
    await a.engine.dispose();
  });

  await asyncTest('changes made offline are sent when the network comes back', () async {
    final server = FakeServer();
    final a = device(server, 'phone');
    final b = device(server, 'web');
    await a.engine.start(uid);
    await b.engine.start(uid);
    server.down = true;
    a.engine.write('dhikrly_names_favorites_v1', {'7': true});
    await settle();
    expect(a.engine.state.status, SyncStatus.error);
    server.down = false;
    await a.engine.syncNow();
    await b.engine.syncNow();
    expect(jsStringify(b.engine.read('dhikrly_names_favorites_v1')), '{"7":true}');
    expect(a.store.get(queueKey(uid)), null, reason: 'the queue is empty');
    await a.engine.dispose();
    await b.engine.dispose();
  });

  await asyncTest('a lost nudge is caught up by the next check', () async {
    final server = FakeServer();
    final a = device(server, 'phone');
    final b = device(server, 'web');
    await a.engine.start(uid);
    await b.engine.start(uid);
    b.backend.dropNudges = true;
    a.engine.write('dhikrly_bookmarked_books_v1', ['b1']);
    await settle();
    expect(isUndefined(b.engine.read('dhikrly_bookmarked_books_v1')), true, reason: 'not yet');
    await b.engine.syncNow();
    expect(jsStringify(b.engine.read('dhikrly_bookmarked_books_v1')), '["b1"]');
    await a.engine.dispose();
    await b.engine.dispose();
  });

  await asyncTest('server rows use the website’s columns and values', () async {
    final server = FakeServer();
    final a = device(server, 'phone');
    await a.engine.start(uid);
    a.engine.write('salah_log_v1', {
      '2026-12-25': {'dhuhr': null},
    });
    a.engine.write('dhikrly_bookmarked_books_v1', ['x']);
    await settle();
    final row = server.ops.firstWhere((o) => o['key'] == 'salah_log_v1');
    expect(jsStringify(row.keys.toList()..sort()),
        '["client_ts","device_id","id","key","op_id","path","type","user_id","value"]');
    expect(row['type'], 'set');
    expect(jsStringify(row['path']), '["2026-12-25","dhuhr"]');
    expect(row['value'], null, reason: '“not prayed” is a real null');
    expect(row['user_id'], uid);
    expectTrue(RegExp(r'^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$').hasMatch(row['client_ts']! as String),
        reason: '${row['client_ts']}');
    expect(a.store.get(deviceKey), row['device_id']);
    await a.engine.dispose();
  });

  await asyncTest('a snapshot is kept after 500 ops', () async {
    final server = FakeServer();
    final a = device(server, 'phone');
    await a.engine.start(uid);
    for (var i = 0; i < 520; i++) {
      a.engine.write('dhikrly_names_memorized_v1', {for (var j = 0; j <= i; j++) '$j': true});
    }
    await settle(200);
    await a.engine.syncNow();
    await settle(50);
    expectTrue(((server.snapshot?['last_op_id'] as num?) ?? 0) >= 500,
        reason: 'snapshot at ${server.snapshot?['last_op_id']}');
    final b = device(server, 'web');
    await b.engine.start(uid);
    await settle();
    expect((b.engine.read('dhikrly_names_memorized_v1')! as Map).length, 520);
    await a.engine.dispose();
    await b.engine.dispose();
  });
}
