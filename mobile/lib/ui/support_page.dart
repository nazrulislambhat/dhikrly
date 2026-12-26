import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../core/config.dart';
import '../theme/app_theme.dart';
import '../theme/tokens.dart';
import 'widgets.dart';

// The website's Support Dhikrly page (app/pro/page.tsx), word for word.

const _free = [
  'Prayer times and adhān',
  'Adhkār and the duʿāʾ library, each with its source',
  'The Qur’an with offline audio',
  'Tasbīḥ, qibla and qaḍāʾ',
  'Works offline once installed',
];

const _support = [
  'Keeps every feature free for everyone',
  'Pays for sync across your devices',
  'Pays for Qur’an audio delivery and its mirrors',
  'Keeps Dhikrly free of ads',
  'Funds the native apps',
];

const _work = <(String, bool, String)>[
  (
    'Halal scanner',
    true,
    'Scan a barcode, upload a photo or type an E-number, and see which additives are plant based, which come from '
        'insects or animals, and which to ask the maker about.',
  ),
  (
    'Sync across devices',
    true,
    'Prayers, bookmarks and notes on your phone and your computer, still working offline first.',
  ),
  (
    'Soundscapes and recitation',
    true,
    'Rain, courtyard wind and reciter playback for tahajjud and reading, made on your device.',
  ),
  (
    'Weekly and monthly insights',
    true,
    'Your prayer patterns over weeks and months, without badges or streaks. Worked out on your device.',
  ),
  ('Zakāt calculator', true, 'Niṣāb by silver (595 g) or gold (85 g), across cash, gold, shares and debts.'),
  (
    'Ḥifẓ coach',
    false,
    'Listens as you recite, notes where you hesitate and plans your revision. The audio stays on your device.',
  ),
  ('Family khatm groups', false, 'Share out the juzʾ of a khatm with family and friends, without feeds or chat.'),
];

const _faqs = <(String, String)>[
  (
    'Will prayer or the Qur’an ever go behind a paywall?',
    'No. Prayer times, qibla, the Qur’an, adhkār and tasbīḥ stay free, with no ads.',
  ),
  (
    'Why ask for support at all?',
    'Gifts pay for hosting, sync, Qur’an audio and the time it takes to keep everything correct.',
  ),
  (
    'Can I use Dhikrly without an account?',
    'Yes. Everything works on your device by default. An account only adds sync.',
  ),
  ('How is Dhikrly paid for?', 'By people who choose to give. There are no investors to answer to and no ad networks.'),
];

/// Support Dhikrly: what stays free, what a gift pays for, what's being
/// built. The giving link shows in the copy from GitHub; the Play Store copy
/// leaves it out, as Google Play asks of apps.
class SupportPage extends StatelessWidget {
  const SupportPage({super.key});

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    Widget list(List<String> items) => Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (final i in items)
          Container(
            padding: const EdgeInsets.symmetric(vertical: 11),
            decoration: BoxDecoration(
              border: Border(bottom: BorderSide(color: c.line)),
            ),
            child: Text(i, style: DhikrlyType.body.copyWith(color: c.ink, fontSize: 15.5)),
          ),
      ],
    );
    return SubPage(
      title: 'Support Dhikrly',
      subtitle:
          'Dhikrly is free and stays free. If you can give, your gift pays for what it costs to run, and keeps it free '
          'for people who can’t.',
      children: [
        GreyCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text('Free', style: DhikrlyType.title.copyWith(color: c.ink, fontSize: 24)),
                  ),
                  Text(
                    'For everyone',
                    style: DhikrlyType.body.copyWith(color: c.ink, fontWeight: FontWeight.w600),
                  ),
                ],
              ),
              list(_free),
            ],
          ),
        ),
        const SizedBox(height: 10),
        GreyCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text('Support', style: DhikrlyType.title.copyWith(color: c.ink, fontSize: 24)),
                  ),
                  Text(
                    'Any amount',
                    style: DhikrlyType.body.copyWith(color: c.tint, fontWeight: FontWeight.w600),
                  ),
                ],
              ),
              list(_support),
              if (Config.selfUpdate) ...[
                const SizedBox(height: 16),
                BlockButton(
                  label: 'Give',
                  onPressed: () => launchUrl(
                    Uri.parse('https://buymeacoffee.com/nazrulislambhat'),
                    mode: LaunchMode.externalApplication,
                  ),
                ),
              ],
            ],
          ),
        ),
        const SectionHead('What support pays for'),
        for (final (title, live, body) in _work)
          RowTile(title: title, sub: body, detail: live ? 'Live' : 'Being built', emphasis: live),
        const SectionHead('Questions'),
        for (final (q, a) in _faqs)
          Padding(
            padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 8, DhikrlyTokens.gutter, 8),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  q,
                  style: DhikrlyType.body.copyWith(color: c.ink, fontWeight: FontWeight.w600),
                ),
                const SizedBox(height: 4),
                Text(a, style: DhikrlyType.body.copyWith(color: c.ink2, fontSize: 15)),
              ],
            ),
          ),
      ],
    );
  }
}
