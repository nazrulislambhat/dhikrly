import 'dart:async';
import 'dart:math' as math;

import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../data/app_storage.dart';
import '../services/phone.dart';
import '../services/quran_offline.dart';
import '../services/quran_player.dart';
import '../services/quran_text.dart';
import '../services/safe_start.dart';
import '../theme/app_theme.dart';
import '../theme/tokens.dart';
import 'quran_reader_page.dart';
import 'reader_settings_sheet.dart';
import 'reader_toolbar.dart';
import 'widgets.dart';

/// One verse on a muṣḥaf page.
typedef PageVerse = ({int surah, QuranVerse verse});

/// The Qur'an one printed page at a time, the 604-page Madīnah muṣḥaf. Pages
/// are built from the surahs' text, which carries each verse's page, so a
/// downloaded surah reads with no connection. Swipe right for the next page,
/// as in a printed muṣḥaf.
class MushafPage extends StatefulWidget {
  const MushafPage({super.key, required this.storage, this.page, this.surah, this.ayah = 1});

  final AppStorage storage;

  /// The page to open, or null to open the page of [surah]:[ayah].
  final int? page;
  final int? surah;
  final int ayah;

  @override
  State<MushafPage> createState() => _MushafPageState();
}

class _MushafPageState extends State<MushafPage> {
  final _chapters = <int, List<QuranVerse>>{};
  final _loading = <int, Future<List<QuranVerse>>>{};
  final _player = QuranPlayer.instance;
  late QuranPlayback _pb = _player.now;
  StreamSubscription<QuranPlayback>? _pbSub;
  late String _reciter = chosenReciter(widget.storage);
  PageController? _controller;
  int _page = 1;
  final _timings = <int, Map<int, List<WordTiming>>>{};
  int? _liveWord;
  StreamSubscription<Duration>? _posSub;
  Timer? _saveSoon;

  void _prefsChanged() {
    if (mounted) setState(() {});
  }

  @override
  void initState() {
    super.initState();
    QuranPrefs.load(widget.storage);
    QuranPrefs.current.addListener(_prefsChanged);
    unawaited(_open());
    _pbSub = _player.changes.listen((p) {
      if (!mounted) return;
      final moved = p.verse != null && (p.verse != _pb.verse || p.surah != _pb.surah);
      setState(() => _pb = p);
      if (moved && p.playing && p.surah != null) _follow(p.surah!, p.verse!);
    });
    // The word being recited, marked on the page.
    _posSub = _player.position.listen((d) {
      if (!mounted) return;
      final s = _pb.surah, v = _pb.verse;
      final words = s == null || v == null ? null : (cachedChapterWords(s)?[v]);
      if (words == null || !QuranPrefs.current.value.highlightWords) {
        if (_liveWord != null) setState(() => _liveWord = null);
        return;
      }
      final total = _player.duration?.inMilliseconds ?? 0;
      final ratio = total > 0 ? (d.inMilliseconds + 150) / total : 0.0;
      final at = wordAt(ratio, [for (final w in words) w.text], _timings[s]?[v]);
      if (at != _liveWord) setState(() => _liveWord = at);
    });
  }

  @override
  void dispose() {
    if (_saveSoon?.isActive ?? false) {
      _saveSoon!.cancel();
      _remember(_page);
    }
    QuranPrefs.current.removeListener(_prefsChanged);
    unawaited(_pbSub?.cancel());
    unawaited(_posSub?.cancel());
    _controller?.dispose();
    super.dispose();
  }

  Future<void> _open() async {
    var page = widget.page;
    if (page == null && widget.surah != null) {
      page = surahStartPage(widget.surah!);
      try {
        final verses = await _chapter(widget.surah!);
        final v = verses.where((x) => x.number == widget.ayah).firstOrNull;
        page = v?.page ?? page;
      } catch (_) {}
    }
    page = (page ?? 1).clamp(1, mushafPages);
    if (!mounted) return;
    setState(() {
      _page = page!;
      _controller = PageController(initialPage: page - 1);
    });
    _remember(page);
  }

  void _remember(int page) => QuranPrefs.save(widget.storage, {'viewMode': 'mushaf', 'mushafPage': page});

