import 'package:dhikrly_core/sync.dart';
import 'package:flutter/material.dart';

import '../services/feedback.dart';
import '../auth/session.dart';
import '../auth/sign_in_page.dart';
import '../core/config.dart';
import '../data/today_model.dart';
import '../services/problems.dart';
import '../services/updater.dart';

import '../theme/app_theme.dart';
import '../theme/appearance.dart';
import '../theme/tokens.dart';
import 'books_page.dart';
import 'downloads_page.dart';
import 'ramadan_page.dart';
import 'umrah_page.dart';
import 'zakat_page.dart';
import 'halal_page.dart';
import 'dhikrly_mark.dart';
import 'masjids_page.dart';
import 'names_page.dart';
import 'prayer_settings_page.dart';
import 'qada_page.dart';
import 'qibla_page.dart';
import 'reminders_page.dart';
import 'sunnah_page.dart';
import 'update_sheet.dart';
import 'widgets.dart';

/// More: the tools that aren't tabs, then settings: account, prayer times,
/// reminders and appearance. Theme and colour are stored as on the website, so
/// they sync with it.
class MorePage extends StatelessWidget {
  const MorePage({super.key, required this.appearance, this.session, this.today, this.updater});

  final AppearanceController appearance;
  final AppSession? session;
  final TodayModel? today;
  final Updater? updater;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final s = session;
    return ListenableBuilder(
      listenable: Listenable.merge([appearance, if (s != null) s, ?today, ?updater]),
      builder: (context, _) => SafeArea(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(0, 0, 0, 120),
          children: [
            const TopBar(title: 'More'),
            if (today case final t?) ..._tools(context, t),
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 28, 20, 0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  if (s != null) ...[const SizedBox(height: 28), _Account(session: s)],
                  const SizedBox(height: 28),
                  Semantics(
                    header: true,
                    child: Text('Appearance', style: DhikrlyType.title.copyWith(color: c.ink)),
                  ),
                  const SizedBox(height: 20),
                  Text('Theme', style: DhikrlyType.head.copyWith(color: c.ink2)),
                  const SizedBox(height: 10),
                  _ThemeChoices(appearance: appearance),
                  const SizedBox(height: 28),
                  Text('Colour', style: DhikrlyType.head.copyWith(color: c.ink2)),
                  const SizedBox(height: 10),
                  _AccentChoices(appearance: appearance),
                  const SizedBox(height: 40),
                  DhikrlyLogo(size: 22, color: c.ink2),
                  const SizedBox(height: 6),
                  Text(
                    'Dhikrly for Android, version ${Config.version}${Config.build > 0 ? ' (build ${Config.build})' : ''}',
                    style: DhikrlyType.small.copyWith(color: c.ink3),
                  ),
                  Row(
                    children: [
                      QuietButton(
                        label: 'What’s new',
                        padding: EdgeInsets.zero,
                        onPressed: () => showWhatsNew(context),
                      ),
                      if (updater case final u?) ...[
                        const SizedBox(width: 16),
                        QuietButton(label: 'Check for updates', onPressed: () => _checkUpdates(context, u)),
                      ],
                    ],
                  ),
                  Row(
                    children: [
                      QuietButton(label: 'Report a problem', padding: EdgeInsets.zero, onPressed: Problems.report),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _checkUpdates(BuildContext context, Updater u) async {
    final messenger = ScaffoldMessenger.of(context);
    final answered = await u.check(now: true);
    if (!context.mounted) return;
    if (u.available != null) {
      await showUpdate(context, u);
    } else {
      messenger.showSnackBar(
        SnackBar(
          content: Text(answered ? 'You have the newest version.' : 'Couldn’t check just now. Try again later.'),
        ),
      );
    }
  }

  List<Widget> _tools(BuildContext context, TodayModel t) {
    void open(Widget page) => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => page));
    final applied = session?.applied;
    final left = t.qada.remaining;
    return [
      const SectionHead('Tools'),
      RowTile(
        title: 'Qibla',
        sub: 'The direction of the Kaaba',
        onTap: () => open(QiblaPage(model: t)),
      ),
      RowTile(
        title: 'Masjids',
        sub: 'Near you, on a map',
        onTap: () => open(MasjidsPage(model: t)),
      ),
      RowTile(title: 'Halal check', sub: 'Scan a barcode or check ingredients', onTap: () => open(const HalalPage())),
      RowTile(
        title: 'The 99 Names',
        sub: 'Learn the names of Allah',
        onTap: () => open(NamesPage(storage: t.storage, applied: applied)),
      ),
      RowTile(
        title: 'Sunnah',
        sub: 'Practices with their hadith',
        onTap: () => open(SunnahPage(storage: t.storage, applied: applied)),
      ),
      RowTile(
        title: 'Offline',
        sub: 'Save the Qur’an and its recitation to this phone',
        onTap: () => open(const DownloadsPage()),
      ),
      RowTile(
        title: 'Ramadan',
        sub: 'Suhoor and iftar, your fasts and the khatmah',
        onTap: () => open(RamadanPage(model: t, applied: applied)),
      ),
      RowTile(title: 'Zakāt', sub: 'Check your wealth against the nisāb', onTap: () => open(const ZakatPage())),
      RowTile(
        title: 'ʿUmrah',
        sub: 'The steps, their duʿāʾ and a counter',
        onTap: () => open(UmrahPage(storage: t.storage)),
      ),
      RowTile(
        title: 'Books',
        sub: 'Classical fiqh of the four schools',
        onTap: () => open(BooksPage(storage: t.storage, applied: applied)),
      ),
      RowTile(
        title: 'Qaḍāʾ',
        sub: 'Prayers to make up',
        detail: left > 0 ? '$left left' : null,
        onTap: () => open(QadaPage(model: t)),
      ),
      const SectionHead('Settings'),
      RowTile(
        title: 'Prayer times',
        sub: '${t.location.city.isEmpty ? 'Your location' : t.location.city}, ${t.settings.method.label}',
        onTap: () => open(PrayerSettingsPage(model: t)),
      ),
      RowTile(
        title: 'Reminders',
        sub: 'Prayer chimes and adhkār',
        onTap: () => open(RemindersPage(model: t)),
      ),
      const _TouchSettings(),
    ];
  }
}

class _ThemeChoices extends StatelessWidget {
  const _ThemeChoices({required this.appearance});

  final AppearanceController appearance;

  static const _choices = [
    (AppearanceMode.light, 'Light'),
    (AppearanceMode.dark, 'Dark'),
    (AppearanceMode.system, 'Match device'),
  ];

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Row(
      children: [
        for (final (mode, label) in _choices) ...[
          Expanded(
            child: Semantics(
              inMutuallyExclusiveGroup: true,
              checked: appearance.mode == mode,
              button: true,
              label: label,
              excludeSemantics: true,
              child: GestureDetector(
                onTap: withTap(() => appearance.setMode(mode)),
                child: Container(
                  height: 48,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: appearance.mode == mode ? c.tintSoft : c.alt,
                    borderRadius: BorderRadius.circular(DhikrlyTokens.radiusButton),
                    border: Border.all(color: appearance.mode == mode ? c.tint : const Color(0x00000000), width: 2),
                  ),
                  child: Text(
                    label,
                    style: TextStyle(
                      fontSize: 15,
                      fontWeight: FontWeight.w600,
                      color: appearance.mode == mode ? c.tint : c.ink,
                    ),
                  ),
                ),
              ),
            ),
          ),
          if (mode != AppearanceMode.system) const SizedBox(width: 10),
        ],
      ],
    );
  }
}

class _AccentChoices extends StatelessWidget {
  const _AccentChoices({required this.appearance});

