import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/widgets.dart';

import '../theme/app_theme.dart';
import 'dhikrly_icon.dart';
import 'widgets.dart';

/// Sunrise in the list of prayers, between Fajr and Dhuhr: when Fajr's time
/// ends. Not a prayer, so the sun stands where the tick would be.
Widget sunriseRow(BuildContext context, DateTime at) {
  final c = context.colors;
  return RowTile(
    title: 'Sunrise',
    sub: 'Fajr’s time ends',
    detail: formatClock(at.toLocal()),
    leading: SizedBox(
      width: 28,
      height: 28,
      child: Center(child: DhikrlyIcon(DhikrlyIconName.sunrise, color: c.ink3, size: 22)),
    ),
    semanticLabel: 'Sunrise, ${formatClock(at.toLocal())}, Fajr’s time ends',
  );
}
