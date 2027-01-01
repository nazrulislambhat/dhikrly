import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/material.dart';

import '../data/app_storage.dart';
import '../data/watch_keys.dart';
import '../theme/app_theme.dart';
import '../theme/tokens.dart';
import '../services/quran_offline.dart';
import '../services/quran_text.dart';
import 'downloads_page.dart';
import 'mushaf_page.dart';
import 'quran_reader_page.dart';
import 'quran_settings_page.dart';
import 'widgets.dart';

/// Qur'an: carry on where you were, today's verses, and the 114 surahs.
class QuranPage extends StatefulWidget {
  const QuranPage({super.key, required this.storage, this.applied});

  final AppStorage storage;
  final Stream<Set<String>>? applied;

  @override
  State<QuranPage> createState() => _QuranPageState();
}

class _QuranPageState extends State<QuranPage> {
  bool _allMarks = false;

  Future<void> _editGoal() async {
    final c = context.colors;
    final current = dailyGoalOf(widget.storage.read(quranDailyGoalKey));
    final picked = await showModalBottomSheet<int>(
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
              Text('Daily goal', style: DhikrlyType.title.copyWith(color: c.ink, fontSize: 22)),
              const SizedBox(height: 4),
              Text('Verses to read each day', style: DhikrlyType.small.copyWith(color: c.ink2)),
              const SizedBox(height: 14),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  for (final n in const [5, 10, 20, 30, 50, 100, 200])
                    IntrinsicWidth(
                      child: OptionChip(label: '$n', selected: n == current, onTap: () => Navigator.of(sheet).pop(n)),
                    ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
    if (picked != null) setState(() => widget.storage.write(quranDailyGoalKey, picked));
  }

  Future<void> _open(int surah, {int startAyah = 1}) async {
    await Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => QuranPrefs.load(widget.storage).pages
            ? MushafPage(storage: widget.storage, surah: surah, ayah: startAyah)
            : QuranReaderPage(storage: widget.storage, surah: surah, startAyah: startAyah),
      ),
    );
    if (mounted) setState(() {}); // Where you were has moved on.
  }

