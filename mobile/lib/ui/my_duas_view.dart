import 'dart:async';

import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/material.dart';

import '../data/app_storage.dart';
import '../data/watch_keys.dart';
import '../services/feedback.dart';
import '../theme/app_theme.dart';
import '../theme/tokens.dart';
import 'widgets.dart';

/// The duʿāʾ collection from data/duas.json, by session. A tick is saved in
/// duas_checked_v3 like the website's Adhkār page, so it syncs.
class MyDuasView extends StatefulWidget {
  const MyDuasView({super.key, required this.storage, this.applied});

  final AppStorage storage;
  final Stream<Set<String>>? applied;

  @override
  State<MyDuasView> createState() => _MyDuasViewState();
}

class _MyDuasViewState extends State<MyDuasView> {
  late String _session = periodCategory(DateTime.now()) == 'morning' ? 'Morning' : 'Evening';

  List<MyDua> _in(String session) => myDuas.where((d) => d.sessions.contains(session)).toList();

  void _open(List<MyDua> list, int index) => Navigator.of(context).push(
    MaterialPageRoute<void>(
      builder: (_) => MyDuaFlowPage(storage: widget.storage, duas: list, start: index, session: _session),
    ),
  );

  @override
  Widget build(BuildContext context) {
    return WatchKeys(
      keys: const {adhkarCheckedKey, myDuaCountsKey},
      applied: widget.applied,
      builder: (context) {
        final c = context.colors;
        final day = dayKey(DateTime.now());
        final checked = checkedOn(widget.storage.read(adhkarCheckedKey), day);
        final counts = countsOn(widget.storage.read(myDuaCountsKey), day);
        final sessions = [
          for (final s in myDuaSessions)
            if (_in(s).isNotEmpty) s,
        ];
        if (!sessions.contains(_session)) _session = sessions.first;
        final list = _in(_session);
        final done = list.where((d) => checked[d.id] == true).length;
        final firstOpen = list.indexWhere((d) => checked[d.id] != true);
        return ListView(
          padding: const EdgeInsets.only(bottom: 120),
          children: [
            SizedBox(
              height: 52,
              child: ListView(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 4, DhikrlyTokens.gutter, 4),
                children: [
                  for (final s in sessions)
                    Padding(
                      padding: const EdgeInsets.only(right: 8),
                      child: OptionChip(label: s, selected: s == _session, onTap: () => setState(() => _session = s)),
                    ),
                ],
              ),
            ),
            Container(
              margin: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 12, DhikrlyTokens.gutter, 0),
              padding: const EdgeInsets.all(18),
              decoration: BoxDecoration(color: c.alt, borderRadius: BorderRadius.circular(DhikrlyTokens.radiusCard)),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.baseline,
                    textBaseline: TextBaseline.alphabetic,
                    children: [
                      Text(
                        '$done',
                        style: DhikrlyType.number.copyWith(
                          color: c.ink,
                          fontSize: 40,
                          fontFeatures: const [FontFeature.tabularFigures()],
                        ),
                      ),
                      Text(
                        ' of ${list.length}',
                        style: DhikrlyType.body.copyWith(color: c.ink2, fontSize: 22, fontWeight: FontWeight.w700),
                      ),
                      const Spacer(),
                      Text('read today', style: DhikrlyType.small.copyWith(color: c.ink2)),
                    ],
                  ),
                  const SizedBox(height: 12),
                  ClipRRect(
                    borderRadius: BorderRadius.circular(3),
                    child: LinearProgressIndicator(
                      value: list.isEmpty ? 0 : done / list.length,
                      minHeight: 6,
                      color: c.tint,
                      backgroundColor: c.fill,
                    ),
                  ),
                  const SizedBox(height: 16),
                  BlockButton(
                    label: firstOpen < 0
                        ? 'Read them again'
                        : done == 0
                        ? 'Start with ${list[firstOpen].title}'
                        : 'Continue from ${list[firstOpen].title}',
                    onPressed: () => _open(list, firstOpen < 0 ? 0 : firstOpen),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 8),
            for (final (i, d) in list.indexed)
              RowTile(
                title: d.title,
                sub: d.when,
                leading: StateTile(state: checked[d.id] == true ? TileState.done : TileState.later, size: 24),
                trailing: Text(
                  d.target == 1
                      ? '1×'
                      : checked[d.id] == true
                      ? '${d.target}/${d.target}'
                      : '${counts[d.id] ?? 0}/${d.target}',
                  style: TextStyle(
                    color: c.ink2,
                    fontWeight: FontWeight.w700,
                    fontSize: 14,
                    fontFeatures: const [FontFeature.tabularFigures()],
                  ),
                ),
                semanticLabel: '${d.title}, ${d.when}, ${checked[d.id] == true ? 'read today' : 'not yet'}',
                onTap: () => _open(list, i),
              ),
          ],
        );
      },
    );
  }
}

