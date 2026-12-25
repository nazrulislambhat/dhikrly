import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../data/app_storage.dart';
import '../data/watch_keys.dart';
import '../theme/app_theme.dart';
import '../theme/tokens.dart';
import 'widgets.dart';

/// Sunnah practices with their hadith and reference, ticked per day as on
/// app/sunnah (dhikrly_sunnah_completed_<day>, synced).
class SunnahPage extends StatefulWidget {
  const SunnahPage({super.key, required this.storage, this.applied});

  final AppStorage storage;
  final Stream<Set<String>>? applied;

  @override
  State<SunnahPage> createState() => _SunnahPageState();
}

class _SunnahPageState extends State<SunnahPage> {
  String? _category;

  String get _key => sunnahKeyFor(DateTime.now());

  void _toggle(String id) {
    final next = toggleFlag(widget.storage.read(_key), id);
    widget.storage.write(_key, next);
    if (next[id] == true) HapticFeedback.lightImpact();
    setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    return WatchKeys(
      keys: {_key},
      applied: widget.applied,
      builder: (context) {
        final c = context.colors;
        final done = flagsOf(widget.storage.read(_key));
        final items = sunnahItems.where((s) => _category == null || s.category == _category).toList();
        return SubPage(
          title: 'Sunnah',
          subtitle: '${sunnahItems.where((s) => done.contains(s.id)).length} of ${sunnahItems.length} kept today',
          children: [
            SizedBox(
              height: 52,
              child: ListView(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 4, DhikrlyTokens.gutter, 4),
                children: [
                  Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: OptionChip(
                      label: 'All',
                      selected: _category == null,
                      onTap: () => setState(() => _category = null),
                    ),
                  ),
                  for (final cat in sunnahCategories)
                    Padding(
                      padding: const EdgeInsets.only(right: 8),
                      child: OptionChip(
                        label: cat.label,
                        selected: _category == cat.key,
                        onTap: () => setState(() => _category = cat.key),
                      ),
                    ),
                ],
              ),
            ),
            for (final s in items)
              Container(
                padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 18, DhikrlyTokens.gutter, 18),
                decoration: BoxDecoration(
                  border: Border(bottom: BorderSide(color: c.line)),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(
                          child: Text(
                            s.title,
                            style: DhikrlyType.body.copyWith(color: c.ink, fontWeight: FontWeight.w600),
                          ),
                        ),
                        const SizedBox(width: 12),
                        StateTile(state: done.contains(s.id) ? TileState.done : TileState.later, size: 24),
                      ],
                    ),
                    if (s.timeOfDay != null)
                      Text(s.timeOfDay!, style: DhikrlyType.small.copyWith(color: c.ink2, fontSize: 13)),
                    const SizedBox(height: 8),
                    Text(s.desc, style: DhikrlyType.body.copyWith(color: c.ink, fontSize: 15)),
                    if (s.arabicText != null) ...[
                      const SizedBox(height: 10),
                      Text(
                        s.arabicText!,
                        textDirection: TextDirection.rtl,
                        textAlign: TextAlign.right,
                        locale: const Locale('ar'),
                        style: DhikrlyType.quran.copyWith(color: c.ink, fontSize: 21, height: 1.9),
                      ),
                    ],
                    const SizedBox(height: 8),
                    Text(s.hadith, style: DhikrlyType.body.copyWith(color: c.ink2, fontSize: 14.5, height: 1.5)),
                    Text(s.reference, style: DhikrlyType.small.copyWith(color: c.ink3, fontSize: 12.5)),
                    const SizedBox(height: 12),
                    Align(
                      alignment: Alignment.centerLeft,
                      child: Semantics(
                        toggled: done.contains(s.id),
                        child: BlockButton(
                          label: done.contains(s.id) ? 'Done today' : 'Mark done',
                          kind: done.contains(s.id) ? ButtonKind.secondary : ButtonKind.primary,
                          onPressed: () => _toggle(s.id),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
          ],
        );
      },
    );
  }
}
