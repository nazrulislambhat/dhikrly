import 'package:flutter/material.dart';

import 'tokens.dart';

/// The Swiss design for Flutter: Inter, one tint, grey cards on white, hairlines.
/// Screens read colours from [DhikrlyColors] (context.colors), named as on the web.
@immutable
class DhikrlyColors extends ThemeExtension<DhikrlyColors> {
  const DhikrlyColors(this.palette);

  final DhikrlyPalette palette;

  @override
  DhikrlyColors copyWith({DhikrlyPalette? palette}) => DhikrlyColors(palette ?? this.palette);

  @override
  DhikrlyColors lerp(DhikrlyColors? other, double t) => t < 0.5 ? this : (other ?? this);
}

extension DhikrlyContext on BuildContext {
  DhikrlyPalette get colors => Theme.of(this).extension<DhikrlyColors>()!.palette;
}

/// Text styles from the web's Swiss type scale (.s-display, .s-title, ...).
abstract final class DhikrlyType {
  static const display = TextStyle(fontSize: 44, height: 1.02, fontWeight: FontWeight.w800, letterSpacing: -1.76);
  static const title = TextStyle(fontSize: 24, height: 1.15, fontWeight: FontWeight.w700, letterSpacing: -0.48);
  static const head = TextStyle(fontSize: 13, height: 1.3, fontWeight: FontWeight.w600);
  static const body = TextStyle(fontSize: 16, height: 1.5, fontWeight: FontWeight.w400);
  static const small = TextStyle(fontSize: 13.5, height: 1.4, fontWeight: FontWeight.w400);
  static const number = TextStyle(
    fontWeight: FontWeight.w800,
    letterSpacing: -1.8,
    height: 1,
    fontFeatures: [FontFeature.tabularFigures()],
  );

  /// Sacred text. Always shown with its meaning and a named source.
  static const quran = TextStyle(fontFamily: 'Amiri', fontSize: 28, height: 1.9);
}

DhikrlyPalette paletteFor({required bool dark, required DhikrlyAccent accent}) {
  final base = dark ? DhikrlyTokens.dark : DhikrlyTokens.light;
  return dark
      ? base.withAccent(accent.dark, accent.darkOnTint, accent.darkSoft)
      : base.withAccent(accent.light, accent.lightOnTint, accent.lightSoft);
}

ThemeData buildTheme({required bool dark, required DhikrlyAccent accent}) {
  final p = paletteFor(dark: dark, accent: accent);
  final brightness = dark ? Brightness.dark : Brightness.light;
  final scheme = ColorScheme(
    brightness: brightness,
    primary: p.tint,
    onPrimary: p.onTint,
    secondary: p.tint,
    onSecondary: p.onTint,
    error: p.danger,
    onError: dark ? p.bg : const Color(0xFFFFFFFF),
    surface: p.bg,
    onSurface: p.ink,
    surfaceContainerHighest: p.alt,
    outline: p.line2,
    outlineVariant: p.line,
  );
  final text = (dark ? ThemeData.dark() : ThemeData.light()).textTheme.apply(
    fontFamily: 'Inter',
    bodyColor: p.ink,
    displayColor: p.ink,
  );

  return ThemeData(
    useMaterial3: true,
    brightness: brightness,
    colorScheme: scheme,
    fontFamily: 'Inter',
    textTheme: text,
    scaffoldBackgroundColor: p.bg,
    canvasColor: p.bg,
    dividerColor: p.line,
    dividerTheme: DividerThemeData(color: p.line, thickness: 1, space: 1),
    splashFactory: NoSplash.splashFactory,
    highlightColor: Colors.transparent,
    materialTapTargetSize: MaterialTapTargetSize.padded,
    extensions: [DhikrlyColors(p)],
  );
}
