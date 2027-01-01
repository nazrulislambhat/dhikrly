import 'dart:async';
import 'dart:math' as math;

import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/material.dart';

import '../services/feedback.dart';
import '../data/app_storage.dart';
import '../data/today_model.dart';
import '../data/watch_keys.dart';
import '../theme/app_theme.dart';
import '../theme/tokens.dart';
import 'duas_view.dart';
import 'my_duas_view.dart';
import 'istighfar_view.dart';
import 'widgets.dart';

/// Dhikr: the adhkār to recite, ticked per day as on the website
/// (duas_checked_v3), and the Tasbīḥ counter, whose lifetime total syncs.
class DhikrPage extends StatefulWidget {
  const DhikrPage({super.key, required this.storage, this.applied, this.startOnCounter = false, this.onBack});

  final AppStorage storage;
  final Stream<Set<String>>? applied;

  /// Opens on the Tasbīḥ counter rather than the adhkār.
  final bool startOnCounter;

  /// Set when opened from Today rather than as a tab.
  final VoidCallback? onBack;

  @override
  State<DhikrPage> createState() => _DhikrPageState();
}

enum _View { adhkar, mine, tasbih, duas, istighfar }

class _DhikrPageState extends State<DhikrPage> {
  late _View _view = widget.startOnCounter ? _View.tasbih : _View.adhkar;

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      bottom: false,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          TopBar(title: 'Dhikr', onBack: widget.onBack),
          SizedBox(
            height: 52,
            child: ListView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 4, DhikrlyTokens.gutter, 8),
              children: [
                for (final (v, label) in const [
                  (_View.adhkar, 'Adhkār'),
                  (_View.mine, 'My duʿāʾ'),
                  (_View.tasbih, 'Tasbīḥ'),
                  (_View.duas, 'Duʿāʾ'),
                  (_View.istighfar, '10k Istighfār'),
                ])
                  Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: OptionChip(label: label, selected: _view == v, onTap: () => setState(() => _view = v)),
                  ),
              ],
            ),
          ),
          Expanded(
            child: switch (_view) {
              _View.tasbih => _Tasbih(storage: widget.storage, applied: widget.applied),
              _View.adhkar => _Adhkar(storage: widget.storage, applied: widget.applied),
              _View.duas => DuasView(storage: widget.storage, applied: widget.applied),
              _View.mine => MyDuasView(storage: widget.storage, applied: widget.applied),
              _View.istighfar => IstighfarView(storage: widget.storage, applied: widget.applied),
            },
          ),
        ],
      ),
    );
  }
}

// ── Adhkār ───────────────────────────────────────────────────────────────────

class _Adhkar extends StatefulWidget {
  const _Adhkar({required this.storage, this.applied});

  final AppStorage storage;
  final Stream<Set<String>>? applied;

  @override
  State<_Adhkar> createState() => _AdhkarState();
}

class _AdhkarState extends State<_Adhkar> {
  late String _category = periodCategory(DateTime.now());

  /// Today's counts, as the website's Adhkār Library keeps them.
  String get _countsKey => 'dhikrly_adhkar_completed_v1_${dayKey(DateTime.now())}';

  Map<String, int> get _counts {
    final v = widget.storage.read(_countsKey);
    return {
      if (v is Map)
        for (final e in v.entries)
          if (e.key is String && e.value is num) e.key as String: (e.value as num).toInt(),
    };
  }

  void _count(AdhkarItem a, int n) {
    widget.storage.write(_countsKey, {..._counts, a.id: n});
    final day = dayKey(DateTime.now());
    final recited = checkedOn(widget.storage.read(adhkarCheckedKey), day)[a.id] == true;
    if (n >= a.targetCount && !recited) {
      _toggle(a.id);
      AppFeedback.medium();
    } else {
      setState(() {});
    }
  }

