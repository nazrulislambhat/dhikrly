import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/material.dart';

import '../data/app_storage.dart';
import '../data/watch_keys.dart';
import '../theme/app_theme.dart';
import '../theme/tokens.dart';
import 'widgets.dart';

/// Insights: the overview the website shows (prayers kept, the Qur'an, the
/// 10,000 Istighfār) and its milestones. Prayer by prayer is in the Prayer tab.
class InsightsPage extends StatelessWidget {
  const InsightsPage({super.key, required this.storage, this.applied, this.onPrayerInsights});

  final AppStorage storage;
  final Stream<Set<String>>? applied;
  final VoidCallback? onPrayerInsights;

  @override
  Widget build(BuildContext context) {
    return WatchKeys(
      keys: const {salahLogKey, quranTrackerKey, istighfarKey, quranProgressKey},
      applied: applied,
      builder: (context) {
        final c = context.colors;
        final log = storage.read(salahLogKey);
        final tracker = storage.read(quranTrackerKey);
        final ist = IstighfarState.fromStored(
          storage.read(istighfarKey),
          formulaIds: istighfarFormulas.map((f) => f.id).toList(),
        );
        final days = dayKeysEnding(dayKey(DateTime.now()), 30);
        var kept = 0;
        for (final d in days) {
          kept += dayOf(log, d).kept;
        }
        final done = completedSurahs(tracker).length;
        final ayahs = ayahsRead(tracker);
        final list = milestones(
          salahLog: log,
          quranTracker: tracker,
          istighfarCount: ist.count,
          istighfarRounds: ist.completedRounds,
        );
        final unlocked = list.where((m) => m.unlocked).length;
        Widget tile(String label, String figure, String line, {VoidCallback? onTap}) => Expanded(
          child: Semantics(
            button: onTap != null,
            label: '$label, $figure, $line',
            excludeSemantics: true,
            child: Material(
              color: c.alt,
              borderRadius: BorderRadius.circular(DhikrlyTokens.radiusCard),
              child: InkWell(
                borderRadius: BorderRadius.circular(DhikrlyTokens.radiusCard),
                enableFeedback: false,
                onTap: withTap(onTap),
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(16, 14, 14, 14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        label,
                        style: DhikrlyType.small.copyWith(color: c.ink2, fontWeight: FontWeight.w600),
                      ),
                      const SizedBox(height: 10),
                      Text(
                        figure,
                        style: DhikrlyType.number.copyWith(
                          color: c.ink,
                          fontSize: 28,
                          fontFeatures: const [FontFeature.tabularFigures()],
                        ),
                      ),
                      Text(line, style: DhikrlyType.small.copyWith(color: c.ink2, fontSize: 13)),
                    ],
                  ),
                ),
              ),
            ),
          ),
        );
        return SubPage(
          title: 'Insights',
          subtitle: 'The last 30 days and everything so far',
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 8, DhikrlyTokens.gutter, 0),
              child: Column(
                children: [
                  IntrinsicHeight(
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        tile('Prayers kept', '$kept', 'of 150 in 30 days', onTap: onPrayerInsights),
                        const SizedBox(width: 10),
                        tile('Qur’an', '$done/114', '${_thousands(ayahs)} āyāt read'),
                      ],
                    ),
                  ),
                  const SizedBox(height: 10),
                  IntrinsicHeight(
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        tile('Istighfār', _thousands(ist.count), 'of 10,000'),
                        const SizedBox(width: 10),
                        tile('Milestones', '$unlocked/${list.length}', 'reached'),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            SectionHead('Milestones', trailing: Text('$unlocked of ${list.length}')),
            for (final m in list)
              RowTile(
                title: m.title,
                sub: m.desc,
                leading: StateTile(state: m.unlocked ? TileState.done : TileState.later, size: 24),
                semanticLabel: '${m.title}, ${m.unlocked ? 'reached' : 'not yet'}',
              ),
          ],
        );
      },
    );
  }
}

String _thousands(int n) => n.toString().replaceAllMapped(RegExp(r'\B(?=(\d{3})+(?!\d))'), (_) => ',');
