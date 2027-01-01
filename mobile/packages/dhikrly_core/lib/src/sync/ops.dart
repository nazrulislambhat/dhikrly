// Change-log sync, the pure part: a port of the website's lib/sync/ops.ts.
//
// Every change becomes small ops on a stored key (set a field, remove it, add
// to a counter, add or remove a list item). The server numbers them and every
// device applies them in the same order. The Android app and the website make
// and apply the same ops, so either can change anything and both agree.

import 'js_json.dart';
import 'key_specs.dart';

export 'js_json.dart' show undefined, isUndefined, deepEqual, jsStringify, jsParse;
export 'key_specs.dart';

enum OpType { set, unset, incr, add, del }

/// One op. [value] is [undefined] for ops that carry none.
class SyncOp {
  SyncOp({
    required this.key,
    required this.type,
    required this.path,
    this.value = undefined,
    this.opId = '',
    this.clientTs = '',
    this.deviceId,
    this.id,
  });

  final String key;
  final OpType type;
  final List<String> path;
  final Object? value;
  final String opId;
  final String clientTs;
  final String? deviceId;

  /// The server's number; null until saved.
  final int? id;

  SyncOp copyWith({Object? value = undefined, String? clientTs, String? opId, String? deviceId, int? id}) => SyncOp(
        key: key,
        type: type,
        path: path,
        value: isUndefined(value) ? this.value : value,
        opId: opId ?? this.opId,
        clientTs: clientTs ?? this.clientTs,
        deviceId: deviceId ?? this.deviceId,
        id: id ?? this.id,
      );

  /// As the website keeps it in the queue (JSON.stringify drops undefined).
  Map<String, Object?> toQueueJson() => {
        'key': key,
        'type': type.name,
        'path': path,
        if (!isUndefined(value)) 'value': value,
        'op_id': opId,
        'client_ts': clientTs,
        if (deviceId != null) 'device_id': deviceId,
        if (id != null) 'id': id,
      };

  factory SyncOp.fromQueueJson(Map<String, Object?> j) => SyncOp(
        key: j['key']! as String,
        type: OpType.values.byName(j['type']! as String),
        path: (j['path']! as List).cast<String>(),
        value: j.containsKey('value') ? j['value'] : undefined,
        opId: (j['op_id'] as String?) ?? '',
        clientTs: (j['client_ts'] as String?) ?? '',
        deviceId: j['device_id'] as String?,
        id: (j['id'] as num?)?.toInt(),
      );

  /// A row of the server's sync_ops table as the website reads it back: a null
  /// value is real for 'set' ("not prayed"); other ops carry none.
  factory SyncOp.fromServerRow(Map<String, Object?> r) {
    final type = OpType.values.byName(r['type']! as String);
    final v = r['value'];
    return SyncOp(
      key: r['key']! as String,
      type: type,
      path: (r['path']! as List).cast<String>(),
      value: v == null && type != OpType.set ? undefined : v,
      opId: (r['op_id'] as String?) ?? '',
      clientTs: (r['client_ts'] as String?) ?? '',
      deviceId: r['device_id'] as String?,
      id: (r['id'] as num?)?.toInt(),
    );
  }

  @override
  String toString() => 'SyncOp($key ${type.name} ${path.join('.')} ${jsStringifyOrNull(value) ?? 'undefined'})';
}

/* ---------- values ---------- */

/// The stored text as a value: JSON, or the plain string for raw keys.
Object? parseStored(String? raw, KeySpec spec) {
  if (raw == null) return undefined;
  try {
    return jsParse(raw);
  } on FormatException {
    return spec.raw ? raw : undefined;
  }
}

String serialize(Object? value, KeySpec spec) {
  if (spec.raw && value is String) return value;
  return jsStringify(value);
}

bool _matches(List<String> path, List<String>? patterns) {
  if (patterns == null) return false;
  for (final p in patterns) {
    final parts = p.isEmpty ? const <String>[] : p.split('.');
    if (parts.length != path.length) continue;
    var ok = true;
    for (var i = 0; i < parts.length; i++) {
      if (parts[i] != '*' && parts[i] != path[i]) {
        ok = false;
        break;
      }
    }
    if (ok) return true;
  }
  return false;
}

Object? _field(Object? obj, String k) {
  if (obj is Map && obj.containsKey(k)) return obj[k];
  return undefined;
}

/* ---------- diff ---------- */

