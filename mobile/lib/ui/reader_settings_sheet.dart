import 'dart:async';

import 'package:flutter/material.dart';

import '../data/app_storage.dart';
import '../services/quran_offline.dart';
import '../services/quran_player.dart';
import '../services/quran_text.dart';
import '../theme/app_theme.dart';
import '../theme/tokens.dart';
import 'downloads_page.dart';
import 'reader_toolbar.dart';
import 'widgets.dart';

/// The reader's settings from design C: Display and Recitation in one sheet.
/// [onReciter] runs after a new reciter is chosen.
Future<void> showReaderSettings(BuildContext context, AppStorage storage, {VoidCallback? onReciter}) {
  final c = context.colors;
  return showModalBottomSheet<void>(
    context: context,
    showDragHandle: true,
    isScrollControlled: true,
    backgroundColor: c.bg,
    builder: (sheet) => _ReaderSettings(storage: storage, onReciter: onReciter),
  );
}

class _ReaderSettings extends StatefulWidget {
  const _ReaderSettings({required this.storage, this.onReciter});

  final AppStorage storage;
  final VoidCallback? onReciter;

  @override
  State<_ReaderSettings> createState() => _ReaderSettingsState();
}

class _ReaderSettingsState extends State<_ReaderSettings> {
  bool _display = true;
  late QuranPrefs _p = QuranPrefs.load(widget.storage);
  late String _reciter = chosenReciter(widget.storage);

  void _save(Map<String, Object?> fields) {
    QuranPrefs.save(widget.storage, fields);
    setState(() => _p = QuranPrefs.current.value);
  }

