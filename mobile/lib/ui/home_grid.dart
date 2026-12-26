import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/material.dart';

import '../data/today_model.dart';
import '../theme/app_theme.dart';
import '../theme/tokens.dart';
import 'dhikr_page.dart';
import 'dhikrly_icon.dart';
import 'halal_page.dart';
import 'masjids_page.dart';
import 'names_page.dart';
import 'qada_page.dart';
import 'qibla_page.dart';
import 'sunnah_page.dart';
import 'widgets.dart';

String _thousands(int n) => n.toString().replaceAllMapped(RegExp(r'\B(?=(\d{3})+(?!\d))'), (_) => ',');

/// Everything Dhikrly does, on Today, as a grid of tiles. Each tile shows
/// something real from your day and opens its page in one tap.
class HomeGrid extends StatelessWidget {
  const HomeGrid({super.key, required this.model, this.applied, this.onTab});

  final TodayModel model;
  final Stream<Set<String>>? applied;

  /// Opens a tab: 1 Prayer, 2 Qur'an, 3 Dhikr.
  final ValueChanged<int>? onTab;

  @override
  Widget build(BuildContext context) {
    final s = model.storage;
    void open(Widget page) => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => page));

    final progress = QuranProgress.fromStored(s.read(quranProgressKey));
    final last = progress.lastSurah == null ? null : surahByNumber(progress.lastSurah!);
    final today = progress.versesOn(localDateKey(model.now));

    final cat = periodCategory(model.now);
    final dueAdhkar = adhkarIn(cat);
    final checked = checkedOn(s.read(adhkarCheckedKey), dayKey(model.now));
    final adhkarDone = dueAdhkar.where((a) => checked[a.id] == true).length;

    final loc = model.location;
    final bearing = calculateQiblaBearing(loc.lat, loc.lng).round();
    final lifetime = lifetimeOf(s.read(tasbihLifetimeKey));
    final learned = flagsOf(s.read(namesMemorizedKey)).length;
    final sunnahDone = flagsOf(s.read(sunnahKeyFor(model.now))).length;
    final qada = model.qada.remaining;
    final city = loc.city.isEmpty ? 'you' : loc.city;

    return Padding(
      padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 28, DhikrlyTokens.gutter, 0),
      child: Column(
        children: [
          _row([
            (
              3,
              _Tile(
                label: 'Qur’an',
                icon: DhikrlyIconName.book,
                figure: last == null ? 'Start' : last.englishName,
                line: last == null
                    ? 'Arabic with its meaning'
                    : '${last.number}:${progress.lastAyah}${today > 0 ? ', $today read today' : ''}',
                feature: true,
                onTap: () => onTab?.call(2),
              ),
            ),
            (
              2,
              _Tile(
                label: 'Qibla',
                compact: true,
                icon: DhikrlyIconName.qibla,
                figure: '$bearing°',
                line: getCompassDirection(bearing.toDouble()).en,
                onTap: () => open(QiblaPage(model: model)),
              ),
            ),
          ]),
          _row([
            (
              1,
              _Tile(
                label: 'Masjids',
                icon: DhikrlyIconName.masjid,
                figure: 'Nearby',
                line: 'On a map near $city',
                onTap: () => open(MasjidsPage(model: model)),
              ),
            ),
            (
              1,
              _Tile(
                label: 'Halal check',
                icon: DhikrlyIconName.halal,
                figure: 'Scan',
                line: 'A barcode or ingredients',
                onTap: () => open(const HalalPage()),
              ),
            ),
          ]),
          _row([
            (
              1,
              _Tile(
                label: cat == 'morning' ? 'Morning adhkār' : 'Evening adhkār',
                compact: true,
                icon: cat == 'morning' ? DhikrlyIconName.wake : DhikrlyIconName.sleep,
                figure: '$adhkarDone/${dueAdhkar.length}',
                line: 'read today',
                onTap: () => onTab?.call(3),
              ),
            ),
            (
              1,
              _Tile(
                label: 'Tasbīḥ',
                compact: true,
                icon: DhikrlyIconName.beads,
                figure: lifetime > 0 ? _thousands(lifetime) : 'Count',
                line: lifetime > 0 ? 'counts in all' : 'Tap to count',
                onTap: () => open(
                  Scaffold(
                    body: Builder(
                      builder: (context) => DhikrPage(
                        storage: s,
                        applied: applied,
                        startOnCounter: true,
                        onBack: () => Navigator.of(context).maybePop(),
                      ),
                    ),
                  ),
                ),
              ),
            ),
            (
              1,
              _Tile(
                label: 'Qaḍāʾ',
                compact: true,
                icon: DhikrlyIconName.qada,
                figure: qada > 0 ? _thousands(qada) : '0',
                line: qada > 0 ? 'to make up' : 'None owed',
                onTap: () => open(QadaPage(model: model)),
              ),
            ),
          ]),
          _row([
            (
              1,
              _Tile(
                label: '99 Names',
                icon: DhikrlyIconName.names,
                figure: '$learned',
                line: 'learned',
                onTap: () => open(NamesPage(storage: s, applied: applied)),
              ),
            ),
            (
              1,
              _Tile(
                label: 'Sunnah',
                icon: DhikrlyIconName.fast,
                figure: '$sunnahDone/${sunnahItems.length}',
                line: 'kept today',
                onTap: () => open(SunnahPage(storage: s, applied: applied)),
              ),
            ),
          ]),
        ],
      ),
    );
  }

  /// One row of tiles, each taking its share of the width.
  Widget _row(List<(int, Widget)> tiles) => Padding(
    padding: const EdgeInsets.only(bottom: 10),
    child: IntrinsicHeight(
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          for (final (i, (flex, tile)) in tiles.indexed) ...[
            if (i > 0) const SizedBox(width: 10),
            Expanded(flex: flex, child: tile),
          ],
        ],
      ),
    ),
  );
}