/// The ops that turn [before] into [after] for one key.
List<SyncOp> diffValue(String key, Object? before, Object? after, KeySpec spec) {
  final out = <SyncOp>[];

  void walk(Object? a, Object? b, List<String> path) {
    if (_matches(path, spec.local)) return;
    if (deepEqual(a, b)) return;
    if (isUndefined(b)) {
      out.add(SyncOp(key: key, type: OpType.unset, path: path));
      return;
    }
    if (_matches(path, spec.counters) && b is num && (isUndefined(a) || a is num)) {
      final by = b - (isUndefined(a) ? 0 : a as num);
      if (by != 0) out.add(SyncOp(key: key, type: OpType.incr, path: path, value: by));
      return;
    }
    if (_matches(path, spec.sets) && b is List && (isUndefined(a) || a is List)) {
      final prev = isUndefined(a) ? const <Object?>[] : a as List;
      for (final item in prev) {
        if (!b.any((x) => deepEqual(x, item))) out.add(SyncOp(key: key, type: OpType.del, path: path, value: item));
      }
      for (final item in b) {
        if (!prev.any((x) => deepEqual(x, item))) out.add(SyncOp(key: key, type: OpType.add, path: path, value: item));
      }
      return;
    }
    if (path.length < spec.depth && b is Map && (isUndefined(a) || a is Map)) {
      final prev = isUndefined(a) ? const <String, Object?>{} : a as Map;
      for (final k in keysOf(prev)) {
        if (!b.containsKey(k)) walk(prev[k], undefined, [...path, k]);
      }
      for (final k in keysOf(b)) {
        walk(_field(prev, k), b[k], [...path, k]);
      }
      return;
    }
    out.add(SyncOp(key: key, type: OpType.set, path: path, value: b));
  }

  walk(before, after, const []);
  return out;
}

/* ---------- apply ---------- */

/// The new value after one op; [undefined] means the key is removed.
Object? applyOp(Object? value, SyncOp op) {
  if (op.path.isEmpty) return _applyAt(value, op);
  final root = value is Map ? (clone(value)! as Map<String, Object?>) : <String, Object?>{};
  var node = root;
  for (var i = 0; i < op.path.length - 1; i++) {
    final k = op.path[i];
    if (node[k] is! Map) node[k] = <String, Object?>{};
    node = node[k]! as Map<String, Object?>;
  }
  final last = op.path.last;
  final next = _applyAt(_field(node, last), op);
  if (isUndefined(next)) {
    node.remove(last);
  } else {
    node[last] = next;
  }
  return root;
}

Object? _applyAt(Object? current, SyncOp op) {
  switch (op.type) {
    case OpType.set:
      return clone(op.value);
    case OpType.unset:
      return undefined;
    case OpType.incr:
      return (current is num ? current : 0) + jsNumberOrZero(op.value);
    case OpType.add:
      final list = current is List ? [...current] : <Object?>[];
      if (!list.any((x) => deepEqual(x, op.value))) list.add(clone(op.value));
      return list;
    case OpType.del:
      return current is List ? current.where((x) => !deepEqual(x, op.value)).toList() : <Object?>[];
  }
}

/* ---------- helpers for the engine ---------- */

/// One path is the same as, inside, or around the other.
bool related(SyncOp a, SyncOp b) {
  if (a.key != b.key) return false;
  final n = a.path.length < b.path.length ? a.path.length : b.path.length;
  for (var i = 0; i < n; i++) {
    if (a.path[i] != b.path[i]) return false;
  }
  return true;
}

bool _samePath(SyncOp a, SyncOp b) {
  if (a.key != b.key || a.path.length != b.path.length) return false;
  for (var i = 0; i < a.path.length; i++) {
    if (a.path[i] != b.path[i]) return false;
  }
  return true;
}

/// Shrink a queue of unsent ops: taps on one counter become one op, and a field
/// set twice keeps the newer value. Other ops keep their order.
List<SyncOp> coalesce(List<SyncOp> queue) {
  final out = <SyncOp>[];
  for (final op in queue) {
    var lastIdx = -1;
    for (var i = out.length - 1; i >= 0; i--) {
      if (related(out[i], op)) {
        lastIdx = i;
        break;
      }
    }
    final last = lastIdx >= 0 ? out[lastIdx] : null;
    if (last != null && _samePath(last, op)) {
      if (last.type == OpType.incr && op.type == OpType.incr) {
        final by = jsNumberRaw(last.value) + jsNumberRaw(op.value);
        out[lastIdx] = last.copyWith(value: by, clientTs: op.clientTs);
        if (by == 0) out.removeAt(lastIdx);
        continue;
      }
      if ((last.type == OpType.set || last.type == OpType.unset) &&
          (op.type == OpType.set || op.type == OpType.unset)) {
        out[lastIdx] = op;
        continue;
      }
    }
    out.add(op);
  }
  return out;
}

