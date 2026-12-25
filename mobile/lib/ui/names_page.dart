import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/material.dart';

import '../data/app_storage.dart';
import '../data/watch_keys.dart';
import '../theme/app_theme.dart';
import '../theme/tokens.dart';
import 'widgets.dart';

/// The 99 Names: each with its Arabic, meaning and Qur'anic reference, marked
/// learned or kept, as app/names (synced).
class NamesPage extends StatefulWidget {
  const NamesPage({super.key, required this.storage, this.applied});

  final AppStorage storage;
  final Stream<Set<String>>? applied;

  @override
  State<NamesPage> createState() => _NamesPageState();
}

enum _Filter { all, learning, learned, kept }

class _NamesPageState extends State<NamesPage> {
  _Filter _filter = _Filter.all;
  String _query = '';

  @override
  Widget build(BuildContext context) {
    return WatchKeys(
      keys: const {namesMemorizedKey, namesFavoritesKey},
      applied: widget.applied,
      builder: (context) {
        final c = context.colors;
        final learned = flagsOf(widget.storage.read(namesMemorizedKey));
        final kept = flagsOf(widget.storage.read(namesFavoritesKey));
        final q = _query.trim().toLowerCase();
        final names = divineNames.where((n) {
          final id = '${n.number}';
          if (_filter == _Filter.learned && !learned.contains(id)) return false;
          if (_filter == _Filter.kept && !kept.contains(id)) return false;
          if (_filter == _Filter.learning && learned.contains(id)) return false;
          if (q.isEmpty) return true;
          return n.transliteration.toLowerCase().contains(q) ||
              n.name.toLowerCase().contains(q) ||
              n.meaning.toLowerCase().contains(q) ||
              '${n.number}' == q;
        }).toList();
        return SubPage(
          title: 'The 99 Names',
          subtitle: '${learned.length} of 99 learned',
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 4, DhikrlyTokens.gutter, 8),
              child: TextField(
                onChanged: (v) => setState(() => _query = v),
                decoration: InputDecoration(
                  hintText: 'Search by name, meaning or number',
                  filled: true,
                  fillColor: c.alt,
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(DhikrlyTokens.radiusButton),
                    borderSide: BorderSide.none,
                  ),
                ),
              ),
            ),
            SizedBox(
              height: 52,
              child: ListView(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 4, DhikrlyTokens.gutter, 4),
                children: [
                  for (final (f, label) in const [
                    (_Filter.all, 'All'),
                    (_Filter.learning, 'To learn'),
                    (_Filter.learned, 'Learned'),
                    (_Filter.kept, 'Kept'),
                  ])
                    Padding(
                      padding: const EdgeInsets.only(right: 8),
                      child: OptionChip(label: label, selected: _filter == f, onTap: () => setState(() => _filter = f)),
                    ),
                ],
              ),
            ),
            if (names.isEmpty)
              Padding(
                padding: const EdgeInsets.all(DhikrlyTokens.gutter),
                child: Text(
                  _filter == _Filter.kept ? 'Keep a name to find it here.' : 'No name matches that.',
                  style: DhikrlyType.body.copyWith(color: c.ink2),
                ),
              ),
            for (final n in names)
              RowTile(
                title: n.transliteration,
                sub: n.meaning,
                leading: SizedBox(
                  width: 28,
                  child: Text(
                    '${n.number}',
                    style: DhikrlyType.small.copyWith(
                      color: learned.contains('${n.number}') ? c.tint : c.ink3,
                      fontWeight: FontWeight.w600,
                      fontFeatures: const [FontFeature.tabularFigures()],
                    ),
                  ),
                ),
                trailing: Text(
                  n.nameAr,
                  textDirection: TextDirection.rtl,
                  style: DhikrlyType.quran.copyWith(color: c.ink, fontSize: 22, height: 1.5),
                ),
                semanticLabel:
                    '${n.number}, ${n.transliteration}, ${n.meaning}'
                    '${learned.contains('${n.number}') ? ', learned' : ''}',
                onTap: () => _open(context, n),
              ),
          ],
        );
      },
    );
  }

  Future<void> _open(BuildContext context, DivineName n) => showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    showDragHandle: true,
    backgroundColor: context.colors.bg,
    builder: (_) => _NameSheet(storage: widget.storage, name: n, onChanged: () => setState(() {})),
  );
}

class _NameSheet extends StatefulWidget {
  const _NameSheet({required this.storage, required this.name, required this.onChanged});

  final AppStorage storage;
  final DivineName name;
  final VoidCallback onChanged;

  @override
  State<_NameSheet> createState() => _NameSheetState();
}

class _NameSheetState extends State<_NameSheet> {
  void _toggle(String key) {
    widget.storage.write(key, toggleFlag(widget.storage.read(key), '${widget.name.number}'));
    widget.onChanged();
    setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final n = widget.name;
    final id = '${n.number}';
    final learned = flagsOf(widget.storage.read(namesMemorizedKey)).contains(id);
    final kept = flagsOf(widget.storage.read(namesFavoritesKey)).contains(id);
    return SafeArea(
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 0, DhikrlyTokens.gutter, 24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text('${n.number} of 99', style: DhikrlyType.small.copyWith(color: c.ink2)),
            Text(
              n.nameAr,
              textAlign: TextAlign.center,
              textDirection: TextDirection.rtl,
              locale: const Locale('ar'),
              style: DhikrlyType.quran.copyWith(color: c.ink, fontSize: 52, height: 1.7),
            ),
            Semantics(
              header: true,
              child: Text(
                n.transliteration,
                textAlign: TextAlign.center,
                style: DhikrlyType.title.copyWith(color: c.ink, fontSize: 24),
              ),
            ),
            Text(
              n.meaning,
              textAlign: TextAlign.center,
              style: DhikrlyType.body.copyWith(color: c.tint),
            ),
            const SizedBox(height: 18),
            Text(n.explanation, style: DhikrlyType.body.copyWith(color: c.ink, fontSize: 15.5, height: 1.55)),
            const SizedBox(height: 12),
            Text(n.reflection, style: DhikrlyType.body.copyWith(color: c.ink2, fontSize: 14.5, height: 1.55)),
            const SizedBox(height: 10),
            Text(n.quranicReference, style: DhikrlyType.small.copyWith(color: c.ink3, fontSize: 12.5)),
            const SizedBox(height: 20),
            BlockButton(
              label: learned ? 'Learned' : 'Mark learned',
              kind: learned ? ButtonKind.secondary : ButtonKind.primary,
              onPressed: () => _toggle(namesMemorizedKey),
            ),
            const SizedBox(height: 8),
            QuietButton(label: kept ? 'Remove from kept' : 'Keep', onPressed: () => _toggle(namesFavoritesKey)),
          ],
        ),
      ),
    );
  }
}
