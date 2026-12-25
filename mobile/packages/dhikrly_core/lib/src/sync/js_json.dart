// JSON values as JavaScript sees them, so the Dart sync makes exactly the ops
// the website makes: `undefined` apart from `null`, object keys in JavaScript's
// order, and JSON.stringify's output.

import 'dart:convert';

/// JavaScript's `undefined`: a field or key that isn't there. JSON `null` is
/// Dart `null`.
final class Undefined {
  const Undefined._();
  @override
  String toString() => 'undefined';
}

const Object undefined = Undefined._();

bool isUndefined(Object? v) => identical(v, undefined);

bool isObj(Object? v) => v is Map;

/// A canonical array index ("0", "1", ...), which JavaScript lists first.
bool _isIndex(String k) {
  if (k.isEmpty || k.length > 10) return false;
  if (k == '0') return true;
  if (k.codeUnitAt(0) == 0x30) return false;
  for (final c in k.codeUnits) {
    if (c < 0x30 || c > 0x39) return false;
  }
  return int.parse(k) < 4294967295;
}

/// `Object.keys(o)` order: array-index keys ascending, then the rest as added.
List<String> keysOf(Map<Object?, Object?> o) {
  final keys = o.keys.cast<String>().toList();
  final idx = keys.where(_isIndex).toList()..sort((a, b) => int.parse(a).compareTo(int.parse(b)));
  return [...idx, ...keys.where((k) => !_isIndex(k))];
}

/// `typeof v` in JavaScript, for the cases JSON can hold.
String jsType(Object? v) {
  if (isUndefined(v)) return 'undefined';
  if (v == null || v is Map || v is List) return 'object';
  if (v is num) return 'number';
  if (v is String) return 'string';
  if (v is bool) return 'boolean';
  return 'object';
}

bool deepEqual(Object? a, Object? b) {
  if (identical(a, b)) return true;
  if (a is num && b is num) return a == b;
  if (a is String || a is bool || b is String || b is bool) return a == b;
  if (jsType(a) != jsType(b) || a == null || b == null || jsType(a) != 'object') return false;
  if ((a is List) != (b is List)) return false;
  if (a is List && b is List) {
    if (a.length != b.length) return false;
    for (var i = 0; i < a.length; i++) {
      if (!deepEqual(a[i], b[i])) return false;
    }
    return true;
  }
  final ma = a as Map;
  final mb = b as Map;
  if (ma.length != mb.length) return false;
  for (final k in ma.keys) {
    if (!deepEqual(ma[k], mb.containsKey(k) ? mb[k] : undefined)) return false;
  }
  return true;
}

/// `JSON.parse(JSON.stringify(v))`: a deep copy without undefined fields.
Object? clone(Object? v) {
  if (isUndefined(v)) return undefined;
  return jsParse(jsStringify(v));
}

/// A number as JavaScript prints it: whole numbers without ".0".
String _jsNumber(num n) {
  if (n is int) return n.toString();
  if (n.isNaN || n.isInfinite) return 'null';
  if (n == n.truncateToDouble() && n.abs() < 1e21) return n.toInt().toString();
  var s = n.toString();
  // Dart writes 1e-7 as "1e-7" like JavaScript; make sure exponents carry a sign.
  if (s.contains('e') && !s.contains('e-') && !s.contains('e+')) s = s.replaceFirst('e', 'e+');
  return s;
}

/// `JSON.stringify(v)`, or null where JavaScript returns undefined.
String? jsStringifyOrNull(Object? v) {
  if (isUndefined(v)) return null;
  final b = StringBuffer();
  _write(b, v);
  return b.toString();
}

String jsStringify(Object? v) => jsStringifyOrNull(v) ?? 'null';

void _write(StringBuffer b, Object? v) {
  if (v == null || isUndefined(v)) {
    b.write('null');
  } else if (v is bool) {
    b.write(v ? 'true' : 'false');
  } else if (v is num) {
    b.write(_jsNumber(v));
  } else if (v is String) {
    b.write(jsonEncode(v));
  } else if (v is List) {
    b.write('[');
    for (var i = 0; i < v.length; i++) {
      if (i > 0) b.write(',');
      _write(b, v[i]);
    }
    b.write(']');
  } else if (v is Map) {
    b.write('{');
    var first = true;
    for (final k in keysOf(v)) {
      final x = v[k];
      if (isUndefined(x)) continue;
      if (!first) b.write(',');
      first = false;
      b.write(jsonEncode(k));
      b.write(':');
      _write(b, x);
    }
    b.write('}');
  } else {
    throw ArgumentError('Not a JSON value: $v');
  }
}

/// `JSON.parse(text)`, with maps that keep JavaScript's key order.
Object? jsParse(String text) => _order(jsonDecode(text));

Object? _order(Object? v) {
  if (v is Map) {
    final out = <String, Object?>{};
    for (final k in keysOf(v)) {
      out[k] = _order(v[k]);
    }
    return out;
  }
  if (v is List) return [for (final x in v) _order(x)];
  return v;
}

/// JavaScript's `Number(v) || 0` for an op's value.
num jsNumberOrZero(Object? v) {
  num? n;
  if (v is num) {
    n = v;
  } else if (v is bool) {
    n = v ? 1 : 0;
  } else if (v is String) {
    final t = v.trim();
    n = t.isEmpty ? 0 : num.tryParse(t);
  } else if (v == null) {
    n = 0;
  } else if (v is List && v.isEmpty) {
    n = 0;
  } else if (v is List && v.length == 1) {
    return jsNumberOrZero(v.first is String ? v.first : jsStringify(v.first));
  }
  if (n == null || n.isNaN || n == 0) return 0;
  return n;
}
