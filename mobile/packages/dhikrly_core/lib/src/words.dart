/// One word of a verse with its meaning, from Quran.com's word-by-word data
/// (the website's `/api/quran?resource=wbw`). [position] is Quran.com's, the
/// same count the recitation's word timings use.
typedef VerseWord = ({int position, String text, String gloss});

/// The API's answer as each verse's words, without the verse-end mark. The
/// Indo-Pak spelling is used where Quran.com has it, as in the rest of the
/// reader; the Uthmānī one otherwise.
Map<int, List<VerseWord>> chapterWords(Object? body) {
  final out = <int, List<VerseWord>>{};
  if (body is! Map) return out;
  final verses = body['verses'];
  if (verses is! List) return out;
  for (final v in verses) {
    if (v is! Map || v['verse_number'] is! int) continue;
    final words = <VerseWord>[];
    for (final w in (v['words'] is List ? v['words'] as List : const [])) {
      if (w is! Map || w['char_type_name'] == 'end' || w['position'] is! int) continue;
      final indopak = '${w['text_indopak'] ?? ''}'.trim();
      final uthmani = '${w['text_uthmani'] ?? w['text'] ?? ''}'.trim();
      final text = indopak.isNotEmpty ? indopak : uthmani;
      if (text.isEmpty) continue;
      final t = w['translation'];
      words.add((position: w['position'] as int, text: text, gloss: t is Map ? '${t['text'] ?? ''}'.trim() : ''));
    }
    if (words.isNotEmpty) out[v['verse_number'] as int] = words;
  }
  return out;
}
