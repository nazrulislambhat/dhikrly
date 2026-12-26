import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/material.dart';

import '../data/app_storage.dart';
import '../data/watch_keys.dart';
import '../theme/app_theme.dart';
import '../services/quran_offline.dart';
import 'downloads_page.dart';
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
  Future<void> _open(int surah, {int startAyah = 1}) async {
    await Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => QuranReaderPage(storage: widget.storage, surah: surah, startAyah: startAyah),
      ),
    );
    if (mounted) setState(() {}); // Where you were has moved on.
  }

  @override
  Widget build(BuildContext context) {
    return WatchKeys(
      keys: const {quranTrackerKey},
      applied: widget.applied,
      builder: (context) {
        final c = context.colors;
        final progress = QuranProgress.fromStored(widget.storage.read(quranProgressKey));
        final done = completedSurahs(widget.storage.read(quranTrackerKey));
        final today = progress.versesOn(localDateKey(DateTime.now()));
        final last = progress.lastSurah == null ? null : surahByNumber(progress.lastSurah!);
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
              if (last != null) ...[
                const SizedBox(height: 8),
                GreyCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Continue',
                        style: DhikrlyType.small.copyWith(color: c.ink2, fontWeight: FontWeight.w500),
                      ),
                      const SizedBox(height: 2),
                      Text(last.englishName, style: DhikrlyType.title.copyWith(color: c.ink, fontSize: 22)),
                      Text(
                        '${last.number}:${progress.lastAyah}',
                        style: DhikrlyType.small.copyWith(
                          color: c.ink2,
                          fontFeatures: const [FontFeature.tabularFigures()],
                        ),
                      ),
                      const SizedBox(height: 14),
                      BlockButton(
                        label: 'Continue reading',
                        onPressed: () => _open(last.number, startAyah: progress.lastAyah ?? 1),
                      ),
                    ],
                  ),
                ),
              ],
              const SizedBox(height: 4),
              RowTile(
                title: 'Qur’an settings',
                sub: 'Reciter, Arabic and translation size',
                onTap: () async {
                  await Navigator.of(context)
                      .push(MaterialPageRoute<void>(builder: (_) => QuranSettingsPage(storage: widget.storage)));
                  if (mounted) setState(() {});
                },
              ),
              RowTile(
                title: 'Offline downloads',
                sub: QuranOffline.instance.savedVerses == 0
                    ? 'Download surahs, a juzʾ or the whole Qur’an to this phone'
                    : '${QuranOffline.instance.savedVerses} of 6,236 verses downloaded to this phone',
                onTap: () async {
                  await Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => const DownloadsPage()));
                  if (mounted) setState(() {});
                },
              ),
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
