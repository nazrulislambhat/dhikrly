import 'dart:async';
import 'dart:math' as math;

import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/material.dart';

import '../data/app_storage.dart';
import '../services/quran_offline.dart';
import '../services/quran_player.dart';
import '../services/quran_text.dart';
import '../services/safe_start.dart';
import '../theme/app_theme.dart';
import '../theme/tokens.dart';
import 'mushaf_page.dart';
import 'quran_settings_page.dart';
import 'widgets.dart';

/// One surah: Arabic in Amiri, the transliteration and Saheeh International's
/// translation, from the website's own Qur'an API, so the script and wording
/// are the website's. Where you read to is saved as you go.
class QuranReaderPage extends StatefulWidget {
  const QuranReaderPage({super.key, required this.storage, required this.surah, this.startAyah = 1});

  final AppStorage storage;
  final int surah;
  final int startAyah;

  @override
  State<QuranReaderPage> createState() => _QuranReaderPageState();
}

class _QuranReaderPageState extends State<QuranReaderPage> {
  List<QuranVerse>? _verses;
  String? _error;
  late int _from = math.max(1, widget.startAyah);
  final _keys = <int, GlobalKey>{};
  final _list = GlobalKey();
  final _player = QuranPlayer.instance;
  late QuranPlayback _pb = _player.now;
  StreamSubscription<QuranPlayback>? _pbSub;

  bool get _mine => _pb.surah == widget.surah;
  late String _reciter = chosenReciter(widget.storage);
  Map<int, List<WordTiming>> _timings = const {};

  Future<void> _loadTimings() async {
    final t = await loadWordTimings(widget.storage, widget.surah, _reciter);
    if (mounted) setState(() => _timings = t);
  }