class _Tile extends StatelessWidget {
  const _Tile({
    required this.label,
    required this.icon,
    required this.figure,
    required this.line,
    required this.onTap,
    this.feature = false,
    this.compact = false,
  });

  final String label;
  final DhikrlyIconName icon;
  final String figure;
  final String line;
  final VoidCallback onTap;

  /// The one tile in tint: the Qur'an, where you left off.
  final bool feature;

  /// A third of the row or less: the label goes under the icon, where it has
  /// the whole width, instead of being squeezed beside it.
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final bg = feature ? c.tint : c.alt;
    final ink = feature ? c.onTint : c.ink;
    final ink2 = feature ? c.onTint.withValues(alpha: 0.8) : c.ink2;
    return Semantics(
      button: true,
      label: '$label, $figure, $line',
      excludeSemantics: true,
      child: Material(
        color: bg,
        borderRadius: BorderRadius.circular(DhikrlyTokens.radiusCard),
        child: InkWell(
          borderRadius: BorderRadius.circular(DhikrlyTokens.radiusCard),
          onTap: withTap(onTap),
          enableFeedback: false,
          child: ConstrainedBox(
            constraints: BoxConstraints(minHeight: feature ? 132 : 112),
            child: Padding(
              padding: compact ? const EdgeInsets.fromLTRB(12, 12, 10, 12) : const EdgeInsets.fromLTRB(16, 14, 14, 14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  if (compact) ...[
                    ToolIcon(icon, size: 32, background: c.bg, color: c.tint),
                    const SizedBox(height: 8),
                    Text(
                      label,
                      maxLines: 2,
                      style: DhikrlyType.small.copyWith(color: ink, fontWeight: FontWeight.w600),
                    ),
                  ] else
                    Row(
                      children: [
                        ToolIcon(
                          icon,
                          size: 36,
                          background: feature ? c.onTint.withValues(alpha: 0.16) : c.bg,
                          color: feature ? c.onTint : c.tint,
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Text(
                            label,
                            maxLines: 2,
                            style: DhikrlyType.small.copyWith(color: ink, fontWeight: FontWeight.w600),
                          ),
                        ),
                      ],
                    ),
                  const SizedBox(height: 14),
                  const Spacer(),
                  Text(
                    figure,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: DhikrlyType.number.copyWith(
                      color: ink,
                      fontSize: feature ? 30 : (compact ? 22 : 26),
                      fontFeatures: const [FontFeature.tabularFigures()],
                    ),
                  ),
                  Text(line, maxLines: 2, style: DhikrlyType.small.copyWith(color: ink2, fontSize: 13)),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
