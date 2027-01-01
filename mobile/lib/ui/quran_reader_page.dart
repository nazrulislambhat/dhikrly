import 'dart:async';
import 'dart:math' as math;

import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';

import '../data/app_storage.dart';
import '../services/quran_offline.dart';
import '../services/quran_player.dart';
import '../services/quran_text.dart';
import '../services/safe_start.dart';
import '../theme/app_theme.dart';
import '../theme/tokens.dart';
import 'mushaf_page.dart';
import 'reader_settings_sheet.dart';
import 'reader_toolbar.dart';
import 'widgets.dart';

/// One surah, verse by verse (design C): the controls in a toolbar at the
/// top, verse numbers in the margin, each word with its meaning under it and
/// the word being recited marked. The reader follows the recitation until you
/// scroll yourself. Where you read to is saved as you go.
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
  final _scroll = ScrollController();
  final _player = QuranPlayer.instance;
  late QuranPlayback _pb = _player.now;
  StreamSubscription<QuranPlayback>? _pbSub;
  Map<int, List<VerseWord>> _words = const {};
  bool _followPaused = false;

  bool get _mine => _pb.surah == widget.surah;
  late String _reciter = chosenReciter(widget.storage);
  Map<int, List<WordTiming>> _timings = const {};

  SurahMeta get _meta => surahByNumber(widget.surah)!;

  Future<void> _loadTimings() async {
    final t = await loadWordTimings(widget.storage, widget.surah, _reciter);
    if (mounted) setState(() => _timings = t);
  }

  Future<void> _loadWords() async {
    final w = cachedChapterWords(widget.surah) ?? await loadChapterWords(widget.storage, widget.surah);
    if (mounted && w.isNotEmpty) setState(() => _words = w);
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
    unawaited(_loadWords());
    unawaited(_loadTimings());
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
    _scroll.dispose();
    super.dispose();
  }

  /// Keeps the verse being recited in view, unless you scrolled away.
  void _follow(int verse) {
    if (!QuranPrefs.current.value.followRecitation || _followPaused) return;
    unawaited(_scrollToVerse(verse));
  }

  /// Scrolls to [verse]. A verse far off screen isn't built yet, so the list
  /// first jumps to where it should be, from the height of the verses that
  /// are built, and then settles on it.
  Future<void> _scrollToVerse(int verse) async {
    if (verse < _from) setState(() => _from = 1);
    for (var attempt = 0; attempt < 8 && mounted; attempt++) {
      await WidgetsBinding.instance.endOfFrame;
      if (!mounted || !_scroll.hasClients) return;
      final ctx = _keys[verse]?.currentContext;
      if (ctx != null && ctx.mounted) {
        final reduce = MediaQuery.disableAnimationsOf(context);
        await Scrollable.ensureVisible(
          ctx,
          alignment: 0.18,
          duration: reduce ? Duration.zero : const Duration(milliseconds: 320),
          curve: Curves.easeOutCubic,
        );
        return;
      }
      // Estimate from the built verses.
      int? nearest;
      double? nearestOffset;
      var heights = 0.0;
      var count = 0;
      for (final e in _keys.entries) {
        final box = e.value.currentContext?.findRenderObject() as RenderBox?;
        if (box == null || !box.attached) continue;
        final viewport = RenderAbstractViewport.maybeOf(box);
        if (viewport == null) continue;
        final offset = viewport.getOffsetToReveal(box, 0).offset;
        heights += box.size.height;
        count++;
        if (nearest == null || (e.key - verse).abs() < (nearest - verse).abs()) {
          nearest = e.key;
          nearestOffset = offset;
        }
      }
      if (nearest == null || nearestOffset == null || count == 0) return;
      final target = nearestOffset + (verse - nearest) * (heights / count);
      _scroll.jumpTo(target.clamp(0.0, _scroll.position.maxScrollExtent));
    }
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
    _followPaused = false;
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

  Future<void> _reciterChanged() async {
    final wasPlaying = _mine;
    final at = _pb.verse ?? _from;
    setState(() {
      _reciter = chosenReciter(widget.storage);
      _verses = null;
    });
    await _load();
    if (wasPlaying && mounted) _playFrom(at);
  }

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
    final prefs = QuranPrefs.current.value;
    final done = completedSurahs(widget.storage.read(quranTrackerKey)).contains(m.number);
    final label = _mine && _pb.verse != null ? 'Verse ${_pb.verse} of ${m.numberOfAyahs}' : 'From verse $_from';
    return Scaffold(
      body: SafeArea(
        child: NotificationListener<ScrollNotification>(
          onNotification: (n) {
            if (n is ScrollEndNotification) _recordWhereYouAre();
            // Scrolling yourself while it recites stops the following until Go to verse.
            if (n is UserScrollNotification &&
                n.direction != ScrollDirection.idle &&
                _mine &&
                _pb.playing &&
                prefs.followRecitation &&
                !_followPaused) {
              setState(() => _followPaused = true);
            }
            return false;
          },
          child: CustomScrollView(
            key: _list,
            controller: _scroll,
            slivers: [
              SliverToBoxAdapter(
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Expanded(
                      child: TopBar(
                        title: m.englishName,
                        subtitle: '${m.englishNameTranslation}, ${m.numberOfAyahs} verses',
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
                  padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 0, 8, 4),
                  child: Row(
                    children: [
                      OptionChip(label: 'Verses', selected: true, onTap: () {}),
                      const SizedBox(width: 8),
                      OptionChip(label: 'Pages', selected: false, onTap: _toPages),
                      const Spacer(),
                      QuietButton(
                        label: 'Settings',
                        onPressed: () =>
                            showReaderSettings(context, widget.storage, onReciter: () => unawaited(_reciterChanged())),
                      ),
                    ],
                  ),
                ),
              ),
              SliverPersistentHeader(
                pinned: true,
                delegate: _PinnedToolbar(
                  color: c.bg,
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(12, 6, 12, 6),
                    child: ReaderToolbar(
                      playback: _pb,
                      active: _mine,
                      label: label,
                      onStart: () => _playFrom(_from),
                      onFollow: _followPaused && _mine && _pb.playing && _pb.verse != null
                          ? () {
                              setState(() => _followPaused = false);
                              unawaited(_scrollToVerse(_pb.verse!));
                            }
                          : null,
                    ),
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
                      if (saved) return const SizedBox.shrink();
                      return Padding(
                        padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 4, 8, 0),
                        child: Row(
                          children: [
                            Expanded(
                              child: Text(
                                mine
                                    ? '${off.job!.paused ? 'Paused' : 'Downloading'}, ${off.job!.done} of ${off.job!.total} verses'
                                    : 'Download it to read and listen with no connection.',
                                style: DhikrlyType.small.copyWith(color: c.ink2, fontSize: 13),
                              ),
                            ),
                            if (!busy)
                              QuietButton(label: 'Download', onPressed: () => unawaited(off.saveSurah(m.number))),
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
                    padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 4, DhikrlyTokens.gutter, 8),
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
                if (m.number != 1 && m.number != 9 && _from == 1)
                  SliverToBoxAdapter(
                    child: Padding(
                      padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 8, DhikrlyTokens.gutter, 4),
                      child: Text(
                        'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ',
                        textAlign: TextAlign.center,
                        textDirection: TextDirection.rtl,
                        style: DhikrlyType.quran.copyWith(color: c.ink, fontSize: 24, height: 1.8),
                      ),
                    ),
                  ),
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
                    final reciting = _mine && _pb.verse == v.number;
                    return _Verse(
                      key: _keys.putIfAbsent(v.number, GlobalKey.new),
                      surah: m.number,
                      verse: v,
                      words: _words[v.number],
                      reciting: reciting,
                      highlight: reciting && prefs.highlightWords,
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

/// Keeps the toolbar at the top while the verses scroll under it.
class _PinnedToolbar extends SliverPersistentHeaderDelegate {
  const _PinnedToolbar({required this.child, required this.color});

  final Widget child;
  final Color color;

  @override
  double get minExtent => 68;
  @override
  double get maxExtent => 68;

  @override
  Widget build(BuildContext context, double shrinkOffset, bool overlapsContent) => ColoredBox(
    color: color,
    child: Align(alignment: Alignment.topCenter, child: child),
  );

  @override
  bool shouldRebuild(covariant _PinnedToolbar old) => old.child != child || old.color != color;
}

class _Verse extends StatelessWidget {
  const _Verse({
    super.key,
    required this.surah,
    required this.verse,
    this.words,
    this.reciting = false,
    this.highlight = false,
    this.timings,
    this.onPlay,
    this.bookmarked = false,
    this.onBookmark,
  });

  final int surah;
  final QuranVerse verse;
  final List<VerseWord>? words;
  final bool reciting;
  final bool highlight;
  final List<WordTiming>? timings;
  final VoidCallback? onPlay;
  final bool bookmarked;
  final VoidCallback? onBookmark;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final t = verse.transliteration;
    final prefs = QuranPrefs.current.value;
    final list = words;
    Widget arabic;
    if (list != null && list.isNotEmpty) {
      arabic = highlight
          ? StreamBuilder<Duration>(
              stream: QuranPlayer.instance.position,
              builder: (context, snap) {
                final total = QuranPlayer.instance.duration?.inMilliseconds ?? 0;
                final pos = snap.data?.inMilliseconds ?? 0;
                final ratio = total > 0 ? (pos + 150) / total : 0.0;
                final at = wordAt(ratio, [for (final w in list) w.text], timings);
                return _Words(words: list, live: at, gloss: prefs.wordByWord);
              },
            )
          : _Words(words: list, live: null, gloss: prefs.wordByWord);
    } else if (highlight) {
      arabic = _RecitedWords(surah: surah, verse: verse, timings: timings);
    } else {
      arabic = Text(
        verse.arabic,
        textDirection: TextDirection.rtl,
        textAlign: TextAlign.right,
        locale: const Locale('ar'),
        style: DhikrlyType.quran.copyWith(color: c.ink, fontSize: prefs.arabicPhone, height: 2.0),
      );
    }
    return Semantics(
      label: 'Verse $surah:${verse.number}${reciting ? ', being recited' : ''}',
      child: Container(
        padding: const EdgeInsets.fromLTRB(8, 14, DhikrlyTokens.gutter, 6),
        decoration: BoxDecoration(
          border: Border(bottom: BorderSide(color: c.line)),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // The verse number in the margin starts the recitation here.
            Semantics(
              button: onPlay != null,
              label: onPlay != null ? 'Play from verse ${verse.number}' : 'Verse ${verse.number}',
              excludeSemantics: true,
              child: InkWell(
                onTap: withTap(onPlay),
                enableFeedback: false,
                borderRadius: BorderRadius.circular(10),
                child: SizedBox(
                  width: 44,
                  height: 44,
                  child: Center(
                    child: Text(
                      '${verse.number}',
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w700,
                        color: reciting ? c.tint : c.ink3,
                        fontFeatures: const [FontFeature.tabularFigures()],
                      ),
                    ),
                  ),
                ),
              ),
            ),
            const SizedBox(width: 4),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  arabic,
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
                      style: DhikrlyType.body.copyWith(
                        color: c.ink2,
                        fontSize: prefs.translationSize + 0.5,
                        height: 1.55,
                      ),
                    ),
                  ],
                  if (onBookmark != null)
                    Align(
                      alignment: Alignment.centerRight,
                      child: QuietButton(
                        label: bookmarked ? 'Saved' : 'Save',
                        muted: !bookmarked,
                        onPressed: onBookmark,
                      ),
                    ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// A verse's words, right to left, each with its meaning under it. The word
/// at [live] is the one being recited.
class _Words extends StatelessWidget {
  const _Words({required this.words, required this.live, required this.gloss});

  final List<VerseWord> words;
  final int? live;
  final bool gloss;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final size = QuranPrefs.current.value.arabicPhone;
    return Directionality(
      textDirection: TextDirection.rtl,
      child: Wrap(
        spacing: 4,
        runSpacing: 4,
        children: [
          for (final (i, w) in words.indexed)
            _maybeTooltip(
              gloss || w.gloss.isEmpty ? null : w.gloss,
              AnimatedContainer(
                duration: MediaQuery.disableAnimationsOf(context) ? Duration.zero : const Duration(milliseconds: 120),
                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                decoration: BoxDecoration(
                  color: i == live ? c.tintSoft : null,
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      w.text,
                      locale: const Locale('ar'),
                      style: DhikrlyType.quran.copyWith(
                        color: i == live ? c.tint : c.ink,
                        fontSize: size,
                        height: 1.75,
                      ),
                    ),
                    if (gloss && w.gloss.isNotEmpty)
                      ConstrainedBox(
                        constraints: const BoxConstraints(maxWidth: 120),
                        child: Text(
                          w.gloss,
                          textAlign: TextAlign.center,
                          textDirection: TextDirection.ltr,
                          style: TextStyle(fontSize: 11.5, height: 1.25, color: i == live ? c.tint : c.ink3),
                        ),
                      ),
                  ],
                ),
              ),
            ),
        ],
      ),
    );
  }

  static Widget _maybeTooltip(String? message, Widget child) =>
      message == null ? child : Tooltip(message: message, triggerMode: TooltipTriggerMode.longPress, child: child);
}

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
