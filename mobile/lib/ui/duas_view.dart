import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../data/app_storage.dart';
import '../data/watch_keys.dart';
import '../theme/app_theme.dart';
import '../theme/tokens.dart';
import 'widgets.dart';

/// Duʿāʾ: the website's supplications for life's situations, each with its
/// meaning and source, and the duʿāʾ you add yourself (duas_custom_v1, synced).
class DuasView extends StatefulWidget {
  const DuasView({super.key, required this.storage, this.applied});

  final AppStorage storage;
  final Stream<Set<String>>? applied;

  @override
  State<DuasView> createState() => _DuasViewState();
}

class _DuasViewState extends State<DuasView> {
  /// A situation key, 'mine' for your own, or null for all situations.
  String? _filter;

  Future<void> _add() async {
    final dua = await showModalBottomSheet<CustomDua>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      backgroundColor: context.colors.bg,
      builder: (_) => const _AddDuaSheet(),
    );
    if (dua == null || !mounted) return;
    widget.storage.write(customDuasKey, withCustomDua(widget.storage.read(customDuasKey), dua));
    setState(() => _filter = 'mine');
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('“${dua.title}” is added to your duʿāʾ.')));
  }

  Future<void> _remove(CustomDua d) async {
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
              Text('Remove “${d.title}”?', style: DhikrlyType.title.copyWith(color: c.ink, fontSize: 22)),
              const SizedBox(height: 6),
              Text(
                'It is removed on every device signed in to your account.',
                style: DhikrlyType.small.copyWith(color: c.ink2),
              ),
              const SizedBox(height: 20),
              BlockButton(
                label: 'Remove duʿāʾ',
                kind: ButtonKind.danger,
                onPressed: () => Navigator.of(sheet).pop(true),
              ),
              const SizedBox(height: 10),
              BlockButton(
                label: 'Keep it',
                kind: ButtonKind.secondary,
                onPressed: () => Navigator.of(sheet).pop(false),
              ),
            ],
          ),
        ),
      ),
    );
    if (ok != true) return;
    widget.storage.write(customDuasKey, withoutCustomDua(widget.storage.read(customDuasKey), d.id));
    setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    return WatchKeys(
      keys: const {customDuasKey},
      applied: widget.applied,
      builder: (context) {
        final c = context.colors;
        final mine = CustomDua.listFrom(widget.storage.read(customDuasKey));
        final shown = _filter == null ? situationalDuas : situationalDuas.where((d) => d.category == _filter).toList();
        return ListView(
          padding: const EdgeInsets.only(bottom: 120),
          children: [
            SizedBox(
              height: 52,
              child: ListView(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 4, DhikrlyTokens.gutter, 4),
                children: [
                  for (final (key, label) in [
                    (null, 'All'),
                    ('mine', 'Yours${mine.isEmpty ? '' : ' (${mine.length})'}'),
                    for (final s in situations) (s.key, s.label),
                  ])
                    Padding(
                      padding: const EdgeInsets.only(right: 8),
                      child: OptionChip(
                        label: label,
                        selected: _filter == key,
                        onTap: () => setState(() => _filter = key),
                      ),
                    ),
                ],
              ),
            ),
            if (_filter == 'mine') ...[
              Padding(
                padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 12, DhikrlyTokens.gutter, 4),
                child: Text(
                  'Duʿāʾ you keep yourself. They sync with the website when you’re signed in.',
                  style: DhikrlyType.small.copyWith(color: c.ink2),
                ),
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 8, DhikrlyTokens.gutter, 8),
                child: BlockButton(label: 'Add a duʿāʾ', onPressed: _add),
              ),
              if (mine.isEmpty)
                Padding(
                  padding: const EdgeInsets.all(DhikrlyTokens.gutter),
                  child: Text('None yet.', style: DhikrlyType.body.copyWith(color: c.ink2)),
                ),
              for (final d in mine)
                _DuaBlock(
                  title: d.title,
                  arabic: d.arabic,
                  transliteration: d.transliteration,
                  meaning: d.meaning,
                  source: d.count.isEmpty ? 'Added by you' : 'Added by you, ${d.count}',
                  action: QuietButton(label: 'Remove', muted: true, onPressed: () => _remove(d)),
                ),
            ] else ...[
              Padding(
                padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 12, DhikrlyTokens.gutter, 0),
                child: Text(
                  'Supplications of the Prophet ﷺ for what you’re going through, each with its source.',
                  style: DhikrlyType.small.copyWith(color: c.ink2),
                ),
              ),
              for (final d in shown)
                _DuaBlock(
                  feeling: d.feeling,
                  title: d.title,
                  arabic: d.arabic,
                  transliteration: d.transliteration,
                  meaning: d.translation,
                  context: d.context,
                  tip: d.tip,
                  source: d.reference,
                ),
            ],
          ],
        );
      },
    );
  }
}