/// One duʿāʾ at a time: Complete for those read once; a count with +1 and
/// Complete all for the rest. Moves on by itself when one is done.
class MyDuaFlowPage extends StatefulWidget {
  const MyDuaFlowPage({
    super.key,
    required this.storage,
    required this.duas,
    required this.start,
    required this.session,
  });

  final AppStorage storage;
  final List<MyDua> duas;
  final int start;
  final String session;

  @override
  State<MyDuaFlowPage> createState() => _MyDuaFlowPageState();
}

class _MyDuaFlowPageState extends State<MyDuaFlowPage> {
  late int _i = widget.start;
  bool _finished = false;
  Timer? _advance;

  String get _day => dayKey(DateTime.now());
  Map<String, bool> get _checked => checkedOn(widget.storage.read(adhkarCheckedKey), _day);
  int _count(MyDua d) => countsOn(widget.storage.read(myDuaCountsKey), _day)[d.id] ?? 0;

  @override
  void dispose() {
    _advance?.cancel();
    super.dispose();
  }

  void _setCount(MyDua d, int n) {
    widget.storage.write(myDuaCountsKey, withCount(widget.storage.read(myDuaCountsKey), _day, d.id, n));
  }

  void _setDone(MyDua d, bool done) {
    if ((_checked[d.id] == true) != done) {
      widget.storage.write(adhkarCheckedKey, toggleChecked(widget.storage.read(adhkarCheckedKey), _day, d.id));
    }
  }

  void _next() {
    _advance?.cancel();
    setState(() {
      if (_i < widget.duas.length - 1) {
        _i++;
      } else {
        _finished = true;
      }
    });
  }

  void _previous() {
    _advance?.cancel();
    if (_i > 0) setState(() => _i--);
  }

  void _complete(MyDua d) {
    if (d.target > 1) _setCount(d, d.target);
    _setDone(d, true);
    AppFeedback.medium();
    setState(() {});
    _advance?.cancel();
    _advance = Timer(const Duration(milliseconds: 650), () {
      if (mounted) _next();
    });
  }

  void _countOne(MyDua d) {
    if (_checked[d.id] == true) return;
    final n = _count(d) + 1;
    _setCount(d, n);
    if (n >= d.target) {
      _complete(d);
    } else {
      setState(() {});
    }
  }

  void _undo(MyDua d) {
    _advance?.cancel();
    final n = _checked[d.id] == true ? d.target - 1 : _count(d) - 1;
    _setDone(d, false);
    _setCount(d, n < 0 ? 0 : n);
    setState(() {});
  }

  void _reset(MyDua d) {
    _advance?.cancel();
    _setDone(d, false);
    _setCount(d, 0);
    setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Scaffold(
      backgroundColor: c.bg,
      body: SafeArea(child: _finished ? _done(context) : _dua(context, widget.duas[_i])),
    );
  }