  Future<List<QuranVerse>> _chapter(int surah) {
    final have = _chapters[surah];
    if (have != null) return Future.value(have);
    return _loading[surah] ??= () async {
      try {
        final v = await loadChapter(widget.storage, surah, reciter: _reciter);
        if (v == null || v.isEmpty) throw const FormatException('unavailable');
        _chapters[surah] = v;
        return v;
      } finally {
        _loading.removeWhere((k, _) => k == surah);
      }
    }();
  }

  Future<List<PageVerse>> _versesOn(int page) async {
    final out = <PageVerse>[];
    for (final s in surahsOnPage(page)) {
      final verses = await _chapter(s);
      for (final v in verses) {
        if (v.page == page) out.add((surah: s, verse: v));
      }
    }
    if (out.isEmpty) throw const FormatException('empty');
    return out;
  }

  /// Turns to the page of the verse being recited.
  void _follow(int surah, int ayah) {
    final v = _chapters[surah]?.where((x) => x.number == ayah).firstOrNull;
    final page = v?.page;
    if (page == null || page == _page || _controller == null || !_controller!.hasClients) return;
    unawaited(_controller!.animateToPage(page - 1, duration: motion(context, 320), curve: Curves.easeOutCubic));
  }

  void _play(int surah, int ayah) {
    final verses = _chapters[surah];
    if (verses == null) return;
    if (SafeStart.active) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Recitation is off while Dhikrly is in safe mode. Close and reopen it to try again.'),
        ),
      );
      return;
    }
    final off = QuranOffline.instance;
    final useSaved = _reciter == off.reciter;
    final audio = <int, String>{};
    for (final x in verses) {
      final a = (useSaved ? off.localAudio(surah, x.number) : null) ?? x.audio;
      if (a != null) audio[x.number] = a;
    }
    unawaited(_player.play(meta: surahByNumber(surah)!, audio: audio, reciter: reciterName(_reciter), from: ayah));
    unawaited(loadChapterWords(widget.storage, surah));
    unawaited(loadWordTimings(widget.storage, surah, _reciter).then((t) => _timings[surah] = t));
  }

  /// Recites from the first verse on the page you're on, and on through the surah.
  Future<void> _playPage() async {
    final first = _firstOn(_page);
    try {
      await _chapter(first.surah);
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Couldn’t load the recitation. Check your connection and try again.')),
        );
      }
      return;
    }
    if (mounted) _play(first.surah, first.ayah);
  }

  /// The page of the verse being recited, once its surah is loaded.
  int? get _activePage {
    final s = _pb.surah, v = _pb.verse;
    if (s == null || v == null) return null;
    return _chapters[s]?.where((x) => x.number == v).firstOrNull?.page;
  }

  void _toVerses() {
    final first = _firstOn(_page);
    QuranPrefs.save(widget.storage, {'viewMode': 'reader'});
    unawaited(
      Navigator.of(context).pushReplacement(
        MaterialPageRoute<void>(
          builder: (_) => QuranReaderPage(storage: widget.storage, surah: first.surah, startAyah: first.ayah),
        ),
      ),
    );
  }

  /// The first verse on [page], from the loaded text or the surah list.
  ({int surah, int ayah}) _firstOn(int page) {
    for (final s in surahsOnPage(page)) {
      final v = _chapters[s]?.where((x) => x.page == page).firstOrNull;
      if (v != null) return (surah: s, ayah: v.number);
    }
    final s = surahsOnPage(page).lastWhere((s) => surahStartPage(s) <= page, orElse: () => 1);
    return (surah: s, ayah: 1);
  }

  Future<void> _showVerse(PageVerse pv) async {
    final c = context.colors;
    final meta = surahByNumber(pv.surah)!;
    final v = pv.verse;
    final key = '${pv.surah}:${v.number}';
    final text = '${withoutBasmala(pv.surah, v.number, v.arabic)}\n\n${v.translation}\n\n${meta.englishName} $key';
    final canPlay = v.audio != null || QuranOffline.instance.localAudio(pv.surah, v.number) != null;
    await showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      backgroundColor: c.bg,
      isScrollControlled: true,
      builder: (sheet) => StatefulBuilder(
        builder: (sheet, setSheet) {
          final saved = isBookmarked(widget.storage.read(quranBookmarksKey), pv.surah, v.number);
          return SafeArea(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 0, DhikrlyTokens.gutter, 16),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text('${meta.englishName} $key', style: DhikrlyType.title.copyWith(color: c.ink, fontSize: 20)),
                  const SizedBox(height: 10),
                  Text(
                    withoutBasmala(pv.surah, v.number, v.arabic),
                    textDirection: TextDirection.rtl,
                    textAlign: TextAlign.right,
                    style: DhikrlyType.quran.copyWith(color: c.ink, fontSize: 24, height: 1.9),
                  ),
                  if (v.translation.isNotEmpty) ...[
                    const SizedBox(height: 8),
                    Text(v.translation, style: DhikrlyType.body.copyWith(color: c.ink2, height: 1.5)),
                    const SizedBox(height: 4),
                    Text('Saheeh International', style: DhikrlyType.small.copyWith(color: c.ink3, fontSize: 12.5)),
                  ],
                  const SizedBox(height: 16),
                  Row(
                    children: [
                      Expanded(
                        child: BlockButton(
                          label: 'Play',
                          onPressed: canPlay
                              ? () {
                                  Navigator.of(sheet).pop();
                                  _play(pv.surah, v.number);
                                }
                              : null,
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: BlockButton(
                          label: saved ? 'Saved' : 'Save',
                          kind: ButtonKind.secondary,
                          onPressed: () {
                            widget.storage.write(
                              quranBookmarksKey,
                              toggleBookmark(
                                widget.storage.read(quranBookmarksKey),
                                pv.surah,
                                v.number,
                                DateTime.now(),
                              ),
                            );
                            setSheet(() {});
                          },
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      Expanded(
                        child: BlockButton(
                          label: 'Copy',
                          kind: ButtonKind.secondary,
                          onPressed: () {
                            unawaited(Clipboard.setData(ClipboardData(text: text)));
                            Navigator.of(sheet).pop();
                            ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$key is copied.')));
                          },
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: BlockButton(
                          label: 'Share',
                          kind: ButtonKind.secondary,
                          onPressed: () => unawaited(Phone.shareText(text)),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final first = _firstOn(_page);
    final meta = surahByNumber(first.surah)!;
    return Scaffold(
      body: SafeArea(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            TopBar(
              title: meta.englishName,
              subtitle: 'Juz ${juzOfVerse(first.surah, first.ayah)}, page $_page of $mushafPages',
              onBack: () => Navigator.of(context).maybePop(),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 0, DhikrlyTokens.gutter, 10),
              child: Row(
                children: [
                  OptionChip(label: 'Verses', selected: false, onTap: _toVerses),
                  const SizedBox(width: 8),
                  OptionChip(label: 'Pages', selected: true, onTap: () {}),
                  const Spacer(),
                  QuietButton(
                    label: 'Settings',
                    onPressed: () => showReaderSettings(
                      context,
                      widget.storage,
                      onReciter: () => setState(() {
                        _reciter = chosenReciter(widget.storage);
                        _chapters.clear();
                      }),
                    ),
                  ),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(12, 0, 12, 10),
              child: ReaderToolbar(
                playback: _pb,
                active: _pb.surah != null,
                label: _pb.surah != null && _pb.verse != null
                    ? '${_pb.surah}:${_pb.verse}${_activePage != null ? ', page $_activePage' : ''}'
                    : 'From page $_page',
                onStart: () => unawaited(_playPage()),
              ),
            ),
            Expanded(
              child: _controller == null
                  ? const Center(child: CircularProgressIndicator.adaptive())
                  : PageView.builder(
                      controller: _controller,
                      // The next page is to the left, so swiping right turns forward.
                      reverse: true,
                      itemCount: mushafPages,
                      onPageChanged: (i) {
                        setState(() => _page = i + 1);
                        // Saved once you settle on a page, so flicking through doesn't sync every page.
                        _saveSoon?.cancel();
                        _saveSoon = Timer(const Duration(seconds: 2), () => _remember(_page));
                      },
                      itemBuilder: (context, i) => _PageCard(
                        key: ValueKey('p${i + 1}-$_reciter'),
                        page: i + 1,
                        load: () => _versesOn(i + 1),
                        active: _pb.surah == null || _pb.verse == null ? null : '${_pb.surah}:${_pb.verse}',
                        liveWord: _liveWord,
                        onTapVerse: _showVerse,
                      ),
                    ),
            ),
          ],
        ),
      ),
    );
  }
}

class _PageCard extends StatefulWidget {
  const _PageCard({
    super.key,
    required this.page,
    required this.load,
    required this.onTapVerse,
    this.active,
    this.liveWord,
  });

  final int page;
  final Future<List<PageVerse>> Function() load;
  final void Function(PageVerse) onTapVerse;
  final String? active;

  /// Index of the word being recited in the [active] verse.
  final int? liveWord;

  @override
  State<_PageCard> createState() => _PageCardState();
}

class _PageCardState extends State<_PageCard> {
  late Future<List<PageVerse>> _future = widget.load();
  final _taps = <TapGestureRecognizer>[];

  @override
  void dispose() {
    for (final t in _taps) {
      t.dispose();
    }
    super.dispose();
  }

  TapGestureRecognizer _tap(VoidCallback f) {
    final t = TapGestureRecognizer()..onTap = f;
    _taps.add(t);
    return t;
  }

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    for (final t in _taps) {
      t.dispose();
    }
    _taps.clear();
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
      child: Container(
        decoration: BoxDecoration(color: c.alt, borderRadius: BorderRadius.circular(DhikrlyTokens.radiusCard)),
        padding: const EdgeInsets.fromLTRB(18, 14, 18, 10),
        child: FutureBuilder<List<PageVerse>>(
          future: _future,
          builder: (context, snap) {
            if (snap.hasError) {
              return Center(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      'Couldn’t load page ${widget.page}. Download its surah to read it offline, or check your connection.',
                      textAlign: TextAlign.center,
                      style: DhikrlyType.body.copyWith(color: c.ink2),
                    ),
                    const SizedBox(height: 12),
                    QuietButton(label: 'Try again', onPressed: () => setState(() => _future = widget.load())),
                  ],
                ),
              );
            }
            final verses = snap.data;
            if (verses == null) return const Center(child: CircularProgressIndicator.adaptive());
            return _body(context, verses);
          },
        ),
      ),
    );
  }

  /// A verse's text, tappable, with the word being recited marked when its words are known.
  List<InlineSpan> _verseSpans(PageVerse pv, DhikrlyPalette c) {
    final key = '${pv.surah}:${pv.verse.number}';
    final tap = _tap(() => widget.onTapVerse(pv));
    final active = widget.active == key;
    final words = active && widget.liveWord != null ? (cachedChapterWords(pv.surah)?[pv.verse.number]) : null;
    if (words == null) {
      return [
        TextSpan(
          text: '${withoutBasmala(pv.surah, pv.verse.number, pv.verse.arabic)} ',
          recognizer: tap,
          style: active ? TextStyle(backgroundColor: c.tintSoft) : null,
        ),
      ];
    }
    return [
      for (final (i, w) in words.indexed)
        TextSpan(
          text: '${w.text} ',
          recognizer: tap,
          style: i == widget.liveWord ? TextStyle(color: c.tint, backgroundColor: c.tintSoft) : null,
        ),
    ];
  }

  Widget _body(BuildContext context, List<PageVerse> verses) {
    final c = context.colors;
    final first = verses.first;
    final short = widget.page <= 2;
    final prefs = QuranPrefs.current.value;
    final notes = prefs.mushafTranslation || prefs.mushafTransliteration;
    // Sized to the screen so most pages fit without scrolling: narrower phones get smaller type.
    final width = MediaQuery.sizeOf(context).width;
    final fit = width < 360 ? 0.82 : (width < 400 ? 0.9 : 1.0);
    final size = math.min(QuranPrefs.current.value.arabicPhone * (short ? 0.82 : 0.72), short ? 25.0 : 22.0) * fit;
    final style = DhikrlyType.quran.copyWith(color: c.ink, fontSize: size, height: short ? 2.1 : 1.95);

    // A surah that starts on this page gets its title band and the basmalah.
    final groups = <List<PageVerse>>[];
    for (final v in verses) {
      if (groups.isEmpty || groups.last.last.surah != v.surah) {
        groups.add([v]);
      } else {
        groups.last.add(v);
      }
    }

    InlineSpan marker(int n) => WidgetSpan(
      alignment: PlaceholderAlignment.middle,
      child: Container(
        width: size * 1.2,
        height: size * 1.2,
        alignment: Alignment.center,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          border: Border.all(color: c.tint, width: 1.5),
        ),
        child: Text(
          arabicNumber(n),
          style: DhikrlyType.quran.copyWith(color: c.tint, fontSize: size * 0.55, height: 1),
        ),
      ),
    );

    return Directionality(
      textDirection: TextDirection.rtl,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            padding: const EdgeInsets.only(bottom: 6),
            decoration: BoxDecoration(
              border: Border(bottom: BorderSide(color: c.line)),
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  'سورة ${surahByNumber(first.surah)!.name}',
                  style: DhikrlyType.quran.copyWith(color: c.ink3, fontSize: 15, height: 1.4),
                ),
                Text(
                  'الجزء ${arabicNumber(juzOfVerse(first.surah, first.verse.number))}',
                  style: DhikrlyType.quran.copyWith(color: c.ink3, fontSize: 15, height: 1.4),
                ),
              ],
            ),
          ),
          Expanded(
            child: SingleChildScrollView(
              padding: const EdgeInsets.symmetric(vertical: 10),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  for (final g in groups) ...[
                    if (g.first.verse.number == 1) ...[
                      Container(
                        margin: const EdgeInsets.only(top: 4, bottom: 6),
                        padding: const EdgeInsets.symmetric(vertical: 4),
                        decoration: BoxDecoration(
                          border: Border.all(color: c.tint),
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: Text(
                          'سُورَةُ ${surahByNumber(g.first.surah)!.name}',
                          textAlign: TextAlign.center,
                          style: DhikrlyType.quran.copyWith(
                            color: c.tint,
                            fontSize: 21,
                            fontWeight: FontWeight.w700,
                            height: 1.6,
                          ),
                        ),
                      ),
                      if (g.first.surah != 1 && g.first.surah != 9)
                        Text(
                          'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ',
                          textAlign: TextAlign.center,
                          style: style.copyWith(height: 1.8),
                        ),
                    ],
                    if (notes)
                      // Each verse, then its transliteration and translation under it.
                      for (final pv in g)
                        Container(
                          padding: const EdgeInsets.only(bottom: 8, top: 2),
                          margin: const EdgeInsets.only(bottom: 4),
                          decoration: BoxDecoration(
                            border: Border(bottom: BorderSide(color: c.line)),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.stretch,
                            children: [
                              Text.rich(
                                TextSpan(children: [..._verseSpans(pv, c), marker(pv.verse.number)]),
                                textAlign: TextAlign.justify,
                                locale: const Locale('ar'),
                                style: style.copyWith(fontSize: math.min(size, 22), height: 1.9),
                              ),
                              if (prefs.mushafTransliteration && (pv.verse.transliteration ?? '').isNotEmpty)
                                Padding(
                                  padding: const EdgeInsets.only(top: 2),
                                  child: Text(
                                    pv.verse.transliteration!,
                                    textDirection: TextDirection.ltr,
                                    textAlign: TextAlign.left,
                                    style: TextStyle(
                                      fontSize: prefs.mushafNoteSize,
                                      height: 1.4,
                                      fontStyle: FontStyle.italic,
                                      color: c.ink2,
                                    ),
                                  ),
                                ),
                              if (prefs.mushafTranslation && pv.verse.translation.isNotEmpty)
                                Padding(
                                  padding: const EdgeInsets.only(top: 3),
                                  child: Text.rich(
                                    TextSpan(
                                      children: [
                                        TextSpan(
                                          text: '${pv.verse.number}  ',
                                          style: TextStyle(fontWeight: FontWeight.w600, color: c.tint),
                                        ),
                                        TextSpan(text: pv.verse.translation),
                                      ],
                                    ),
                                    textDirection: TextDirection.ltr,
                                    textAlign: TextAlign.left,
                                    style: TextStyle(fontSize: prefs.mushafNoteSize, height: 1.45, color: c.ink2),
                                  ),
                                ),
                            ],
                          ),
                        )
                    else
                      Text.rich(
                        TextSpan(
                          children: [
                            for (final pv in g) ...[
                              ..._verseSpans(pv, c),
                              marker(pv.verse.number),
                              const TextSpan(text: ' '),
                            ],
                          ],
                        ),
                        textAlign: short ? TextAlign.center : TextAlign.justify,
                        locale: const Locale('ar'),
                        style: style,
                      ),
                  ],
                ],
              ),
            ),
          ),
          Text(
            '${widget.page}',
            textAlign: TextAlign.center,
            textDirection: TextDirection.ltr,
            style: DhikrlyType.small.copyWith(color: c.ink3, fontWeight: FontWeight.w600, fontSize: 13),
          ),
        ],
      ),
    );
  }
}