  Future<void> _chooseReciter() async {
    final c = context.colors;
    final picked = await showModalBottomSheet<String>(
      context: context,
      showDragHandle: true,
      backgroundColor: c.bg,
      builder: (sheet) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 0, DhikrlyTokens.gutter, 8),
              child: Text('Reciter', style: DhikrlyType.title.copyWith(color: c.ink, fontSize: 22)),
            ),
            for (final r in quranReciters)
              RowTile(
                title: r.name,
                sub: r.id == QuranOffline.instance.reciter ? 'Downloads follow this reciter' : null,
                leading: StateTile(state: r.id == _reciter ? TileState.done : TileState.later, size: 22),
                semanticLabel: '${r.name}${r.id == _reciter ? ', chosen' : ''}',
                onTap: () => Navigator.of(sheet).pop(r.id),
              ),
            const SizedBox(height: 12),
          ],
        ),
      ),
    );
    if (picked == null || picked == _reciter || !mounted) return;
    chooseReciter(widget.storage, picked);
    final wasPlaying = _mine;
    final at = _pb.verse ?? _from;
    setState(() {
      _reciter = picked;
      _verses = null;
    });
    await _load();
    if (wasPlaying && mounted) _playFrom(at);
  }

  SurahMeta get _meta => surahByNumber(widget.surah)!;

  /// Opens the muṣḥaf at the page of the verse being recited or read.
  void _toPages() {
    final ayah = _mine && _pb.verse != null ? _pb.verse! : _from;
    final page = _verses?.where((v) => v.number == ayah).firstOrNull?.page;
    QuranPrefs.save(widget.storage, {'viewMode': 'mushaf', if (page != null) 'mushafPage': page});
    unawaited(
      Navigator.of(context).pushReplacement(
        MaterialPageRoute<void>(
          builder: (_) => MushafPage(storage: widget.storage, page: page, surah: widget.surah, ayah: ayah),
        ),
      ),
    );
  }

  void _prefsChanged() {
    if (mounted) setState(() {});
  }

  @override
  void initState() {
    super.initState();
    QuranPrefs.load(widget.storage);
    QuranPrefs.current.addListener(_prefsChanged);
    unawaited(_load());
    _pbSub = _player.changes.listen((p) {
      if (!mounted) return;
      final moved = p.surah == widget.surah && p.verse != null && p.verse != _pb.verse;
      setState(() => _pb = p);
      if (moved) _follow(p.verse!);
    });
  }

  @override
  void dispose() {
    QuranPrefs.current.removeListener(_prefsChanged);
    unawaited(_pbSub?.cancel());
    super.dispose();
  }

  /// Keeps the verse being recited in view.
  void _follow(int verse) {
    if (verse < _from) setState(() => _from = 1);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final ctx = _keys[verse]?.currentContext;
      if (ctx != null && ctx.mounted) {
        unawaited(Scrollable.ensureVisible(ctx, alignment: 0.15, duration: const Duration(milliseconds: 300)));
      }
    });
  }

  void _playFrom(int verse) {
    final v = _verses;
    if (v == null) return;
    if (SafeStart.active) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Recitation is off while Dhikrly is in safe mode. Close and reopen it to try again.'),
        ),
      );
      return;
    }
    // The downloaded reciter's recitation plays from the phone.
    final off = QuranOffline.instance;
    final useSaved = _reciter == off.reciter;
    final audio = <int, String>{};
    for (final x in v) {
      final a = (useSaved ? off.localAudio(widget.surah, x.number) : null) ?? x.audio;
      if (a != null) audio[x.number] = a;
    }
    unawaited(_player.play(meta: _meta, audio: audio, reciter: reciterName(_reciter), from: verse));
    unawaited(_loadTimings());
  }

  /// The verse's recitation on the phone, for the reciter shown.
  String? _savedAudio(int ayah) {
    final off = QuranOffline.instance;
    return _reciter == off.reciter ? off.localAudio(widget.surah, ayah) : null;
  }

  Future<void> _load() async {
    setState(() => _error = null);
    try {
      final verses = await loadChapter(widget.storage, widget.surah, reciter: _reciter);
      if (verses == null) throw const FormatException('unavailable');
      if (mounted) setState(() => _verses = verses);
    } catch (_) {
      if (mounted) setState(() => _error = 'Couldn’t load ${_meta.englishName}. Check your connection and try again.');
    }
  }

  /// The verse at about a third of the way down the screen is where you are.
  void _recordWhereYouAre() {
    final box = _list.currentContext?.findRenderObject() as RenderBox?;
    if (box == null) return;
    final line = box.localToGlobal(Offset.zero).dy + box.size.height / 3;
    int? best;
    var bestDistance = double.infinity;
    for (final e in _keys.entries) {
      final b = e.value.currentContext?.findRenderObject() as RenderBox?;
      if (b == null || !b.attached) continue;
      final top = b.localToGlobal(Offset.zero).dy;
      final bottom = top + b.size.height;
      final d = line < top ? top - line : (line > bottom ? line - bottom : 0.0);
      if (d < bestDistance) {
        bestDistance = d;
        best = e.key;
      }
    }
    if (best != null) _record(best);
  }

  void _record(int ayah) {
    final current = QuranProgress.fromStored(widget.storage.read(quranProgressKey));
    final next = current.read(widget.surah, ayah, localDateKey(DateTime.now()));
    if (next != null) widget.storage.write(quranProgressKey, next.toStored());
  }

  void _markRead() {
    final now = DateTime.now();
    final id = 'ql_${now.millisecondsSinceEpoch}_${_random5()}';
    widget.storage.write(
      quranTrackerKey,
      logWholeSurah(widget.storage.read(quranTrackerKey), widget.surah, now: now, id: id),
    );
    _record(_meta.numberOfAyahs);
    setState(() {});
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('${_meta.englishName} is logged as read.')));
  }

  static String _random5() {
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    final r = math.Random();
    return List.generate(5, (_) => chars[r.nextInt(chars.length)]).join();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final m = _meta;
    final verses = _verses;
    final done = completedSurahs(widget.storage.read(quranTrackerKey)).contains(m.number);
    return Scaffold(
      bottomNavigationBar: _mine ? QuranMiniPlayer(meta: m, playback: _pb, player: _player) : null,
      body: SafeArea(
        child: NotificationListener<ScrollEndNotification>(
          onNotification: (_) {
            _recordWhereYouAre();
            return false;
          },
          child: CustomScrollView(
            key: _list,
            slivers: [
              SliverToBoxAdapter(
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Expanded(
                      child: TopBar(
                        title: m.englishName,
                        subtitle: '${m.englishNameTranslation}, ${m.numberOfAyahs} verses, ${m.revelationType}',
                        onBack: () => Navigator.of(context).maybePop(),
                      ),
                    ),
                    Padding(
                      padding: const EdgeInsets.fromLTRB(0, 0, DhikrlyTokens.gutter, 12),
                      child: Text(
                        m.name,
                        textDirection: TextDirection.rtl,
                        style: DhikrlyType.quran.copyWith(color: c.ink, fontSize: 26, height: 1.4),
                      ),
                    ),
                  ],
                ),
              ),
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 0, DhikrlyTokens.gutter, 10),
                  child: Row(
                    children: [
                      OptionChip(label: 'Verses', selected: true, onTap: () {}),
                      const SizedBox(width: 8),
                      OptionChip(label: 'Pages', selected: false, onTap: _toPages),
                    ],
                  ),
                ),
              ),
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 0, DhikrlyTokens.gutter, 8),
                  child: Row(
                    children: [
                      Expanded(
                        child: Text(
                          'Translation: Saheeh International. Recitation: ${reciterName(_reciter)}.',
                          style: DhikrlyType.small.copyWith(color: c.ink3, fontSize: 12.5),
                        ),
                      ),
                      QuietButton(label: 'Reciter', onPressed: _chooseReciter),
                      QuietButton(
                        label: 'Settings',
                        onPressed: () => Navigator.of(context)
                            .push(MaterialPageRoute<void>(builder: (_) => QuranSettingsPage(storage: widget.storage))),
                      ),
                    ],
                  ),
                ),
              ),
              if (verses != null)
                SliverToBoxAdapter(
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 4, DhikrlyTokens.gutter, 12),
                    child: BlockButton(
                      label: !_mine
                          ? 'Play ${m.englishName}'
                          : _pb.playing
                          ? 'Pause recitation'
                          : 'Resume recitation',
                      kind: _mine ? ButtonKind.secondary : ButtonKind.primary,
                      onPressed: () {
                        if (!_mine) {
                          _playFrom(_from);
                        } else if (_pb.playing) {
                          unawaited(_player.pause());
                        } else {
                          unawaited(_player.resume());
                        }
                      },
                    ),
                  ),
                ),
              if (verses != null)
                SliverToBoxAdapter(
                  child: ListenableBuilder(
                    listenable: QuranOffline.instance,
                    builder: (context, _) {
                      final off = QuranOffline.instance;
                      final saved = off.surahSaved(m.number);
                      final busy = off.job != null;
                      final mine = busy && off.job!.label == m.englishName;
                      return Padding(
                        padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 0, DhikrlyTokens.gutter, 8),
                        child: Row(
                          children: [
                            Expanded(
                              child: Text(
                                saved
                                    ? 'Downloaded to this phone, with its recitation.'
                                    : mine
                                    ? '${off.job!.paused ? 'Paused' : 'Downloading'}, ${off.job!.done} of ${off.job!.total} verses'
                                    : 'Download it to read and listen with no connection.',
                                style: DhikrlyType.small.copyWith(color: c.ink2, fontSize: 13),
                              ),
                            ),
                            if (!saved && !busy)
                              QuietButton(
                                label: 'Download for offline',
                                onPressed: () => unawaited(off.saveSurah(m.number)),
                              ),
                            if (mine)
                              QuietButton(
                                label: off.job!.paused ? 'Resume' : 'Pause',
                                onPressed: off.job!.paused ? off.resume : off.pause,
                              ),
                            if (mine) QuietButton(label: 'Stop', muted: true, onPressed: off.cancel),
                          ],
                        ),
                      );
                    },
                  ),
                ),
              if (_mine && _pb.error != null)
                SliverToBoxAdapter(
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 0, DhikrlyTokens.gutter, 12),
                    child: Semantics(
                      liveRegion: true,
                      child: Text(_pb.error!, style: DhikrlyType.small.copyWith(color: c.danger)),
                    ),
                  ),
                ),
              if (verses == null && _error == null)
                const SliverFillRemaining(child: Center(child: CircularProgressIndicator.adaptive())),
              if (_error != null)
                SliverToBoxAdapter(
                  child: Padding(
                    padding: const EdgeInsets.all(DhikrlyTokens.gutter),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Semantics(
                          liveRegion: true,
                          child: Text(_error!, style: DhikrlyType.body.copyWith(color: c.ink)),
                        ),
                        const SizedBox(height: 14),
                        BlockButton(label: 'Try again', onPressed: _load),
                      ],
                    ),
                  ),
                ),
              if (verses != null) ...[
                if (_from > 1)
                  SliverToBoxAdapter(
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: DhikrlyTokens.gutter),
                      child: QuietButton(
                        label: 'Show verses 1 to ${_from - 1}',
                        onPressed: () => setState(() => _from = 1),
                      ),
                    ),
                  ),
                SliverList.builder(
                  itemCount: math.max(0, verses.length - (_from - 1)),
                  itemBuilder: (context, i) {
                    final v = verses[i + _from - 1];
                    return _Verse(
                      key: _keys.putIfAbsent(v.number, GlobalKey.new),
                      surah: m.number,
                      verse: v,
                      reciting: _mine && _pb.verse == v.number,
                      timings: _timings[v.number],
                      onPlay: v.audio == null && _savedAudio(v.number) == null ? null : () => _playFrom(v.number),
                      bookmarked: isBookmarked(widget.storage.read(quranBookmarksKey), m.number, v.number),
                      onBookmark: () => setState(
                        () => widget.storage.write(
                          quranBookmarksKey,
                          toggleBookmark(widget.storage.read(quranBookmarksKey), m.number, v.number, DateTime.now()),
                        ),
                      ),
                    );
                  },
                ),
                SliverToBoxAdapter(
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 28, DhikrlyTokens.gutter, 48),
                    child: done
                        ? Row(
                            children: [
                              const StateTile(state: TileState.done, size: 22),
                              const SizedBox(width: 10),
                              Expanded(
                                child: Text(
                                  '${m.englishName} is logged as read.',
                                  style: DhikrlyType.body.copyWith(color: c.ink),
                                ),
                              ),
                            ],
                          )
                        : BlockButton(label: 'Log ${m.englishName} as read', onPressed: _markRead),
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