  Widget _top(BuildContext context) {
    final c = context.colors;
    final checked = _checked;
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(8, 4, DhikrlyTokens.gutter, 0),
          child: Row(
            children: [
              QuietButton(label: 'Close', onPressed: () => Navigator.of(context).maybePop()),
              const Spacer(),
              if (!_finished)
                Text(
                  '${_i + 1} of ${widget.duas.length}',
                  style: DhikrlyType.small.copyWith(color: c.ink2, fontWeight: FontWeight.w600),
                ),
            ],
          ),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 6, DhikrlyTokens.gutter, 0),
          child: Row(
            children: [
              for (final (k, d) in widget.duas.indexed) ...[
                if (k > 0) const SizedBox(width: 4),
                Expanded(
                  child: Container(
                    height: 4,
                    decoration: BoxDecoration(
                      color: checked[d.id] == true || k == _i ? c.tint : c.fill,
                      borderRadius: BorderRadius.circular(2),
                    ),
                  ),
                ),
              ],
            ],
          ),
        ),
      ],
    );
  }

  Widget _dua(BuildContext context, MyDua d) {
    final c = context.colors;
    final done = _checked[d.id] == true;
    final counted = d.target > 1;
    final n = done ? d.target : _count(d);
    return Column(
      children: [
        _top(context),
        Expanded(
          child: ListView(
            padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 18, DhikrlyTokens.gutter, 24),
            children: [
              Text(d.title, style: DhikrlyType.title.copyWith(color: c.ink, fontSize: 24)),
              const SizedBox(height: 10),
              Align(
                alignment: Alignment.centerLeft,
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                  decoration: BoxDecoration(color: c.tintSoft, borderRadius: BorderRadius.circular(8)),
                  child: Text(
                    done ? 'Read today' : d.when,
                    style: TextStyle(color: c.tint, fontWeight: FontWeight.w600, fontSize: 13),
                  ),
                ),
              ),
              const SizedBox(height: 14),
              Text(
                d.ar,
                textDirection: TextDirection.rtl,
                textAlign: TextAlign.right,
                locale: const Locale('ar'),
                style: DhikrlyType.quran.copyWith(color: c.ink, fontSize: counted ? 24 : 27, height: 2),
              ),
              const SizedBox(height: 10),
              Text(d.transliteration, style: DhikrlyType.small.copyWith(color: c.ink2, fontSize: 14, height: 1.5)),
              const SizedBox(height: 10),
              Text(d.en, style: DhikrlyType.body.copyWith(color: c.ink2, fontSize: 15, height: 1.6)),
              const SizedBox(height: 10),
              Text('Source: ${d.source}', style: DhikrlyType.small.copyWith(color: c.ink3, fontSize: 12.5)),
              if (counted) ...[
                const SizedBox(height: 18),
                Semantics(
                  button: true,
                  label: '$n of ${d.target}. Tap to count one.',
                  excludeSemantics: true,
                  child: Material(
                    color: c.alt,
                    borderRadius: BorderRadius.circular(24),
                    child: InkWell(
                      borderRadius: BorderRadius.circular(24),
                      enableFeedback: false,
                      onTap: done ? null : withTap(() => _countOne(d)),
                      child: Padding(
                        padding: const EdgeInsets.fromLTRB(18, 22, 18, 22),
                        child: Column(
                          children: [
                            Text(
                              '$n',
                              style: DhikrlyType.number.copyWith(
                                color: c.ink,
                                fontSize: 84,
                                height: 1,
                                fontFeatures: const [FontFeature.tabularFigures()],
                              ),
                            ),
                            const SizedBox(height: 6),
                            Text(
                              done ? 'of ${d.target}, done' : 'of ${d.target}, tap here or +1 to count',
                              style: DhikrlyType.small.copyWith(color: c.ink2),
                            ),
                            const SizedBox(height: 16),
                            ClipRRect(
                              borderRadius: BorderRadius.circular(3),
                              child: LinearProgressIndicator(
                                value: n / d.target,
                                minHeight: 6,
                                color: c.tint,
                                backgroundColor: c.fill,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.only(top: 6),
                  child: Row(
                    children: [
                      QuietButton(label: 'Undo', muted: true, onPressed: n == 0 ? null : () => _undo(d)),
                      const Spacer(),
                      QuietButton(label: 'Reset', muted: true, onPressed: n == 0 ? null : () => _reset(d)),
                    ],
                  ),
                ),
              ],
            ],
          ),
        ),
        Container(
          padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 12, DhikrlyTokens.gutter, 16),
          decoration: BoxDecoration(
            color: c.bg,
            border: Border(top: BorderSide(color: c.line)),
          ),
          child: done
              ? Row(
                  children: [
                    QuietButton(label: 'Previous', onPressed: _i == 0 ? null : _previous),
                    const SizedBox(width: 8),
                    Expanded(
                      child: BlockButton(label: 'Next', large: true, onPressed: _next),
                    ),
                  ],
                )
              : counted
              ? Row(
                  children: [
                    Expanded(
                      child: BlockButton(
                        label: 'Complete all (${d.target}×)',
                        kind: ButtonKind.secondary,
                        large: true,
                        onPressed: () => _complete(d),
                      ),
                    ),
                    const SizedBox(width: 10),
                    SizedBox(
                      width: 120,
                      child: BlockButton(label: '+1', large: true, onPressed: () => _countOne(d)),
                    ),
                  ],
                )
              : Row(
                  children: [
                    QuietButton(label: 'Previous', onPressed: _i == 0 ? null : _previous),
                    const SizedBox(width: 8),
                    Expanded(
                      child: BlockButton(label: 'Complete', large: true, onPressed: () => _complete(d)),
                    ),
                    const SizedBox(width: 8),
                    QuietButton(label: 'Skip', onPressed: _next),
                  ],
                ),
        ),
      ],
    );
  }

  Widget _done(BuildContext context) {
    final c = context.colors;
    final checked = _checked;
    final read = widget.duas.where((d) => checked[d.id] == true).length;
    return Column(
      children: [
        _top(context),
        Expanded(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 60, DhikrlyTokens.gutter, 0),
            child: Column(
              children: [
                const StateTile(state: TileState.done, size: 72),
                const SizedBox(height: 22),
                Semantics(
                  liveRegion: true,
                  child: Text(
                    read == widget.duas.length ? '${widget.session} duʿāʾ read' : 'End of ${widget.session}',
                    textAlign: TextAlign.center,
                    style: DhikrlyType.title.copyWith(color: c.ink, fontSize: 30),
                  ),
                ),
                const SizedBox(height: 8),
                Text('$read of ${widget.duas.length} read today', style: DhikrlyType.body.copyWith(color: c.ink2)),
              ],
            ),
          ),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 12, DhikrlyTokens.gutter, 16),
          child: SizedBox(
            width: double.infinity,
            child: BlockButton(
              label: 'Back to the list',
              large: true,
              onPressed: () => Navigator.of(context).maybePop(),
            ),
          ),
        ),
      ],
    );
  }
}
