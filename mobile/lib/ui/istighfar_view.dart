import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../data/app_storage.dart';
import '../data/watch_keys.dart';
import '../theme/app_theme.dart';
import '../theme/tokens.dart';
import 'widgets.dart';

String _thousands(int n) => n.toString().replaceAllMapped(RegExp(r'\B(?=(\d{3})+(?!\d))'), (_) => ',');

/// The 10,000 Istighfār, as on the website: one count towards ten thousand,
/// with today's share, the formula you're saying, and its virtues. The count
/// syncs (dhikrly_10k_istighfar_v1).
class IstighfarView extends StatefulWidget {
  const IstighfarView({super.key, required this.storage, this.applied});

  final AppStorage storage;
  final Stream<Set<String>>? applied;

  @override
  State<IstighfarView> createState() => _IstighfarViewState();
}

class _IstighfarViewState extends State<IstighfarView> {
  static final _ids = istighfarFormulas.map((f) => f.id).toList();

  IstighfarState get _s => IstighfarState.fromStored(widget.storage.read(istighfarKey), formulaIds: _ids);

  void _count(int n) {
    final before = _s;
    final next = before.add(n, DateTime.now());
    widget.storage.write(istighfarKey, next);
    HapticFeedback.lightImpact();
    final after = IstighfarState.fromStored(next, formulaIds: _ids);
    final m = IstighfarState.passed(before.count, after.count, [for (final x in istighfarMilestones) x.count]);
    setState(() {});
    if (m != null && mounted) {
      final milestone = istighfarMilestones.firstWhere((x) => x.count == m);
      HapticFeedback.mediumImpact();
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(milestone.reflection)));
    }
  }

  Future<void> _reset() async {
    final c = context.colors;
    final ok = await showModalBottomSheet<bool>(
      context: context,
      showDragHandle: true,
      backgroundColor: c.bg,
      builder: (sheet) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 0, DhikrlyTokens.gutter, 20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text('Start the count again?', style: DhikrlyType.title.copyWith(color: c.ink, fontSize: 22)),
              const SizedBox(height: 6),
              Text(
                'The count goes back to zero. Rounds you finished and your days stay.',
                style: DhikrlyType.small.copyWith(color: c.ink2),
              ),
              const SizedBox(height: 20),
              BlockButton(
                label: 'Start again',
                kind: ButtonKind.danger,
                onPressed: () => Navigator.of(sheet).pop(true),
              ),
              const SizedBox(height: 10),
              BlockButton(
                label: 'Keep counting',
                kind: ButtonKind.secondary,
                onPressed: () => Navigator.of(sheet).pop(false),
              ),
            ],
          ),
        ),
      ),
    );
    if (ok != true) return;
    widget.storage.write(istighfarKey, _s.reset(DateTime.now()));
    setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    return WatchKeys(
      keys: const {istighfarKey},
      applied: widget.applied,
      builder: (context) {
        final c = context.colors;
        final s = _s;
        final f = istighfarFormulas.firstWhere((x) => x.id == s.formulaId);
        final pct = (s.count / s.target).clamp(0.0, 1.0);
        final today = s.todayOn(DateTime.now());
        return ListView(
          padding: const EdgeInsets.only(bottom: 120),
          children: [
            const SizedBox(height: 8),
            GreyCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Towards ${_thousands(s.target)}',
                    style: DhikrlyType.small.copyWith(color: c.ink2, fontWeight: FontWeight.w500),
                  ),
                  BigNumber(_thousands(s.count), size: 54),
                  const SizedBox(height: 4),
                  Text(
                    [
                      '${_thousands(today)} today',
                      if (s.completedRounds > 0)
                        '${s.completedRounds} ${s.completedRounds == 1 ? 'round' : 'rounds'} finished',
                    ].join('. '),
                    style: DhikrlyType.small.copyWith(color: c.ink2),
                  ),
                  const SizedBox(height: 14),
                  Semantics(
                    label: 'Progress to ten thousand',
                    value: '${(pct * 100).round()}%',
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(3),
                      child: LinearProgressIndicator(value: pct, minHeight: 6, color: c.tint, backgroundColor: c.fill),
                    ),
                  ),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 20, DhikrlyTokens.gutter, 0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(
                    f.arabic,
                    textDirection: TextDirection.rtl,
                    textAlign: TextAlign.center,
                    locale: const Locale('ar'),
                    style: DhikrlyType.quran.copyWith(color: c.ink, fontSize: 28, height: 1.8),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    f.transliteration,
                    textAlign: TextAlign.center,
                    style: DhikrlyType.small.copyWith(color: c.ink2, fontSize: 14),
                  ),
                  Text(
                    f.meaning,
                    textAlign: TextAlign.center,
                    style: DhikrlyType.body.copyWith(color: c.ink, fontSize: 15),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    f.note,
                    textAlign: TextAlign.center,
                    style: DhikrlyType.small.copyWith(color: c.ink3, fontSize: 12.5),
                  ),
                  const SizedBox(height: 18),
                  Semantics(
                    button: true,
                    label: 'Count one. ${_thousands(s.count)} so far',
                    excludeSemantics: true,
                    child: BlockButton(label: 'Count', large: true, onPressed: () => _count(1)),
                  ),
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      for (final (i, n) in const [10, 33, 100].indexed) ...[
                        if (i > 0) const SizedBox(width: 8),
                        Expanded(
                          child: BlockButton(label: 'Add $n', kind: ButtonKind.secondary, onPressed: () => _count(n)),
                        ),
                      ],
                    ],
                  ),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      QuietButton(
                        label: 'Undo last count',
                        onPressed: s.canUndo
                            ? () {
                                widget.storage.write(istighfarKey, s.undo(DateTime.now()));
                                setState(() {});
                              }
                            : null,
                      ),
                      QuietButton(label: 'Start again', muted: true, onPressed: s.count > 0 ? _reset : null),
                    ],
                  ),
                ],
              ),
            ),
            const SectionHead('What you say'),
            for (final x in istighfarFormulas)
              RowTile(
                title: x.transliteration,
                sub: x.meaning,
                leading: StateTile(state: x.id == f.id ? TileState.done : TileState.later, size: 22),
                semanticLabel: '${x.transliteration}${x.id == f.id ? ', chosen' : ''}',
                onTap: () {
                  widget.storage.write(istighfarKey, s.withFormula(x.id, DateTime.now()));
                  setState(() {});
                },
              ),
            const SectionHead('Why istighfār'),
            for (final v in istighfarVirtues)
              Container(
                padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 16, DhikrlyTokens.gutter, 16),
                decoration: BoxDecoration(
                  border: Border(bottom: BorderSide(color: c.line)),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    if (v.arabic != null) ...[
                      Text(
                        v.arabic!.replaceAll(' • ', ' '),
                        textDirection: TextDirection.rtl,
                        textAlign: TextAlign.right,
                        locale: const Locale('ar'),
                        style: DhikrlyType.quran.copyWith(color: c.ink, fontSize: 21, height: 1.9),
                      ),
                      const SizedBox(height: 8),
                    ],
                    Text(v.text, style: DhikrlyType.body.copyWith(color: c.ink, fontSize: 14.5, height: 1.55)),
                    const SizedBox(height: 6),
                    Text(
                      v.source.replaceAll(' · ', ', '),
                      style: DhikrlyType.small.copyWith(color: c.ink3, fontSize: 12.5),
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