class _DuaBlock extends StatefulWidget {
  const _DuaBlock({
    required this.title,
    required this.arabic,
    required this.transliteration,
    required this.meaning,
    required this.source,
    this.feeling,
    this.context,
    this.tip,
    this.action,
  });

  final String? feeling;
  final String title;
  final String arabic;
  final String transliteration;
  final String meaning;
  final String source;
  final String? context;
  final String? tip;
  final Widget? action;

  @override
  State<_DuaBlock> createState() => _DuaBlockState();
}

class _DuaBlockState extends State<_DuaBlock> {
  bool _more = false;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final hasMore = (widget.context ?? '').isNotEmpty || (widget.tip ?? '').isNotEmpty;
    return Container(
      padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 18, DhikrlyTokens.gutter, 12),
      decoration: BoxDecoration(
        border: Border(bottom: BorderSide(color: c.line)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (widget.feeling != null)
            Text(
              widget.feeling!,
              style: DhikrlyType.small.copyWith(color: c.tint, fontWeight: FontWeight.w600),
            ),
          Text(
            widget.title,
            style: DhikrlyType.body.copyWith(color: c.ink, fontWeight: FontWeight.w600, fontSize: 15.5),
          ),
          const SizedBox(height: 12),
          Text(
            widget.arabic,
            textDirection: TextDirection.rtl,
            textAlign: TextAlign.right,
            locale: const Locale('ar'),
            style: DhikrlyType.quran.copyWith(color: c.ink, fontSize: 23, height: 1.9),
          ),
          if (widget.transliteration.isNotEmpty) ...[
            const SizedBox(height: 8),
            Text(widget.transliteration, style: DhikrlyType.small.copyWith(color: c.ink2, fontSize: 14)),
          ],
          const SizedBox(height: 6),
          Text(widget.meaning, style: DhikrlyType.body.copyWith(color: c.ink2, fontSize: 14.5, height: 1.55)),
          const SizedBox(height: 6),
          Text(widget.source.replaceAll(' · ', ', '), style: DhikrlyType.small.copyWith(color: c.ink3, fontSize: 12.5)),
          if (_more) ...[
            if ((widget.context ?? '').isNotEmpty) ...[
              const SizedBox(height: 10),
              Text(widget.context!, style: DhikrlyType.small.copyWith(color: c.ink2, fontSize: 14)),
            ],
            if ((widget.tip ?? '').isNotEmpty) ...[
              const SizedBox(height: 8),
              Text(widget.tip!, style: DhikrlyType.small.copyWith(color: c.ink, fontSize: 14)),
            ],
          ],
          Row(
            children: [
              if (hasMore)
                QuietButton(
                  label: _more ? 'Show less' : 'When to say it',
                  onPressed: () => setState(() => _more = !_more),
                ),
              const Spacer(),
              QuietButton(
                label: 'Copy',
                muted: true,
                onPressed: () {
                  Clipboard.setData(ClipboardData(text: '${widget.arabic}\n\n${widget.meaning}\n\n${widget.source}'));
                  ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Copied.')));
                },
              ),
              ?widget.action,
            ],
          ),
        ],
      ),
    );
  }
}

