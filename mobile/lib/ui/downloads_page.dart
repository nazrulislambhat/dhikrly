import 'dart:async';

import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/material.dart';

import '../services/quran_offline.dart';
import '../services/quran_text.dart';
import '../theme/app_theme.dart';
import '../theme/tokens.dart';
import 'widgets.dart';

String _size(int bytes) {
  if (bytes < 1024 * 1024) return '${(bytes / 1024).round()} KB';
  if (bytes < 1024 * 1024 * 1024)
    return '${(bytes / (1024 * 1024)).toStringAsFixed(bytes < 10 * 1024 * 1024 ? 1 : 0)} MB';
  return '${(bytes / (1024 * 1024 * 1024)).toStringAsFixed(2)} GB';
}

/// Offline: the Qur'an's text and recitation downloaded to this phone, by
/// surah, by juz' or whole, with the space it takes, pause, and a way to pick
/// up the rest in one go.
class DownloadsPage extends StatefulWidget {
  const DownloadsPage({super.key});

  @override
  State<DownloadsPage> createState() => _DownloadsPageState();
}

class _DownloadsPageState extends State<DownloadsPage> {
  final _off = QuranOffline.instance;
  int? _bytes;
  bool _wasBusy = false;

  @override
  void initState() {
    super.initState();
    _off.addListener(_changed);
    unawaited(_measure());
  }

  @override
  void dispose() {
    _off.removeListener(_changed);
    super.dispose();
  }

  DateTime _measured = DateTime(0);

  void _changed() {
    final busy = _off.job != null;
    // While it downloads, the size keeps up every few seconds.
    if ((_wasBusy && !busy) || (busy && DateTime.now().difference(_measured) > const Duration(seconds: 5))) {
      unawaited(_measure());
    }
    _wasBusy = busy;
    if (mounted) setState(() {});
  }

  Future<void> _measure() async {
    _measured = DateTime.now();
    final b = await _off.bytesUsed();
    if (mounted) setState(() => _bytes = b);
  }