  void _toggle(String id) {
    final day = dayKey(DateTime.now());
    final next = toggleChecked(widget.storage.read(adhkarCheckedKey), day, id);
    widget.storage.write(adhkarCheckedKey, next);
    final on = (next[day] as Map?)?[id] == true;
    if (on) AppFeedback.light();
    setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    return WatchKeys(
      keys: {adhkarCheckedKey, _countsKey},
      applied: widget.applied,
      builder: (context) {
        final c = context.colors;
        final items = adhkarIn(_category);
        final counts = _counts;
        final checked = checkedOn(widget.storage.read(adhkarCheckedKey), dayKey(DateTime.now()));
        final done = items.where((a) => checked[a.id] == true).length;
        final meta = adhkarCategories.firstWhere((m) => m.key == _category);
        return ListView(
          padding: const EdgeInsets.only(bottom: 120),
          children: [
            SizedBox(
              height: 52,
              child: ListView(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 4, DhikrlyTokens.gutter, 4),
                children: [
                  for (final cat in adhkarCategories)
                    if (adhkarIn(cat.key).isNotEmpty)
                      Padding(
                        padding: const EdgeInsets.only(right: 8),
                        child: OptionChip(
                          label: cat.label.replaceAll(' Adhkār', ''),
                          selected: cat.key == _category,
                          onTap: () => setState(() => _category = cat.key),
                        ),
                      ),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 12, DhikrlyTokens.gutter, 0),
              child: Text(meta.description, style: DhikrlyType.small.copyWith(color: c.ink2)),
            ),
            SectionHead(meta.label, trailing: Text('$done of ${items.length} read today')),
            for (final a in items)
              _AdhkarBlock(
                item: a,
                recited: checked[a.id] == true,
                count: checked[a.id] == true ? a.targetCount : (counts[a.id] ?? 0),
                onToggle: () => _toggle(a.id),
                onCount: (n) => _count(a, n),
              ),
          ],
        );
      },
    );
  }
}

/// One dhikr: its Arabic in Amiri, transliteration, meaning and named source.
class _AdhkarBlock extends StatelessWidget {
  const _AdhkarBlock({required this.item, required this.recited, required this.onToggle, this.count = 0, this.onCount});

  final AdhkarItem item;
  final bool recited;
  final VoidCallback onToggle;
  final int count;
  final ValueChanged<int>? onCount;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Container(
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
                  item.title,
                  style: DhikrlyType.body.copyWith(color: c.ink, fontWeight: FontWeight.w600, fontSize: 15.5),
                ),
              ),
              const SizedBox(width: 12),
              StateTile(state: recited ? TileState.done : TileState.later, size: 24),
            ],
          ),
          if (item.countLabel.isNotEmpty)
            Text(item.countLabel, style: DhikrlyType.small.copyWith(color: c.ink2, fontSize: 13)),
          const SizedBox(height: 12),
          Text(
            item.ar,
            textDirection: TextDirection.rtl,
            textAlign: TextAlign.right,
            locale: const Locale('ar'),
            style: DhikrlyType.quran.copyWith(color: c.ink, fontSize: 23, height: 1.9),
          ),
          const SizedBox(height: 8),
          Text(item.transliteration, style: DhikrlyType.small.copyWith(color: c.ink2, fontSize: 14)),
          const SizedBox(height: 6),
          Text(item.en, style: DhikrlyType.body.copyWith(color: c.ink2, fontSize: 14.5, height: 1.55)),
          const SizedBox(height: 6),
          Text(item.source.replaceAll(' · ', ', '), style: DhikrlyType.small.copyWith(color: c.ink3, fontSize: 12.5)),
          const SizedBox(height: 14),
          if (item.targetCount > 1 && !recited && onCount != null) ...[
            Text(
              '$count of ${item.targetCount}',
              style: DhikrlyType.number.copyWith(
                color: c.ink,
                fontSize: 26,
                fontFeatures: const [FontFeature.tabularFigures()],
              ),
            ),
            const SizedBox(height: 8),
            ClipRRect(
              borderRadius: BorderRadius.circular(3),
              child: LinearProgressIndicator(
                value: count / item.targetCount,
                minHeight: 5,
                color: c.tint,
                backgroundColor: c.fill,
              ),
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: BlockButton(
                    label: 'Complete all (${item.targetCount}×)',
                    kind: ButtonKind.secondary,
                    onPressed: () => onCount!(item.targetCount),
                  ),
                ),
                const SizedBox(width: 10),
                SizedBox(
                  width: 96,
                  child: BlockButton(label: '+1', onPressed: () => onCount!(count + 1)),
                ),
              ],
            ),
          ] else
            Align(
              alignment: Alignment.centerLeft,
              child: Semantics(
                toggled: recited,
                child: BlockButton(
                  label: recited ? 'Recited today' : 'Mark recited',
                  kind: recited ? ButtonKind.secondary : ButtonKind.primary,
                  onPressed: () {
                    if (recited) onCount?.call(0);
                    onToggle();
                  },
                ),
              ),
            ),
        ],
      ),
    );
  }
}

