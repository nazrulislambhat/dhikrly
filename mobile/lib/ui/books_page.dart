import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../data/app_storage.dart';
import '../data/watch_keys.dart';
import '../theme/app_theme.dart';
import '../theme/tokens.dart';
import 'widgets.dart';

/// Books: the classical fiqh texts of the four schools, by school and level,
/// with where to buy them, as app/books. Saved books sync.
class BooksPage extends StatefulWidget {
  const BooksPage({super.key, required this.storage, this.applied});

  final AppStorage storage;
  final Stream<Set<String>>? applied;

  @override
  State<BooksPage> createState() => _BooksPageState();
}

class _BooksPageState extends State<BooksPage> {
  String? _school;
  bool _savedOnly = false;

  static const _schools = [
    ('hanafi', 'Ḥanafī'),
    ('shafii', 'Shāfiʿī'),
    ('maliki', 'Mālikī'),
    ('hanbali', 'Ḥanbalī'),
    ('comparative', 'Comparative'),
  ];

  void _toggle(String id) {
    widget.storage.write(savedBooksKey, toggleId(widget.storage.read(savedBooksKey), id));
    setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    return WatchKeys(
      keys: const {savedBooksKey},
      applied: widget.applied,
      builder: (context) {
        final c = context.colors;
        final saved = idsOf(widget.storage.read(savedBooksKey)).toSet();
        final books = fiqhBooks
            .where((b) => (_school == null || b.madhhabKey == _school) && (!_savedOnly || saved.contains(b.id)))
            .toList();
        return SubPage(
          title: 'Books',
          subtitle: 'Classical fiqh of the four schools',
          children: [
            SizedBox(
              height: 52,
              child: ListView(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 4, DhikrlyTokens.gutter, 4),
                children: [
                  Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: OptionChip(
                      label: 'All',
                      selected: _school == null && !_savedOnly,
                      onTap: () => setState(() {
                        _school = null;
                        _savedOnly = false;
                      }),
                    ),
                  ),
                  for (final (key, label) in _schools)
                    Padding(
                      padding: const EdgeInsets.only(right: 8),
                      child: OptionChip(
                        label: label,
                        selected: _school == key,
                        onTap: () => setState(() {
                          _school = key;
                          _savedOnly = false;
                        }),
                      ),
                    ),
                  OptionChip(
                    label: 'Saved',
                    selected: _savedOnly,
                    onTap: () => setState(() {
                      _savedOnly = true;
                      _school = null;
                    }),
                  ),
                ],
              ),
            ),
            if (books.isEmpty)
              Padding(
                padding: const EdgeInsets.all(DhikrlyTokens.gutter),
                child: Text('Save a book to find it here.', style: DhikrlyType.body.copyWith(color: c.ink2)),
              ),
            for (final b in books)
              RowTile(
                title: b.titleEnglish,
                sub: '${b.author}, d. ${b.deathYearAH} AH. ${b.madhhab}, ${b.level}',
                trailing: saved.contains(b.id) ? StateTile(state: TileState.done, size: 20) : null,
                semanticLabel: '${b.titleEnglish} by ${b.author}${saved.contains(b.id) ? ', saved' : ''}',
                onTap: () => showModalBottomSheet<void>(
                  context: context,
                  isScrollControlled: true,
                  showDragHandle: true,
                  backgroundColor: c.bg,
                  builder: (_) => _BookSheet(book: b, saved: saved.contains(b.id), onSave: () => _toggle(b.id)),
                ),
              ),
          ],
        );
      },
    );
  }
}

class _BookSheet extends StatefulWidget {
  const _BookSheet({required this.book, required this.saved, required this.onSave});

  final FiqhBook book;
  final bool saved;
  final VoidCallback onSave;

  @override
  State<_BookSheet> createState() => _BookSheetState();
}

class _BookSheetState extends State<_BookSheet> {
  late bool _saved = widget.saved;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final b = widget.book;
    return DraggableScrollableSheet(
      expand: false,
      initialChildSize: 0.8,
      maxChildSize: 0.95,
      builder: (context, scroll) {
        Widget pad(Widget w) => Padding(
          padding: const EdgeInsets.symmetric(horizontal: DhikrlyTokens.gutter),
          child: w,
        );
        return ListView(
          controller: scroll,
          padding: const EdgeInsets.only(bottom: 32),
          children: [
            pad(
              Semantics(
                header: true,
                child: Text(b.titleEnglish, style: DhikrlyType.title.copyWith(color: c.ink, fontSize: 22)),
              ),
            ),
            pad(
              Text(
                b.titleArabic,
                textDirection: TextDirection.rtl,
                style: DhikrlyType.quran.copyWith(color: c.ink2, fontSize: 20, height: 1.6),
              ),
            ),
            pad(
              Text(
                '${b.author}, died ${b.deathYearAH} AH (${b.deathYearCE} CE)',
                style: DhikrlyType.small.copyWith(color: c.ink2),
              ),
            ),
            const SizedBox(height: 14),
            pad(Text(b.description, style: DhikrlyType.body.copyWith(color: c.ink, fontSize: 15, height: 1.55))),
            const SizedBox(height: 10),
            pad(Text(b.whyEssential, style: DhikrlyType.body.copyWith(color: c.ink2, fontSize: 14.5, height: 1.5))),
            if (b.englishTranslation != null) ...[
              const SizedBox(height: 10),
              pad(
                Text(
                  'In English: ${b.englishTranslation}${b.translator != null ? ', translated by ${b.translator}' : ''}.',
                  style: DhikrlyType.small.copyWith(color: c.ink2),
                ),
              ),
            ],
            const SectionHead('Topics'),
            pad(Text(b.topics.join(', '), style: DhikrlyType.small.copyWith(color: c.ink2, fontSize: 14))),
            const SizedBox(height: 18),
            pad(
              BlockButton(
                label: _saved ? 'Saved' : 'Save book',
                kind: _saved ? ButtonKind.secondary : ButtonKind.primary,
                onPressed: () {
                  widget.onSave();
                  setState(() => _saved = !_saved);
                },
              ),
            ),
            const SectionHead('Where to buy'),
            for (final l in b.buyLinks)
              RowTile(
                title: l.storeName,
                sub: l.region,
                onTap: () => launchUrl(Uri.parse(l.url), mode: LaunchMode.externalApplication),
              ),
          ],
        );
      },
    );
  }
}
