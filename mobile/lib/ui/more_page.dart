import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:dhikrly_core/sync.dart';
import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../services/feedback.dart';
import '../auth/session.dart';
import '../auth/sign_in_page.dart';
import '../core/config.dart';
import '../data/app_storage.dart';
import '../data/today_model.dart';
import '../services/phone.dart';
import '../services/problems.dart';
import '../services/updater.dart';

import '../theme/app_theme.dart';
import '../theme/appearance.dart';
import '../theme/tokens.dart';
import 'books_page.dart';
import 'dhikrly_icon.dart';
import 'downloads_page.dart';
import 'insights_page.dart';
import 'jumuah_page.dart';
import 'profile_page.dart';
import 'quran_reader_page.dart';
import 'quran_settings_page.dart';
import 'settings_group.dart';
import 'support_page.dart';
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
    final t = today;
    return ListenableBuilder(
      listenable: Listenable.merge([appearance, if (s != null) s, ?t, ?t?.reminders, ?updater]),
      builder: (context, _) => SafeArea(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(0, 0, 0, 120),
          children: [
            const TopBar(title: 'More'),
            if (t != null) ..._tools(context, t),
            Padding(
              padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 40, DhikrlyTokens.gutter, 0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Semantics(
                    header: true,
                    child: Text('Settings', style: DhikrlyType.title.copyWith(color: c.ink)),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    'Kept on this phone, and synced when you sign in',
                    style: DhikrlyType.small.copyWith(color: c.ink2),
                  ),
                ],
              ),
            ),
            if (s != null) ...[const SizedBox(height: 20), _Account(session: s, storage: today?.storage)],
            if (t != null) ..._prayerAndReminders(context, t),
            SettingsGroup(
              label: 'Look and feel',
              children: [
                Padding(
                  padding: const EdgeInsets.fromLTRB(20, 14, 16, 16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Text('Theme', style: DhikrlyType.body.copyWith(color: c.ink, fontSize: 17)),
                      const SizedBox(height: 12),
                      Segmented<AppearanceMode>(
                        choices: const [
                          (AppearanceMode.light, 'Light'),
                          (AppearanceMode.dark, 'Dark'),
                          (AppearanceMode.system, 'Device'),
                        ],
                        value: appearance.mode,
                        onChanged: appearance.setMode,
                      ),
                    ],
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(20, 14, 16, 16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Text('Colour', style: DhikrlyType.body.copyWith(color: c.ink, fontSize: 17)),
                      const SizedBox(height: 12),
                      _AccentChoices(appearance: appearance),
                    ],
                  ),
                ),
                ..._touchRows(),
              ],
            ),
            SettingsGroup(
              label: 'Offline and about',
              children: [
                if (today case final t?)
                  SettingsRow(
                    title: 'Qur’an settings',
                    sub: 'Reciter, text size, translation',
                    action: 'Open',
                    onTap: () =>
                        Navigator.of(context)
                            .push(MaterialPageRoute<void>(builder: (_) => QuranSettingsPage(storage: t.storage))),
                  ),
                SettingsRow(
                  title: 'Offline Qur’an',
                  sub: 'Download the recitation to this phone',
                  action: 'Open',
                  onTap: () =>
                      Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => const DownloadsPage())),
                ),
                SettingsRow(title: 'What’s new', action: 'Open', onTap: () => showWhatsNew(context)),
                if (updater case final u?)
                  SettingsRow(title: 'Check for updates', action: 'Check', onTap: () => _checkUpdates(context, u)),
                SettingsRow(
                  title: 'Support Dhikrly',
                  sub: 'Free for everyone, kept going by gifts',
                  action: 'Open',
                  onTap: () => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => const SupportPage())),
                ),
                const SettingsRow(title: 'Report a problem', action: 'Write', onTap: Problems.report),
                SettingsRow(
                  title: 'Version',
                  value: '${Config.version}${Config.build > 0 ? ' (build ${Config.build})' : ''}',
                ),
              ],
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter + 6, 28, DhikrlyTokens.gutter, 0),
              child: Align(
                alignment: Alignment.centerLeft,
                child: DhikrlyLogo(size: 22, color: c.ink3),
              ),
            ),
          ],
        ),
      ),
    );
  }

  /// Prayer: where, how it's worked out and the chimes. Reminders: the morning
  /// and evening adhkār, with the full page one tap away.
  List<Widget> _prayerAndReminders(BuildContext context, TodayModel t) {
    void open(Widget page) => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => page));
    final r = t.reminders;
    Future<void> turnOn(VoidCallback change) async {
      if (!r.allowed && !await r.askPermission()) await Phone.openSettings();
      change();
    }

    final on = t.alerts.on;
    final friday = t.isFridayNow;
    final chimes = on.isEmpty
        ? 'Off'
        : on.length == PrayerName.values.length
        ? (t.extra.chimeBefore == 0 ? 'All five, at the start time' : 'All five, ${t.extra.chimeBefore} minutes before')
        : [
            for (final p in PrayerName.values)
              if (on.contains(p)) prayerLabel(p, friday: friday),
          ].join(', ');
    final place = [t.location.city, t.location.country].where((x) => x.isNotEmpty).join(', ');
    final a = t.adhkar;
    String clock(String hhmm) {
      final parts = hhmm.split(':');
      return formatClock(DateTime(2000, 1, 1, int.parse(parts[0]), int.parse(parts[1])));
    }

    Future<void> pickTime(String current, ValueChanged<String> set) async {
      final parts = current.split(':');
      final picked = await showTimePicker(
        context: context,
        initialTime: TimeOfDay(hour: int.parse(parts[0]), minute: int.parse(parts[1])),
      );
      if (picked == null) return;
      set('${picked.hour.toString().padLeft(2, '0')}:${picked.minute.toString().padLeft(2, '0')}');
    }

    return [
      SettingsGroup(
        label: 'Prayer',
        children: [
          SettingsRow(
            title: 'Location',
            sub: place.isEmpty ? 'Not set yet' : place,
            action: 'Change',
            onTap: () => open(PrayerSettingsPage(model: t)),
          ),
          SettingsRow(
            title: 'Calculation',
            sub: '${t.settings.method.label}, ${t.settings.asrMethod == AsrMethod.hanafi ? 'Ḥanafī' : 'Standard'} Asr',
            action: 'Change',
            onTap: () => open(PrayerSettingsPage(model: t)),
          ),
          SettingsRow(
            title: 'Prayer chimes',
            sub: chimes,
            semanticLabel: 'Prayer chimes, $chimes',
            onTap: () => open(RemindersPage(model: t)),
            trailing: Toggle(
              value: on.isNotEmpty,
              onChanged: (v) => v
                  ? turnOn(() {
                      for (final p in PrayerName.values) {
                        t.setPrayerAlert(p, true);
                      }
                    })
                  : () {
                      for (final p in PrayerName.values) {
                        t.setPrayerAlert(p, false);
                      }
                    }(),
            ),
          ),
        ],
      ),
      SettingsGroup(
        label: 'Reminders',
        note: r.allowed ? null : 'Android is blocking notifications from Dhikrly. Turn a reminder on to allow them.',
        children: [
          SettingsRow(
            title: 'Morning adhkār',
            sub: clock(a.morningTime),
            semanticLabel: 'Morning adhkār at ${clock(a.morningTime)}, ${a.morningEnabled ? 'on' : 'off'}',
            onTap: () => pickTime(a.morningTime, (v) => t.setAdhkarReminders(morningTime: v)),
            trailing: Toggle(
              value: a.morningEnabled,
              onChanged: (v) => v
                  ? turnOn(() => t.setAdhkarReminders(morningEnabled: true))
                  : t.setAdhkarReminders(morningEnabled: false),
            ),
          ),
          SettingsRow(
            title: 'Evening adhkār',
            sub: clock(a.eveningTime),
            semanticLabel: 'Evening adhkār at ${clock(a.eveningTime)}, ${a.eveningEnabled ? 'on' : 'off'}',
            onTap: () => pickTime(a.eveningTime, (v) => t.setAdhkarReminders(eveningTime: v)),
            trailing: Toggle(
              value: a.eveningEnabled,
              onChanged: (v) => v
                  ? turnOn(() => t.setAdhkarReminders(eveningEnabled: true))
                  : t.setAdhkarReminders(eveningEnabled: false),
            ),
          ),
          SettingsRow(
            title: 'More reminders',
            sub: 'Each prayer, al-Kahf, tahajjud, suhoor and iftar',
            action: 'Open',
            onTap: () => open(RemindersPage(model: t)),
          ),
        ],
      ),
    ];
  }

  List<Widget> _touchRows() => const [_TouchRow(sound: false), _TouchRow(sound: true)];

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
    final tools = <(DhikrlyIconName, String, String, VoidCallback)>[
      (DhikrlyIconName.qibla, 'Qibla', 'The direction of the Kaaba', () => open(QiblaPage(model: t))),
      (DhikrlyIconName.masjid, 'Masjids', 'Near you, on a map', () => open(MasjidsPage(model: t))),
      (DhikrlyIconName.halal, 'Halal check', 'A barcode or ingredients', () => open(const HalalPage())),
      (
        DhikrlyIconName.names,
        'The 99 Names',
        'Learn the names of Allah',
        () => open(NamesPage(storage: t.storage, applied: applied)),
      ),
      (
        DhikrlyIconName.fast,
        'Sunnah',
        'Practices with their hadith',
        () => open(SunnahPage(storage: t.storage, applied: applied)),
      ),
      (
        DhikrlyIconName.crescent,
        'Ramadan',
        'Suhoor, iftar and your fasts',
        () => open(RamadanPage(model: t, applied: applied)),
      ),
      (
        DhikrlyIconName.kahf,
        'Jumuʿah',
        'The sunnahs of Friday',
        () => open(
          JumuahPage(
            storage: t.storage,
            applied: applied,
            onReadKahf: () => open(QuranReaderPage(storage: t.storage, surah: 18)),
          ),
        ),
      ),
      (
        DhikrlyIconName.insights,
        'Insights',
        'Milestones and progress',
        () => open(InsightsPage(storage: t.storage, applied: applied)),
      ),
      (DhikrlyIconName.zakat, 'Zakāt', 'Your wealth and the nisāb', () => open(ZakatPage(storage: t.storage))),
      (DhikrlyIconName.kaaba, 'ʿUmrah', 'The steps and their duʿāʾ', () => open(UmrahPage(storage: t.storage))),
      (
        DhikrlyIconName.library,
        'Books',
        'Fiqh of the four schools',
        () => open(BooksPage(storage: t.storage, applied: applied)),
      ),
      (
        DhikrlyIconName.qada,
        'Qaḍāʾ',
        left > 0 ? '$left prayers to make up' : 'Prayers to make up',
        () => open(QadaPage(model: t)),
      ),
    ];
    return [
      const SectionHead('Tools'),
      Padding(
        padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 8, DhikrlyTokens.gutter, 0),
        child: Column(
          children: [
            for (var i = 0; i < tools.length; i += 2)
              Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: IntrinsicHeight(
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Expanded(child: _ToolTile(tool: tools[i])),
                      const SizedBox(width: 10),
                      Expanded(child: i + 1 < tools.length ? _ToolTile(tool: tools[i + 1]) : const SizedBox()),
                    ],
                  ),
                ),
              ),
          ],
        ),
      ),
    ];
  }
}