// ── Tasbīḥ ───────────────────────────────────────────────────────────────────

class _Tasbih extends StatefulWidget {
  const _Tasbih({required this.storage, this.applied});

  final AppStorage storage;
  final Stream<Set<String>>? applied;

  @override
  State<_Tasbih> createState() => _TasbihState();
}

class _TasbihState extends State<_Tasbih> {
  final _session = TasbihSession();
  bool _done = false;
  StreamSubscription<Set<String>>? _sub;

  /// The running count, preset and goal, synced with the account and the
  /// website's Tasbīḥ (tasbih_counter_v1).
  static const _counterKey = 'tasbih_counter_v1';

  void _restore() {
    final v = widget.storage.read(_counterKey);
    if (v is! Map) return;
    final s = _session;
    final preset = dhikrPresets.where((p) => p.id == v['presetId']).firstOrNull;
    if (preset != null) s.preset = preset;
    if (v['target'] is num) s.target = (v['target'] as num).toInt();
    if (v['count'] is num) s.count = (v['count'] as num).toInt().clamp(0, 1 << 30);
    if (v['rounds'] is num) s.rounds = (v['rounds'] as num).toInt().clamp(0, 1 << 30);
    if (v['sequence'] is bool) s.sequence = v['sequence'] as bool;
    if (v['sequenceStep'] is num) s.sequenceStep = (v['sequenceStep'] as num).toInt() % 3;
  }

  void _persist() {
    final s = _session;
    final v = widget.storage.read(_counterKey);
    widget.storage.write(_counterKey, {
      if (v is Map) ...v.cast<String, Object?>(),
      'count': s.count,
      'rounds': s.rounds,
      'target': s.target,
      'presetId': s.preset.id,
      'sequence': s.sequence,
      'sequenceStep': s.sequenceStep,
    });
  }

  @override
  void initState() {
    super.initState();
    _restore();
    _sub = widget.applied?.listen((keys) {
      if (keys.contains(_counterKey) && mounted) setState(_restore);
    });
    TodayModel.tasbihTaken.addListener(_fromWidget);
  }

  /// Taps on the home-screen widget were added to the count.
  void _fromWidget() {
    if (mounted) setState(_restore);
  }

  @override
  void dispose() {
    TodayModel.tasbihTaken.removeListener(_fromWidget);
    unawaited(_sub?.cancel());
    super.dispose();
  }

  /// Every change to the count, the preset or the goal is kept.
  @override
  void setState(VoidCallback fn) {
    super.setState(fn);
    _persist();
  }

  int get _lifetime => lifetimeOf(widget.storage.read(tasbihLifetimeKey));

