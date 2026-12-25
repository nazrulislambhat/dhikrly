import 'dart:async';
import 'dart:convert';
import 'dart:math' as math;

import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;

import '../core/config.dart';
import '../data/app_storage.dart';
import '../theme/app_theme.dart';
import '../theme/tokens.dart';
import 'widgets.dart';

const _translation = 'en.sahih';
const _reciter = 'ar.alafasy';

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

  SurahMeta get _meta => surahByNumber(widget.surah)!;
  String get _cacheKey => 'dhikrly_quran_chapter_${widget.surah}_${_translation}_v1';

  @override
  void initState() {
    super.initState();
    unawaited(_load());
  }

  Future<void> _load() async {
    setState(() => _error = null);
    // Read from the phone first, so a surah opened once reads offline.
    final cached = widget.storage.store.get(_cacheKey);
    if (cached != null) {
      try {
        final v = versesFromChapter(jsonDecode(cached));
        if (v != null) {
          setState(() => _verses = v);
          return;
        }
      } on FormatException {
        widget.storage.store.remove(_cacheKey);
      }
    }
    try {
      final url = Uri.parse(
        '${Config.webBase}/api/quran?resource=chapter&number=${widget.surah}'
        '&translation=$_translation&reciter=$_reciter&includeTransliteration=true',
      );
      final res = await http.get(url).timeout(const Duration(seconds: 20));
      final verses = res.statusCode == 200 ? versesFromChapter(jsonDecode(res.body)) : null;
      if (verses == null || verses.isEmpty) throw const FormatException('unavailable');
      widget.storage.store.set(_cacheKey, res.body);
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
                  padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 0, DhikrlyTokens.gutter, 8),
                  child: Text(
                    'Translation: Saheeh International.',
                    style: DhikrlyType.small.copyWith(color: c.ink3, fontSize: 12.5),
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
                    return _Verse(key: _keys.putIfAbsent(v.number, GlobalKey.new), surah: m.number, verse: v);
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
  const _Verse({super.key, required this.surah, required this.verse});

  final int surah;
  final QuranVerse verse;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final t = verse.transliteration;
    return Semantics(
      label: 'Verse $surah:${verse.number}',
      child: Container(
        padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 18, DhikrlyTokens.gutter, 18),
        decoration: BoxDecoration(
          border: Border(bottom: BorderSide(color: c.line)),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              '$surah:${verse.number}',
              style: DhikrlyType.small.copyWith(
                color: c.ink3,
                fontSize: 12.5,
                fontWeight: FontWeight.w600,
                fontFeatures: const [FontFeature.tabularFigures()],
              ),
            ),
            const SizedBox(height: 8),
            Text(
              verse.arabic,
              textDirection: TextDirection.rtl,
              textAlign: TextAlign.right,
              locale: const Locale('ar'),
              style: DhikrlyType.quran.copyWith(color: c.ink, fontSize: 28, height: 2.0),
            ),
            if (t != null && t.isNotEmpty) ...[
              const SizedBox(height: 8),
              Text(t, style: DhikrlyType.small.copyWith(color: c.ink2, fontSize: 13.5)),
            ],
            const SizedBox(height: 6),
            Text(verse.translation, style: DhikrlyType.body.copyWith(color: c.ink, fontSize: 15.5, height: 1.55)),
          ],
        ),
      ),
    );
  }
}