  @override
  Widget build(BuildContext context) {
    return WatchKeys(
      keys: const {quranTrackerKey, quranProgressKey, quranBookmarksKey, quranDailyGoalKey},
      applied: widget.applied,
      builder: (context) {
        final c = context.colors;
        final progress = QuranProgress.fromStored(widget.storage.read(quranProgressKey));
        final done = completedSurahs(widget.storage.read(quranTrackerKey));
        final today = progress.versesOn(localDateKey(DateTime.now()));
        final last = progress.lastSurah == null ? null : surahByNumber(progress.lastSurah!);
        final goal = dailyGoalOf(widget.storage.read(quranDailyGoalKey));
        final marks = bookmarksOf(widget.storage.read(quranBookmarksKey));
        final sub = [
          if (today > 0) '$today ${today == 1 ? 'verse' : 'verses'} read today',
          if (done.isNotEmpty) '${done.length} of 114 surahs read',
        ].join('. ');
        return SafeArea(
          bottom: false,
          child: ListView(
            padding: const EdgeInsets.only(bottom: 120),
            children: [
              TopBar(title: 'Qur’an', subtitle: sub.isEmpty ? null : sub),
              Container(
                margin: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 8, DhikrlyTokens.gutter, 0),
                padding: const EdgeInsets.all(18),
                decoration: BoxDecoration(color: c.tint, borderRadius: BorderRadius.circular(DhikrlyTokens.radiusCard)),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Text(
                      last == null ? 'Start reading' : 'Continue',
                      style: DhikrlyType.small.copyWith(color: c.onTint, fontWeight: FontWeight.w500),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      last == null ? 'Al-Fātiḥah' : '${last.englishName} ${last.number}:${progress.lastAyah}',
                      style: DhikrlyType.title.copyWith(color: c.onTint, fontSize: 24),
                    ),
                    const SizedBox(height: 14),
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.baseline,
                      textBaseline: TextBaseline.alphabetic,
                      children: [
                        Text(
                          '$today',
                          style: DhikrlyType.number.copyWith(
                            color: c.onTint,
                            fontSize: 30,
                            fontFeatures: const [FontFeature.tabularFigures()],
                          ),
                        ),
                        Text(
                          ' of $goal verses today',
                          style: DhikrlyType.body.copyWith(color: c.onTint.withValues(alpha: 0.85)),
                        ),
                        const Spacer(),
                        Semantics(
                          button: true,
                          label: 'Change the daily goal, now $goal verses',
                          child: GestureDetector(
                            onTap: withTap(_editGoal),
                            child: Text(
                              'Goal',
                              style: TextStyle(color: c.onTint, fontWeight: FontWeight.w600, fontSize: 15),
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    ClipRRect(
                      borderRadius: BorderRadius.circular(3),
                      child: LinearProgressIndicator(
                        value: (today / goal).clamp(0, 1).toDouble(),
                        minHeight: 6,
                        color: c.onTint,
                        backgroundColor: c.onTint.withValues(alpha: 0.25),
                      ),
                    ),
                    const SizedBox(height: 16),
                    SizedBox(
                      height: 48,
                      child: FilledButton(
                        onPressed: withTap(() => _open(last?.number ?? 1, startAyah: progress.lastAyah ?? 1)),
                        style: FilledButton.styleFrom(
                          enableFeedback: false,
                          backgroundColor: c.onTint,
                          foregroundColor: c.tint,
                          elevation: 0,
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(DhikrlyTokens.radiusButton),
                          ),
                        ),
                        child: Text(
                          last == null ? 'Start with al-Fātiḥah' : 'Continue reading',
                          style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 16),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 10, DhikrlyTokens.gutter, 0),
                child: Row(
                  children: [
                    Expanded(
                      child: _MiniTile(
                        title: 'Settings',
                        line: 'Reciter and text size',
                        onTap: () async {
                          await Navigator.of(
                            context,
                          ).push(MaterialPageRoute<void>(builder: (_) => QuranSettingsPage(storage: widget.storage)));
                          if (mounted) setState(() {});
                        },
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: _MiniTile(
                        title: 'Offline',
                        line: QuranOffline.instance.savedVerses == 0
                            ? 'Download to listen with no connection'
                            : '${QuranOffline.instance.savedVerses} of 6,236 verses',
                        onTap: () async {
                          await Navigator.of(context)
                              .push(MaterialPageRoute<void>(builder: (_) => const DownloadsPage()));
                          if (mounted) setState(() {});
                        },
                      ),
                    ),
                  ],
                ),
              ),
              if (marks.isNotEmpty) ...[
                SectionHead('Bookmarks', trailing: Text('${marks.length}')),
                for (final b in marks.take(_allMarks ? marks.length : 5))
                  RowTile(
                    title: '${surahByNumber(b.surah)?.englishName ?? 'Surah ${b.surah}'} ${b.surah}:${b.ayah}',
                    onTap: () => _open(b.surah, startAyah: b.ayah),
                    trailing: QuietButton(
                      label: 'Remove',
                      muted: true,
                      onPressed: () => setState(
                        () => widget.storage.write(
                          quranBookmarksKey,
                          toggleBookmark(widget.storage.read(quranBookmarksKey), b.surah, b.ayah, DateTime.now()),
                        ),
                      ),
                    ),
                  ),
                if (marks.length > 5 && !_allMarks)
                  Padding(
                    padding: const EdgeInsets.only(left: 12),
                    child: Align(
                      alignment: Alignment.centerLeft,
                      child: QuietButton(
                        label: 'Show all ${marks.length}',
                        onPressed: () => setState(() => _allMarks = true),
                      ),
                    ),
                  ),
              ],
              const SectionHead('Surahs'),
              for (final s in allSurahs)
                RowTile(
                  title: s.englishName,
                  sub: '${s.englishNameTranslation}, ${s.numberOfAyahs} verses',
                  leading: SizedBox(
                    width: 32,
                    child: Text(
                      '${s.number}',
                      style: DhikrlyType.small.copyWith(
                        color: done.contains(s.number) ? c.tint : c.ink3,
                        fontWeight: FontWeight.w600,
                        fontFeatures: const [FontFeature.tabularFigures()],
                      ),
                    ),
                  ),
                  trailing: Text(
                    s.name,
                    textDirection: TextDirection.rtl,
                    style: DhikrlyType.quran.copyWith(color: c.ink, fontSize: 20, height: 1.4),
                  ),
                  semanticLabel:
                      'Surah ${s.number}, ${s.englishName}, ${s.englishNameTranslation}, ${s.numberOfAyahs} verses'
                      '${done.contains(s.number) ? ', read' : ''}',
                  onTap: () => _open(s.number),
                ),
            ],
          ),
        );
      },
    );
  }
}

/// A small grey tile with a title and one line, for the Qur'an tab's tools.
class _MiniTile extends StatelessWidget {
  const _MiniTile({required this.title, required this.line, required this.onTap});

  final String title;
  final String line;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Semantics(
      button: true,
      label: '$title, $line',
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
                  title,
                  style: DhikrlyType.body.copyWith(color: c.ink, fontWeight: FontWeight.w600),
                ),
                const SizedBox(height: 2),
                Text(line, maxLines: 2, style: DhikrlyType.small.copyWith(color: c.ink2, fontSize: 13)),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