  final AppearanceController appearance;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final dark = Theme.of(context).brightness == Brightness.dark;
    return Wrap(
      spacing: 12,
      runSpacing: 12,
      children: [
        for (final a in dhikrlyAccents)
          Semantics(
            inMutuallyExclusiveGroup: true,
            checked: appearance.accentId == a.id,
            button: true,
            label: a.id == defaultAccentId ? '${a.label} (default)' : a.label,
            excludeSemantics: true,
            child: GestureDetector(
              onTap: withTap(() => appearance.setAccent(a.id)),
              child: Container(
                width: 48,
                height: 48,
                padding: const EdgeInsets.all(4),
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  border: Border.all(color: appearance.accentId == a.id ? c.ink : const Color(0x00000000), width: 2.5),
                ),
                child: DecoratedBox(
                  decoration: BoxDecoration(color: dark ? a.dark : a.light, shape: BoxShape.circle),
                ),
              ),
            ),
          ),
      ],
    );
  }
}

/// Signed out: an invitation to sign in. Signed in: who, whether it's synced,
/// and sign out.
class _Account extends StatelessWidget {
  const _Account({required this.session});

  final AppSession session;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final user = session.user;
    final status = switch (session.syncState?.status) {
      SyncStatus.syncing => 'Syncing',
      SyncStatus.offline => 'Offline. Changes are saved on this phone and sync when you’re back online.',
      SyncStatus.error => 'Couldn’t sync just now. Dhikrly will try again.',
      _ => 'Synced with your account',
    };
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(color: c.alt, borderRadius: BorderRadius.circular(DhikrlyTokens.radiusCard)),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Semantics(
            header: true,
            child: Text('Account', style: DhikrlyType.head.copyWith(color: c.ink2)),
          ),
          const SizedBox(height: 8),
          if (user == null) ...[
            Text(
              'Sign in to keep your prayers, adhkār and settings the same here and on dhikrly.com.',
              style: DhikrlyType.body.copyWith(color: c.ink),
            ),
            const SizedBox(height: 14),
            SizedBox(
              height: 48,
              child: FilledButton(
                onPressed: () =>
                    Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => SignInPage(session: session))),
                style: FilledButton.styleFrom(
                  backgroundColor: c.tint,
                  foregroundColor: c.onTint,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(DhikrlyTokens.radiusButton)),
                ),
                child: const Text('Sign in', style: TextStyle(fontWeight: FontWeight.w700)),
              ),
            ),
          ] else ...[
            Text(
              user.email ?? 'Signed in',
              style: DhikrlyType.body.copyWith(color: c.ink, fontWeight: FontWeight.w600),
            ),
            const SizedBox(height: 4),
            Semantics(
              liveRegion: true,
              child: Text(status, style: DhikrlyType.small.copyWith(color: c.ink2)),
            ),
            const SizedBox(height: 10),
            Row(
              children: [
                TextButton(
                  onPressed: session.syncNow,
                  style: TextButton.styleFrom(foregroundColor: c.tint, minimumSize: const Size(44, 44)),
                  child: const Text('Sync now', style: TextStyle(fontWeight: FontWeight.w600)),
                ),
                const SizedBox(width: 8),
                TextButton(
                  onPressed: session.signOut,
                  style: TextButton.styleFrom(foregroundColor: c.ink2, minimumSize: const Size(44, 44)),
                  child: const Text('Sign out', style: TextStyle(fontWeight: FontWeight.w600)),
                ),
              ],
            ),
          ],
        ],
      ),
    );
  }
}

/// Haptics and the touch click, both off until turned on here.
class _TouchSettings extends StatefulWidget {
  const _TouchSettings();

  @override
  State<_TouchSettings> createState() => _TouchSettingsState();
}

class _TouchSettingsState extends State<_TouchSettings> {
  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const SectionHead('Touch'),
        RowTile(
          title: 'Haptics',
          sub: 'A light buzz when you tap and count',
          semanticLabel: 'Haptics, ${AppFeedback.haptics ? 'on' : 'off'}',
          trailing: Toggle(
            value: AppFeedback.haptics,
            onChanged: (v) async {
              await AppFeedback.setHaptics(v);
              if (mounted) setState(() {});
            },
          ),
        ),
        RowTile(
          title: 'Touch sound',
          sub: 'A soft click when you tap',
          semanticLabel: 'Touch sound, ${AppFeedback.sound ? 'on' : 'off'}',
          trailing: Toggle(
            value: AppFeedback.sound,
            onChanged: (v) async {
              await AppFeedback.setSound(v);
              if (mounted) setState(() {});
            },
          ),
        ),
      ],
    );
  }
}