  void _tap() {
    final round = _session.increment();
    // The lifetime total is a counter, so taps on two devices both count.
    widget.storage.write(tasbihLifetimeKey, _lifetime + 1);
    if (round) {
      AppFeedback.heavy();
      _done = true;
      Future<void>.delayed(const Duration(milliseconds: 2200), () {
        if (mounted) setState(() => _done = false);
      });
    } else {
      AppFeedback.tap();
    }
    setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final s = _session;
    final p = s.preset;
    const goals = [(33, '33'), (34, '34'), (100, '100'), (1000, '1000'), (0, 'No limit')];
    return WatchKeys(
      keys: const {tasbihLifetimeKey},
      applied: widget.applied,
      builder: (context) => ListView(
        padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 8, DhikrlyTokens.gutter, 120),
        children: [
          if (s.sequence)
            Text(
              'After-prayer tasbīḥ, ${s.sequenceStep + 1} of 3',
              textAlign: TextAlign.center,
              style: DhikrlyType.small.copyWith(color: c.ink2),
            ),
          Text(
            p.nameAr,
            textAlign: TextAlign.center,
            textDirection: TextDirection.rtl,
            locale: const Locale('ar'),
            style: DhikrlyType.quran.copyWith(color: c.ink, fontSize: 34, height: 1.8),
          ),
          Text(
            '${p.transliteration}. ${p.meaning}.',
            textAlign: TextAlign.center,
            style: DhikrlyType.small.copyWith(color: c.ink2, fontSize: 15),
          ),
          const SizedBox(height: 24),
          Center(
            child: Semantics(
              button: true,
              label: s.target > 0 ? 'Count. ${s.count} of ${s.target}' : 'Count. ${s.count}',
              excludeSemantics: true,
              child: GestureDetector(
                onTap: _tap,
                child: SizedBox(
                  width: 250,
                  height: 250,
                  child: CustomPaint(
                    // In front of the grey disc, so the ring shows over its edge.
                    foregroundPainter: _Ring(
                      track: c.tintSoft,
                      fill: c.tint,
                      progress: s.target > 0 ? math.min(1, s.count / s.target) : null,
                    ),
                    child: DecoratedBox(
                      decoration: BoxDecoration(color: c.alt, shape: BoxShape.circle),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          BigNumber('${s.count}', size: 104, tint: false),
                          Text(
                            _done
                                ? 'Done'
                                : s.target > 0
                                ? 'of ${s.target}'
                                : 'no limit',
                            style: DhikrlyType.small.copyWith(color: c.ink2, fontSize: 15, fontWeight: FontWeight.w500),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
          const SizedBox(height: 16),
          Text(
            'Tap the circle.${s.rounds > 0 ? ' ${s.rounds} ${s.rounds == 1 ? 'round' : 'rounds'} done.' : ''}',
            textAlign: TextAlign.center,
            style: DhikrlyType.small.copyWith(color: c.ink2),
          ),
          const SizedBox(height: 14),
          Wrap(
            alignment: WrapAlignment.center,
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final (value, label) in goals)
                OptionChip(label: label, selected: s.target == value, onTap: () => setState(() => s.setGoal(value))),
            ],
          ),
          const SizedBox(height: 4),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              QuietButton(label: 'Undo last count', onPressed: s.canUndo ? () => setState(s.undo) : null),
              QuietButton(label: 'Reset', muted: true, onPressed: () => setState(s.reset)),
            ],
          ),
          const SizedBox(height: 8),
          BlockButton(
            label: 'Start after-prayer tasbīḥ',
            kind: ButtonKind.secondary,
            onPressed: () => setState(s.startAfterPrayer),
          ),
          Padding(
            padding: const EdgeInsets.only(top: 6),
            child: Text(
              'Subḥān Allāh 33, al-ḥamdu lillāh 33 and Allāhu akbar 34, one after another.',
              textAlign: TextAlign.center,
              style: DhikrlyType.small.copyWith(color: c.ink2, fontSize: 13),
            ),
          ),
          const SectionHead('Dhikr'),
          for (final d in dhikrPresets)
            RowTile(
              title: d.name,
              sub: d.meaning,
              detail: d.defaultTarget > 0 ? '${d.defaultTarget}' : null,
              leading: StateTile(state: d.id == p.id ? TileState.done : TileState.later, size: 22),
              semanticLabel: '${d.name}, ${d.meaning}${d.id == p.id ? ', chosen' : ''}',
              onTap: () => setState(() => s.choose(d)),
            ),
          const SizedBox(height: 16),
          Text(
            _lifetime > 0
                ? '${_lifetime.toString().replaceAllMapped(RegExp(r'\B(?=(\d{3})+(?!\d))'), (_) => ',')} counts in all'
                : '',
            textAlign: TextAlign.center,
            style: DhikrlyType.small.copyWith(color: c.ink2),
          ),
        ],
      ),
    );
  }
}

/// The ring round the counter, filling as the count nears the goal.
class _Ring extends CustomPainter {
  const _Ring({required this.track, required this.fill, required this.progress});

  final Color track;
  final Color fill;
  final double? progress;

  @override
  void paint(Canvas canvas, Size size) {
    final rect = Rect.fromCircle(center: size.center(Offset.zero), radius: size.width / 2 - 6);
    final stroke = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 8
      ..strokeCap = StrokeCap.round;
    canvas.drawArc(rect, 0, math.pi * 2, false, stroke..color = track);
    final p = progress;
    if (p != null && p > 0) canvas.drawArc(rect, -math.pi / 2, math.pi * 2 * p, false, stroke..color = fill);
  }

  @override
  bool shouldRepaint(_Ring old) => old.progress != progress || old.fill != fill || old.track != track;
}