/// A tool as a grey tile, as on Today: its icon, its name and a line on what it does.
class _ToolTile extends StatelessWidget {
  const _ToolTile({required this.tool});

  final (DhikrlyIconName, String, String, VoidCallback) tool;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final (icon, label, line, onTap) = tool;
    return Semantics(
      button: true,
      label: '$label, $line',
      excludeSemantics: true,
      child: Material(
        color: c.alt,
        borderRadius: BorderRadius.circular(DhikrlyTokens.radiusCard),
        child: InkWell(
          borderRadius: BorderRadius.circular(DhikrlyTokens.radiusCard),
          onTap: withTap(onTap),
          enableFeedback: false,
          child: ConstrainedBox(
            constraints: const BoxConstraints(minHeight: 112),
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 14, 14, 14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  ToolIcon(icon, size: 36, background: c.bg, color: c.tint),
                  const Spacer(),
                  const SizedBox(height: 12),
                  Text(
                    label,
                    style: DhikrlyType.body.copyWith(color: c.ink, fontWeight: FontWeight.w600),
                  ),
                  const SizedBox(height: 2),
                  Text(line, maxLines: 2, style: DhikrlyType.small.copyWith(color: c.ink2, fontSize: 13)),
                ],
              ),
            ),
          ),
        ),
      ),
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
  const _Account({required this.session, this.storage});

  final AppSession session;
  final AppStorage? storage;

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
    void signIn() => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => SignInPage(session: session)));
    if (user == null) {
      return SettingsGroup(
        children: [
          SettingsRow(
            title: 'Sync with dhikrly.com',
            sub: 'Keep prayers, adhkār and settings the same everywhere',
            action: 'Sign in',
            onTap: signIn,
          ),
        ],
      );
    }
    final meta = user.userMetadata ?? const {};
    final name = (meta['full_name'] ?? meta['name'] ?? '').toString().trim();
    final title = name.isNotEmpty ? name : (user.email ?? 'Signed in');
    return SettingsGroup(
      children: [
        Semantics(
          liveRegion: true,
          child: SettingsRow(
            leading: storage == null
                ? _Initial(letter: title.characters.first.toUpperCase(), color: c)
                : ProfileAvatar(storage: storage!, session: session, fallback: title.characters.first.toUpperCase()),
            title: title,
            sub: name.isNotEmpty && user.email != null ? '${user.email}\n$status' : status,
            action: 'Sync now',
            onTap: session.syncNow,
          ),
        ),
        if (storage case final st?)
          SettingsRow(
            title: 'Profile',
            sub: 'Picture, name, niyyah, madhhab, goals and clock',
            action: 'Open',
            onTap: () => Navigator.of(context).push(
              MaterialPageRoute<void>(
                builder: (_) => ProfilePage(storage: st, session: session),
              ),
            ),
          ),
        SettingsRow(title: 'Sign out', action: 'Sign out', onTap: session.signOut),
        SettingsRow(
          title: 'Delete account',
          sub: 'Removes your account and everything synced, on dhikrly.com',
          action: 'Open',
          onTap: () => launchUrl(Uri.parse('https://app.dhikrly.com/settings'), mode: LaunchMode.externalApplication),
        ),
      ],
    );
  }
}