  Future<bool> _confirm(String title, String body, String action, {bool danger = false}) async {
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
              Semantics(
                header: true,
                child: Text(title, style: DhikrlyType.title.copyWith(color: c.ink, fontSize: 22)),
              ),
              const SizedBox(height: 6),
              Text(body, style: DhikrlyType.small.copyWith(color: c.ink2)),
              const SizedBox(height: 20),
              BlockButton(
                label: action,
                kind: danger ? ButtonKind.danger : ButtonKind.primary,
                onPressed: () => Navigator.of(sheet).pop(true),
              ),
              const SizedBox(height: 10),
              BlockButton(
                label: 'Not now',
                kind: ButtonKind.secondary,
                onPressed: () => Navigator.of(sheet).pop(false),
              ),
            ],
          ),
        ),
      ),
    );
    return ok == true;
  }

  Future<void> _all() async {
    if (_off.savedVerses >= 6236) {
      if (await _confirm(
        'Remove the whole Qur’an?',
        'The text and recitation on this phone are deleted. You can download them again any time.',
        'Remove everything',
        danger: true,
      )) {
        await _off.deleteAll();
      }
      return;
    }
    if (await _confirm(
      'Download the whole Qur’an?',
      'All 6,236 verses with ${reciterName(_off.reciter)}’s recitation. That is over a gigabyte, so use Wi-Fi. '
          'It keeps going if you leave Dhikrly. You can pause it. Verses already on the phone are skipped.',
      'Download the whole Qur’an',
    )) {
      unawaited(_off.saveAll());
    }
  }

  Future<void> _juz(int j) async {
    final total = juzVerseCount(j);
    final have = _off.savedInJuz(j);
    if (have >= total) {
      if (await _confirm(
        'Remove Juzʾ $j?',
        'Its recitation is deleted from this phone.',
        'Remove Juzʾ $j',
        danger: true,
      )) {
        await _off.deleteJuz(j);
      }
    } else {
      unawaited(_off.saveJuz(j));
    }
  }

  Future<void> _surah(SurahMeta s) async {
    if (_off.surahSaved(s.number)) {
      if (await _confirm(
        'Remove ${s.englishName}?',
        'Its recitation is deleted from this phone.',
        'Remove ${s.englishName}',
        danger: true,
      )) {
        await _off.deleteSurah(s.number);
      }
    } else {
      unawaited(_off.saveSurah(s.number));
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final job = _off.job;
    final busy = job != null;
    final saved = _off.savedVerses;
    return SubPage(
      title: 'Offline downloads',
      subtitle: 'The Qur’an on this phone, to read and hear with no connection',
      children: [
        GreyCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'On this phone',
                style: DhikrlyType.small.copyWith(color: c.ink2, fontWeight: FontWeight.w500),
              ),
              BigNumber(_bytes == null ? '…' : _size(_bytes!), size: 40),
              const SizedBox(height: 4),
              Text(
                saved == 0
                    ? 'Nothing downloaded yet.'
                    : '$saved of 6,236 verses, with ${reciterName(_off.reciter)}’s recitation.',
                style: DhikrlyType.small.copyWith(color: c.ink2),
              ),
              if (busy) ...[
                const SizedBox(height: 16),
                Text(
                  '${job.paused ? 'Paused' : 'Downloading'} ${job.label}, ${job.done} of ${job.total} verses',
                  style: DhikrlyType.small.copyWith(color: c.ink, fontWeight: FontWeight.w600),
                ),
                const SizedBox(height: 8),
                Semantics(
                  label: '${job.paused ? 'Paused' : 'Downloading'} ${job.label}',
                  value: '${(job.progress * 100).round()}%',
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(3),
                    child: LinearProgressIndicator(
                      value: job.progress,
                      minHeight: 6,
                      color: c.tint,
                      backgroundColor: c.fill,
                    ),
                  ),
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(
                      child: BlockButton(
                        label: job.paused ? 'Resume' : 'Pause',
                        onPressed: job.paused ? _off.resume : _off.pause,
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: BlockButton(label: 'Stop', kind: ButtonKind.secondary, onPressed: _off.cancel),
                    ),
                  ],
                ),
                if (!job.paused) ...[
                  const SizedBox(height: 8),
                  Text(
                    'It keeps going if you leave Dhikrly or turn the screen off. If it stops, Download the rest picks up where it left off.',
                    style: DhikrlyType.small.copyWith(color: c.ink3, fontSize: 12.5),
                  ),
                ],
              ] else if (saved < 6236) ...[
                const SizedBox(height: 16),
                SizedBox(
                  width: double.infinity,
                  child: BlockButton(
                    label: saved == 0 ? 'Download the whole Qur’an' : 'Download the rest',
                    onPressed: saved == 0 ? _all : () => unawaited(_off.downloadRest()),
                  ),
                ),
                if (saved > 0) ...[
                  const SizedBox(height: 8),
                  Text(
                    '${_off.missingSurahs.length} ${_off.missingSurahs.length == 1 ? 'surah' : 'surahs'} '
                    'and ${_off.missingVerses} verses are not on the phone yet. Verses already here are skipped.',
                    style: DhikrlyType.small.copyWith(color: c.ink3, fontSize: 12.5),
                  ),
                ],
              ],
              if (_off.error != null) ...[
                const SizedBox(height: 12),
                Semantics(
                  liveRegion: true,
                  child: Text(_off.error!, style: DhikrlyType.small.copyWith(color: c.danger)),
                ),
              ],
            ],
          ),
        ),
        const SectionHead('Whole Qur’an'),
        RowTile(
          title: saved >= 6236 ? 'The whole Qur’an is downloaded' : 'Download the whole Qur’an',
          sub: saved >= 6236 ? 'Tap to remove it from this phone' : 'Over a gigabyte; use Wi-Fi',
          onTap: busy ? null : _all,
        ),
        const SectionHead('By juzʾ'),
        for (var j = 1; j <= 30; j++)
          Builder(
            builder: (context) {
              final total = juzVerseCount(j);
              final have = _off.savedInJuz(j);
              final start = juzStarts[j - 1];
              return RowTile(
                title: 'Juzʾ $j, ${start.name}',
                sub: '$total verses, from ${surahByNumber(start.surah)!.englishName} ${start.surah}:${start.ayah}',
                detail: have >= total ? 'Downloaded' : (have > 0 ? '$have of $total, download' : 'Download'),
                emphasis: have >= total,
                onTap: busy ? null : () => _juz(j),
              );
            },
          ),
        const SectionHead('By surah'),
        for (final s in allSurahs)
          RowTile(
            title: '${s.number}. ${s.englishName}',
            sub: '${s.numberOfAyahs} verses',
            detail: _off.surahSaved(s.number)
                ? 'Downloaded'
                : (_off.savedIn(s.number) > 0
                      ? '${_off.savedIn(s.number)} of ${s.numberOfAyahs}, download'
                      : 'Download'),
            emphasis: _off.surahSaved(s.number),
            onTap: busy ? null : () => _surah(s),
          ),
        Padding(
          padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 20, DhikrlyTokens.gutter, 0),
          child: Text(
            'The adhkār, duʿāʾ, the 99 Names and the Sunnah are always on the phone and need no download.',
            style: DhikrlyType.small.copyWith(color: c.ink3, fontSize: 12.5),
          ),
        ),
      ],
    );
  }
}