  Widget _switch(String label, bool value, ValueChanged<bool> onChanged, {String? sub}) {
    final c = context.colors;
    return MergeSemantics(
      child: InkWell(
        onTap: withTap(() => onChanged(!value)),
        enableFeedback: false,
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 6),
          decoration: BoxDecoration(
            border: Border(bottom: BorderSide(color: c.line)),
          ),
          child: Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(label, style: DhikrlyType.body.copyWith(color: c.ink)),
                    if (sub != null) Text(sub, style: DhikrlyType.small.copyWith(color: c.ink2, fontSize: 13)),
                  ],
                ),
              ),
              Toggle(value: value, onChanged: onChanged),
            ],
          ),
        ),
      ),
    );
  }

  Widget _section(String label) => Padding(
    padding: const EdgeInsets.only(top: 16, bottom: 2),
    child: Text(
      label,
      style: DhikrlyType.small.copyWith(color: context.colors.ink2, fontWeight: FontWeight.w600),
    ),
  );

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final sizes = QuranPrefs.arabicSizes;
    final sizeIndex = sizes.indexWhere((s) => (s - _p.arabicSize).abs() < 0.5).clamp(0, sizes.length - 1);
    final player = QuranPlayer.instance;
    return SafeArea(
      child: ConstrainedBox(
        constraints: BoxConstraints(maxHeight: MediaQuery.sizeOf(context).height * 0.85),
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 0, DhikrlyTokens.gutter, 16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text('Reading settings', style: DhikrlyType.title.copyWith(color: c.ink, fontSize: 22)),
                  ),
                  QuietButton(label: 'Done', onPressed: () => Navigator.of(context).maybePop()),
                ],
              ),
              const SizedBox(height: 10),
              Container(
                padding: const EdgeInsets.all(3),
                decoration: BoxDecoration(color: c.fill, borderRadius: BorderRadius.circular(12)),
                child: Row(
                  children: [
                    for (final (i, t) in ['Display', 'Recitation'].indexed)
                      Expanded(
                        child: Semantics(
                          selected: (i == 0) == _display,
                          button: true,
                          child: GestureDetector(
                            onTap: withTap(() => setState(() => _display = i == 0)),
                            child: Container(
                              height: 40,
                              alignment: Alignment.center,
                              decoration: BoxDecoration(
                                color: (i == 0) == _display ? c.bg : null,
                                borderRadius: BorderRadius.circular(9),
                              ),
                              child: Text(
                                t,
                                style: TextStyle(
                                  fontSize: 14,
                                  fontWeight: FontWeight.w600,
                                  color: (i == 0) == _display ? c.ink : c.ink2,
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                  ],
                ),
              ),
              const SizedBox(height: 8),
              if (_display) ...[
                Row(
                  children: [
                    Text('ع', style: DhikrlyType.quran.copyWith(color: c.ink, fontSize: 18, height: 1.4)),
                    Expanded(
                      child: Semantics(
                        label: 'Arabic size',
                        child: Slider(
                          value: sizeIndex.toDouble(),
                          min: 0,
                          max: (sizes.length - 1).toDouble(),
                          divisions: sizes.length - 1,
                          activeColor: c.tint,
                          inactiveColor: c.fill,
                          onChanged: (v) => _save({'arabicFontSize': sizes[v.round()]}),
                        ),
                      ),
                    ),
                    Text('ع', style: DhikrlyType.quran.copyWith(color: c.ink, fontSize: 30, height: 1.4)),
                  ],
                ),
                _section('Verses'),
                _switch('Word-by-word meanings', _p.wordByWord, (v) => _save({'showWordByWord': v})),
                _switch(
                  'Translation',
                  _p.showTranslation,
                  (v) => _save({'showTranslation': v}),
                  sub: 'Saheeh International',
                ),
                _switch('Transliteration', _p.showTransliteration, (v) => _save({'showTransliteration': v})),
                _switch(
                  'Highlight each word',
                  _p.highlightWords,
                  (v) => _save({'highlightWords': v}),
                  sub: 'Marks the word the reciter is saying',
                ),
                _switch(
                  'Follow the recitation',
                  _p.followRecitation,
                  (v) => _save({'followRecitation': v}),
                  sub: 'Keeps the verse being recited on screen',
                ),
                _section('Pages'),
                _switch(
                  'Translation on the page',
                  _p.mushafTranslation,
                  (v) => _save({'mushafTranslation': v}),
                  sub: 'Under each verse. Off keeps the page Arabic only',
                ),
                _switch(
                  'Transliteration on the page',
                  _p.mushafTransliteration,
                  (v) => _save({'mushafTransliteration': v}),
                ),
                if (_p.mushafTranslation || _p.mushafTransliteration)
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          'Size of that text, ${_p.mushafNoteSize.round()}',
                          style: DhikrlyType.body.copyWith(color: c.ink),
                        ),
                      ),
                      SizedBox(
                        width: 180,
                        child: Slider(
                          value: _p.mushafNoteSize,
                          min: 12,
                          max: 18,
                          divisions: 6,
                          activeColor: c.tint,
                          inactiveColor: c.fill,
                          label: '${_p.mushafNoteSize.round()}',
                          onChanged: (v) => _save({'mushafNoteSize': v.round()}),
                        ),
                      ),
                    ],
                  ),
              ] else ...[
                StreamBuilder<QuranPlayback>(
                  stream: player.changes,
                  initialData: player.now,
                  builder: (context, snap) {
                    final pb = snap.data ?? player.now;
                    return Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        const SizedBox(height: 8),
                        Text(
                          'Speed',
                          style: DhikrlyType.small.copyWith(color: c.ink2, fontWeight: FontWeight.w600),
                        ),
                        const SizedBox(height: 8),
                        Wrap(
                          spacing: 6,
                          children: [
                            for (final s in const [0.75, 1.0, 1.25, 1.5])
                              OptionChip(
                                label: speedLabel(s),
                                selected: (pb.speed - s).abs() < 0.01,
                                onTap: () => unawaited(player.setSpeed(s)),
                              ),
                          ],
                        ),
                        const SizedBox(height: 8),
                        _switch('Repeat each verse', pb.repeatVerse, (_) => unawaited(player.toggleRepeatVerse())),
                      ],
                    );
                  },
                ),
                const SizedBox(height: 14),
                Text(
                  'Reciter',
                  style: DhikrlyType.small.copyWith(color: c.ink2, fontWeight: FontWeight.w600),
                ),
                for (final r in quranReciters)
                  RowTile(
                    title: r.name,
                    sub: r.id == QuranOffline.instance.reciter ? 'Downloads follow this reciter' : null,
                    leading: StateTile(state: r.id == _reciter ? TileState.done : TileState.later, size: 22),
                    semanticLabel: '${r.name}${r.id == _reciter ? ', chosen' : ''}',
                    onTap: () {
                      if (r.id == _reciter) return;
                      chooseReciter(widget.storage, r.id);
                      setState(() => _reciter = r.id);
                      widget.onReciter?.call();
                    },
                  ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(
                      child: Text('Listen with no connection', style: DhikrlyType.body.copyWith(color: c.ink)),
                    ),
                    QuietButton(
                      label: 'Downloads',
                      onPressed: () =>
                          Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => const DownloadsPage())),
                    ),
                  ],
                ),
              ],
              const SizedBox(height: 12),
              Text(
                'Word-by-word meanings and word timings from Quran.com.',
                style: DhikrlyType.small.copyWith(color: c.ink3, fontSize: 12.5),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