/// The account's first letter on a tint square.
class _Initial extends StatelessWidget {
  const _Initial({required this.letter, required this.color});

  final String letter;
  final DhikrlyPalette color;

  @override
  Widget build(BuildContext context) => Container(
    width: 48,
    height: 48,
    alignment: Alignment.center,
    decoration: BoxDecoration(color: color.tint, borderRadius: BorderRadius.circular(DhikrlyTokens.radiusButton)),
    child: Text(
      letter,
      style: TextStyle(color: color.onTint, fontSize: 20, fontWeight: FontWeight.w700),
    ),
  );
}

/// Haptics or the touch click, both off until turned on here.
class _TouchRow extends StatefulWidget {
  const _TouchRow({required this.sound});

  final bool sound;

  @override
  State<_TouchRow> createState() => _TouchRowState();
}

class _TouchRowState extends State<_TouchRow> {
  @override
  Widget build(BuildContext context) {
    final sound = widget.sound;
    final on = sound ? AppFeedback.sound : AppFeedback.haptics;
    final title = sound ? 'Touch sound' : 'Haptics';
    return SettingsRow(
      title: title,
      sub: sound ? 'A soft click when you tap' : 'A light buzz when you tap and count',
      semanticLabel: '$title, ${on ? 'on' : 'off'}',
      trailing: Toggle(
        value: on,
        onChanged: (v) async {
          await (sound ? AppFeedback.setSound(v) : AppFeedback.setHaptics(v));
          if (mounted) setState(() {});
        },
      ),
    );
  }
}