/// JavaScript's `Number(v)` for counter values (NaN stays NaN).
num jsNumberRaw(Object? v) {
  if (v is num) return v;
  final n = jsNumberOrZero(v);
  return n;
}

/// When a device first joins, keep what it has: counters take the larger
/// number, lists keep every item, and anything else takes the account's copy.
Object? mergeForJoin(Object? local, Object? server, KeySpec spec, [List<String> path = const []]) {
  if (isUndefined(local)) return server;
  if (isUndefined(server)) return local;
  if (_matches(path, spec.local)) return local;
  if (_matches(path, spec.counters) && local is num && server is num) return local > server ? local : server;
  if (_matches(path, spec.sets) && local is List && server is List) {
    final out = [...server];
    for (final item in local) {
      if (!out.any((x) => deepEqual(x, item))) out.add(item);
    }
    return out;
  }
  if (path.length < spec.depth && local is Map && server is Map) {
    final out = <String, Object?>{};
    final keys = <String>{...keysOf(server), ...keysOf(local)};
    for (final k in keys) {
      final v = mergeForJoin(_field(local, k), _field(server, k), spec, [...path, k]);
      if (!isUndefined(v)) out[k] = v;
    }
    return out;
  }
  return server;
}

/// Apply a batch from the server, in order, to the values on this device:
/// this device's own set-like ops are applied again so the server's order wins,
/// its counters are not counted twice, and unsent changes under a field another
/// device replaced are applied again on top. Returns the keys that changed.
Map<String, Object?> applyBatch(
  Map<String, Object?> values,
  List<SyncOp> batch,
  String deviceId,
  List<SyncOp> pending,
) {
  final next = <String, Object?>{...values};
  final touched = <String>{};
  final replaced = <SyncOp>[];
  void apply(SyncOp op) {
    next[op.key] = applyOp(next.containsKey(op.key) ? next[op.key] : undefined, op);
    touched.add(op.key);
  }

  final sorted = [...batch];
  // A stable sort, as Array.prototype.sort is.
  final indexed = [for (var i = 0; i < sorted.length; i++) (i, sorted[i])]..sort((x, y) {
      final c = (x.$2.id ?? 0).compareTo(y.$2.id ?? 0);
      return c != 0 ? c : x.$1.compareTo(y.$1);
    });
  for (final (_, op) in indexed) {
    final mine = op.deviceId == deviceId;
    if (!mine) {
      apply(op);
      if (op.type == OpType.set || op.type == OpType.unset) replaced.add(op);
      continue;
    }
    if (op.type != OpType.incr || replaced.any((r) => related(r, op))) apply(op);
  }
  for (final op in pending) {
    if (replaced.any((r) => related(r, op))) apply(op);
  }
  final changed = <String, Object?>{};
  for (final k in touched) {
    final before = values.containsKey(k) ? values[k] : undefined;
    if (!deepEqual(next[k], before)) changed[k] = next[k];
  }
  return changed;
}

/// A UUID-shaped id that is always the same for the same text (the website's
/// stableId: FNV-1a over UTF-16 code units, four seeds).
String stableId(String text) {
  final hex = StringBuffer();
  for (var seed = 0; seed < 4; seed++) {
    var h = (0x811c9dc5 ^ _imul(seed, 0x9e3779b9)) & 0xFFFFFFFF;
    for (final c in text.codeUnits) {
      h ^= c;
      h = _imul(h, 0x01000193);
    }
    hex.write(h.toRadixString(16).padLeft(8, '0'));
  }
  final s = hex.toString();
  return '${s.substring(0, 8)}-${s.substring(8, 12)}-5${s.substring(13, 16)}-a${s.substring(17, 20)}-${s.substring(20, 32)}';
}

/// Math.imul then `>>> 0`: 32-bit multiply, unsigned result.
int _imul(int a, int b) {
  final aLo = a & 0xFFFF;
  final aHi = (a >> 16) & 0xFFFF;
  final bLo = b & 0xFFFF;
  final bHi = (b >> 16) & 0xFFFF;
  final lo = aLo * bLo;
  final mid = ((aHi * bLo + aLo * bHi) & 0xFFFF) << 16;
  return (lo + mid) & 0xFFFFFFFF;
}