class _AddDuaSheet extends StatefulWidget {
  const _AddDuaSheet();

  @override
  State<_AddDuaSheet> createState() => _AddDuaSheetState();
}

class _AddDuaSheetState extends State<_AddDuaSheet> {
  final _title = TextEditingController();
  final _arabic = TextEditingController();
  final _translit = TextEditingController();
  final _meaning = TextEditingController();
  final _count = TextEditingController();
  final _sessions = <String>{'Anytime'};
  bool _tried = false;

  static const _allSessions = ['Morning', 'Evening', 'After Ṣalāh', 'Anytime'];

  @override
  void dispose() {
    for (final t in [_title, _arabic, _translit, _meaning, _count]) {
      t.dispose();
    }
    super.dispose();
  }

  bool get _ok =>
      _title.text.trim().isNotEmpty &&
      _arabic.text.trim().isNotEmpty &&
      _meaning.text.trim().isNotEmpty &&
      _sessions.isNotEmpty;

  void _save() {
    setState(() => _tried = true);
    if (!_ok) return;
    Navigator.of(context).pop(
      CustomDua(
        id: 'custom-${DateTime.now().millisecondsSinceEpoch}',
        title: _title.text.trim(),
        arabic: _arabic.text.trim(),
        transliteration: _translit.text.trim(),
        meaning: _meaning.text.trim(),
        count: _count.text.trim().isEmpty ? '1×' : _count.text.trim(),
        sessions: _allSessions.where(_sessions.contains).toList(),
      ),
    );
  }

  Widget _field(String label, TextEditingController t, {bool arabic = false, bool required = false, int lines = 1}) {
    final c = context.colors;
    final missing = _tried && required && t.text.trim().isEmpty;
    return Padding(
      padding: const EdgeInsets.only(top: 12),
      child: TextField(
        controller: t,
        minLines: lines,
        maxLines: lines + 3,
        textDirection: arabic ? TextDirection.rtl : null,
        style: arabic ? DhikrlyType.quran.copyWith(color: c.ink, fontSize: 20) : null,
        onChanged: (_) => setState(() {}),
        decoration: InputDecoration(
          labelText: required ? label : '$label (optional)',
          errorText: missing ? 'Needed' : null,
          filled: true,
          fillColor: c.alt,
          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(DhikrlyTokens.radiusButton),
            borderSide: BorderSide.none,
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return SafeArea(
      child: Padding(
        padding: EdgeInsets.fromLTRB(
          DhikrlyTokens.gutter,
          0,
          DhikrlyTokens.gutter,
          20 + MediaQuery.viewInsetsOf(context).bottom,
        ),
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text('Add a duʿāʾ', style: DhikrlyType.title.copyWith(color: c.ink, fontSize: 22)),
              _field('Title', _title, required: true),
              _field('Arabic', _arabic, arabic: true, required: true, lines: 2),
              _field('Transliteration', _translit),
              _field('Meaning', _meaning, required: true, lines: 2),
              _field('How many times, such as 3×', _count),
              const SizedBox(height: 14),
              Text(
                'When',
                style: DhikrlyType.small.copyWith(color: c.ink2, fontWeight: FontWeight.w600),
              ),
              const SizedBox(height: 8),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  for (final s in _allSessions)
                    OptionChip(
                      label: s,
                      selected: _sessions.contains(s),
                      onTap: () => setState(() => _sessions.contains(s) ? _sessions.remove(s) : _sessions.add(s)),
                    ),
                ],
              ),
              const SizedBox(height: 20),
              BlockButton(label: 'Add duʿāʾ', onPressed: _save),
            ],
          ),
        ),
      ),
    );
  }
}