class _Verse extends StatelessWidget {
  const _Verse({
    super.key,
    required this.surah,
    required this.verse,
    this.reciting = false,
    this.timings,
    this.onPlay,
    this.bookmarked = false,
    this.onBookmark,
  });

  final bool bookmarked;
  final VoidCallback? onBookmark;

  final List<WordTiming>? timings;

  final int surah;
  final QuranVerse verse;
  final bool reciting;
  final VoidCallback? onPlay;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final t = verse.transliteration;
    final prefs = QuranPrefs.current.value;
    return Semantics(
      label: 'Verse $surah:${verse.number}${reciting ? ', being recited' : ''}',
      child: AnimatedContainer(
        duration: MediaQuery.disableAnimationsOf(context) ? Duration.zero : const Duration(milliseconds: 200),
        padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 10, DhikrlyTokens.gutter, 18),
        decoration: BoxDecoration(
          color: reciting ? c.tintSoft : null,
          border: Border(bottom: BorderSide(color: c.line)),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    '$surah:${verse.number}',
                    style: DhikrlyType.small.copyWith(
                      color: reciting ? c.tint : c.ink3,
                      fontSize: 12.5,
                      fontWeight: FontWeight.w600,
                      fontFeatures: const [FontFeature.tabularFigures()],
                    ),
                  ),
                ),
                if (onBookmark != null)
                  QuietButton(label: bookmarked ? 'Bookmarked' : 'Bookmark', muted: !bookmarked, onPressed: onBookmark),
                if (onPlay != null && !reciting)
                  QuietButton(label: 'Play from here', onPressed: onPlay)
                else
                  const SizedBox(height: 44),
              ],
            ),
            const SizedBox(height: 8),
            if (reciting)
              _RecitedWords(surah: surah, verse: verse, timings: timings)
            else
              Text(
                verse.arabic,
                textDirection: TextDirection.rtl,
                textAlign: TextAlign.right,
                locale: const Locale('ar'),
                style: DhikrlyType.quran.copyWith(color: c.ink, fontSize: prefs.arabicPhone, height: 2.0),
              ),
            if (prefs.showTransliteration && t != null && t.isNotEmpty) ...[
              const SizedBox(height: 8),
              Text(
                t,
                style: DhikrlyType.small.copyWith(color: c.ink2, fontSize: prefs.translationSize - 1.5),
              ),
            ],
            if (prefs.showTranslation) ...[
              const SizedBox(height: 6),
              Text(
                verse.translation,
                style: DhikrlyType.body.copyWith(color: c.ink, fontSize: prefs.translationSize + 0.5, height: 1.55),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

/// Under the reader while its surah is loaded: where the recitation is, and
/// the controls, as words.
String _speed(double s) => '${s == s.roundToDouble() ? s.toInt() : s}×';

class QuranMiniPlayer extends StatelessWidget {
  const QuranMiniPlayer({super.key, required this.meta, required this.playback, required this.player});

  final SurahMeta meta;
  final QuranPlayback playback;
  final QuranPlayer player;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final v = playback.verse;
    Widget icon(IconData i, String label, VoidCallback onTap, {bool on = false}) => Semantics(
      button: true,
      toggled: on ? true : null,
      label: label,
      excludeSemantics: true,
      child: IconButton(
        onPressed: withTap(onTap),
        enableFeedback: false,
        tooltip: label,
        iconSize: 28,
        constraints: const BoxConstraints(minWidth: 48, minHeight: 48),
        color: on ? c.tint : c.ink,
        icon: Icon(i),
      ),
    );
    return Container(
      decoration: BoxDecoration(
        color: c.alt,
        border: Border(top: BorderSide(color: c.line)),
      ),
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 10, 8, 6),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          v == null ? meta.englishName : '${meta.englishName}, verse $v of ${meta.numberOfAyahs}',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: DhikrlyType.body.copyWith(color: c.ink, fontWeight: FontWeight.w600, fontSize: 15),
                        ),
                        Text(
                          playback.loading ? 'Loading the recitation' : playback.reciter,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: DhikrlyType.small.copyWith(color: c.ink2, fontSize: 13),
                        ),
                      ],
                    ),
                  ),
                  icon(Icons.close_rounded, 'Stop recitation', () => unawaited(player.stop())),
                ],
              ),
              const SizedBox(height: 4),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Semantics(
                    button: true,
                    label: 'Speed ${_speed(playback.speed)}',
                    excludeSemantics: true,
                    child: SizedBox(
                      width: 56,
                      child: QuietButton(label: _speed(playback.speed), onPressed: () => unawaited(player.nextSpeed())),
                    ),
                  ),
                  icon(Icons.skip_previous_rounded, 'Previous verse', () => unawaited(player.previous())),
                  Semantics(
                    button: true,
                    label: playback.playing ? 'Pause' : 'Play',
                    excludeSemantics: true,
                    child: SizedBox(
                      width: 60,
                      height: 60,
                      child: IconButton.filled(
                        onPressed: withTap(() => unawaited(playback.playing ? player.pause() : player.resume())),
                        enableFeedback: false,
                        iconSize: 34,
                        style: IconButton.styleFrom(backgroundColor: c.tint, foregroundColor: c.onTint),
                        icon: playback.loading
                            ? SizedBox(
                                width: 24,
                                height: 24,
                                child: CircularProgressIndicator(strokeWidth: 2.5, color: c.onTint),
                              )
                            : Icon(playback.playing ? Icons.pause_rounded : Icons.play_arrow_rounded),
                      ),
                    ),
                  ),
                  icon(Icons.skip_next_rounded, 'Next verse', () => unawaited(player.next())),
                  icon(
                    Icons.repeat_one_rounded,
                    playback.repeatVerse ? 'Repeating this verse' : 'Repeat this verse',
                    () => unawaited(player.toggleRepeatVerse()),
                    on: playback.repeatVerse,
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// The verse being recited, with the word being said in tint. Words are timed
/// from Quran.com's word timings when the website has them, otherwise by
/// their length.
class _RecitedWords extends StatelessWidget {
  const _RecitedWords({required this.surah, required this.verse, this.timings});

  final int surah;
  final QuranVerse verse;
  final List<WordTiming>? timings;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final words = spokenWords(verse.arabic);
    // Al-Fātiḥah apart, the first verse's text opens with the basmalah,
    // which the word timings don't count.
    final offset = verse.number == 1 && surah != 1 && words.isNotEmpty && words.first.startsWith('بِسْمِ') ? 4 : 0;
    final style = DhikrlyType.quran.copyWith(color: c.ink, fontSize: QuranPrefs.current.value.arabicPhone, height: 2.0);
    final player = QuranPlayer.instance;
    return StreamBuilder<Duration>(
      stream: player.position,
      builder: (context, snap) {
        final total = player.duration?.inMilliseconds ?? 0;
        final pos = snap.data?.inMilliseconds ?? 0;
        final ratio = total > 0 ? (pos + 150) / total : 0.0;
        final at = wordAt(ratio, words, timings, offset: offset);
        return Text.rich(
          TextSpan(
            children: [
              for (final (i, w) in words.indexed)
                TextSpan(
                  text: i == words.length - 1 ? w : '$w ',
                  style: i == at ? style.copyWith(color: c.tint) : null,
                ),
            ],
          ),
          textDirection: TextDirection.rtl,
          textAlign: TextAlign.right,
          locale: const Locale('ar'),
          style: style,
        );
      },
    );
  }
}
