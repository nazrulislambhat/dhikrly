import 'package:flutter/material.dart';

import '../data/app_storage.dart';
import '../services/quran_offline.dart';
import '../services/quran_text.dart';
import '../theme/app_theme.dart';
import '../theme/tokens.dart';
import 'downloads_page.dart';
import 'settings_group.dart';
import 'widgets.dart';

/// The reader's settings: the reciter (offline downloads follow it), the size
/// of the Arabic and the translation, and what shows under each verse. Shared
/// with the website's reader through the account.
class QuranSettingsPage extends StatefulWidget {
  const QuranSettingsPage({super.key, required this.storage});

  final AppStorage storage;

  @override
  State<QuranSettingsPage> createState() => _QuranSettingsPageState();
}

class _QuranSettingsPageState extends State<QuranSettingsPage> {
  late String _reciter = chosenReciter(widget.storage);
  late QuranPrefs _p = QuranPrefs.load(widget.storage);

  void _save(Map<String, Object?> fields) {
    QuranPrefs.save(widget.storage, fields);
    setState(() => _p = QuranPrefs.current.value);
  }

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final off = QuranOffline.instance;
    return Scaffold(
      backgroundColor: c.bg,
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.only(bottom: 40),
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(8, 4, DhikrlyTokens.gutter, 0),
              child: Align(
                alignment: Alignment.centerLeft,
                child: QuietButton(label: 'Back', onPressed: () => Navigator.of(context).maybePop()),
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 4, DhikrlyTokens.gutter, 0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Semantics(
                    header: true,
                    child: Text('Qur’an settings', style: DhikrlyType.title.copyWith(color: c.ink)),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    'The same in the reader here and on dhikrly.com when you’re signed in',
                    style: DhikrlyType.small.copyWith(color: c.ink2),
                  ),
                ],
              ),
            ),
            // A preview of the choices, so the sizes can be judged.
            Container(
              margin: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 20, DhikrlyTokens.gutter, 0),
              padding: const EdgeInsets.fromLTRB(18, 16, 18, 18),
              decoration: BoxDecoration(
                border: Border.all(color: c.line),
                borderRadius: BorderRadius.circular(DhikrlyTokens.radiusCard),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(
                    'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ',
                    textDirection: TextDirection.rtl,
                    textAlign: TextAlign.right,
                    locale: const Locale('ar'),
                    style: DhikrlyType.quran.copyWith(color: c.ink, fontSize: _p.arabicPhone, height: 2),
                  ),
                  if (_p.showTransliteration)
                    Text(
                      'Bismillāhir-raḥmānir-raḥīm',
                      style: DhikrlyType.small.copyWith(color: c.ink2, fontSize: _p.translationSize - 1.5),
                    ),
                  if (_p.showTranslation) ...[
                    const SizedBox(height: 6),
                    Text(
                      'In the name of Allah, the Entirely Merciful, the Especially Merciful.',
                      style: DhikrlyType.body.copyWith(color: c.ink, fontSize: _p.translationSize + 0.5, height: 1.55),
                    ),
                  ],
                  const SizedBox(height: 8),
                  Text(
                    'Al-Fātiḥah 1:1, Saheeh International',
                    style: DhikrlyType.small.copyWith(color: c.ink3, fontSize: 12.5),
                  ),
                ],
              ),
            ),
            SettingsGroup(
              label: 'Text',
              children: [
                _Sizes(
                  title: 'Arabic size',
                  sizes: QuranPrefs.arabicSizes,
                  value: _p.arabicSize,
                  onChanged: (v) => _save({'arabicFontSize': v.round()}),
                ),
                _Sizes(
                  title: 'Translation size',
                  sizes: QuranPrefs.translationSizes,
                  value: _p.translationSize,
                  onChanged: (v) => _save({'translationFontSize': v.round()}),
                ),
                SettingsRow(
                  title: 'Translation',
                  sub: 'Saheeh International, under each verse',
                  semanticLabel: 'Translation, ${_p.showTranslation ? 'on' : 'off'}',
                  trailing: Toggle(value: _p.showTranslation, onChanged: (v) => _save({'showTranslation': v})),
                ),
                SettingsRow(
                  title: 'Transliteration',
                  sub: 'The Arabic in Latin letters',
                  semanticLabel: 'Transliteration, ${_p.showTransliteration ? 'on' : 'off'}',
                  trailing: Toggle(value: _p.showTransliteration, onChanged: (v) => _save({'showTransliteration': v})),
                ),
              ],
            ),
            SettingsGroup(
              label: 'Reciter',
              note: 'Offline downloads are for the reciter chosen here. Each reciter is downloaded on its own.',
              children: [
                for (final r in quranReciters)
                  SettingsRow(
                    title: r.name,
                    leading: StateTile(state: r.id == _reciter ? TileState.done : TileState.later, size: 22),
                    semanticLabel: '${r.name}${r.id == _reciter ? ', chosen' : ''}',
                    onTap: () {
                      chooseReciter(widget.storage, r.id);
                      setState(() => _reciter = r.id);
                    },
                  ),
              ],
            ),
            SettingsGroup(
              label: 'Offline',
              children: [
                ListenableBuilder(
                  listenable: off,
                  builder: (context, _) => SettingsRow(
                    title: 'Offline downloads',
                    sub: off.savedVerses == 0
                        ? 'Nothing downloaded for ${reciterName(off.reciter)} yet'
                        : '${off.savedVerses} of 6,236 verses for ${reciterName(off.reciter)}',
                    action: 'Open',
                    onTap: () =>
                        Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => const DownloadsPage())),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

/// A size as a row of choices, the chosen one in tint.
class _Sizes extends StatelessWidget {
  const _Sizes({required this.title, required this.sizes, required this.value, required this.onChanged});

  final String title;
  final List<double> sizes;
  final double value;
  final ValueChanged<double> onChanged;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final nearest = sizes.reduce((a, b) => (a - value).abs() <= (b - value).abs() ? a : b);
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 14, 16, 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(title, style: DhikrlyType.body.copyWith(color: c.ink, fontSize: 17)),
          const SizedBox(height: 12),
          Segmented<double>(
            choices: [for (final s in sizes) (s, '${s.round()}')],
            value: nearest,
            onChanged: onChanged,
          ),
        ],
      ),
    );
  }
}
