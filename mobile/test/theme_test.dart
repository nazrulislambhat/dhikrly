import 'dart:math' as math;

import 'package:dhikrly/theme/app_theme.dart';
import 'package:dhikrly/theme/tokens.dart';
import 'package:flutter/painting.dart';
import 'package:flutter_test/flutter_test.dart';

double _lum(Color c) {
  double f(double v) => v <= 0.03928 ? v / 12.92 : math.pow((v + 0.055) / 1.055, 2.4).toDouble();
  return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
}

double contrast(Color a, Color b) {
  final hi = math.max(_lum(a), _lum(b));
  final lo = math.min(_lum(a), _lum(b));
  return (hi + 0.05) / (lo + 0.05);
}

void main() {
  test('emerald is the default, as on the web', () {
    expect(defaultAccentId, 'emerald');
    expect(DhikrlyTokens.light.tint, const Color(0xFF0B7A50));
    expect(DhikrlyTokens.dark.tint, const Color(0xFF3FCF95));
    expect(LogoSky.day, const Color(0xFF0B7A50));
    expect(dhikrlyAccents.first.id, 'emerald');
    expect(dhikrlyAccents.map((a) => a.id), containsAll(['blue', 'teal', 'plum', 'rose', 'amber', 'gold', 'graphite']));
    expect(dhikrlyAccents.map((a) => a.id), isNot(contains('green')));
  });

  test('every accent passes WCAG AA in light and dark', () {
    for (final a in dhikrlyAccents) {
      expect(contrast(a.light, DhikrlyTokens.light.bg), greaterThanOrEqualTo(4.5), reason: '${a.id} on white');
      expect(contrast(a.lightOnTint, a.light), greaterThanOrEqualTo(4.5), reason: '${a.id} text on tint');
      expect(contrast(a.dark, DhikrlyTokens.dark.bg), greaterThanOrEqualTo(4.5), reason: '${a.id} on dark');
      expect(contrast(a.darkOnTint, a.dark), greaterThanOrEqualTo(4.5), reason: '${a.id} dark text on tint');
    }
  });

  test('an accent replaces only the tint colours', () {
    final rose = dhikrlyAccents.firstWhere((a) => a.id == 'rose');
    final p = paletteFor(dark: false, accent: rose);
    expect(p.tint, rose.light);
    expect(p.tintSoft, rose.lightSoft);
    expect(p.bg, DhikrlyTokens.light.bg);
    expect(p.ink, DhikrlyTokens.light.ink);
  });
}
