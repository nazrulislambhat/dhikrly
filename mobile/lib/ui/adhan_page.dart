import 'dart:async';

import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../data/today_model.dart';
import '../services/adhan.dart';
import '../services/phone.dart';
import '../theme/app_theme.dart';
import 'settings_group.dart';
import 'widgets.dart';

/// The adhān: the voice for each prayer, Fajr's own, full or short, a test,
/// and whether Android could silence it. Every voice comes from an openly
/// licensed recording, credited at the bottom.
class AdhanPage extends StatefulWidget {
  const AdhanPage({super.key, required this.model});

  final TodayModel model;

  @override
  State<AdhanPage> createState() => _AdhanPageState();
}

class _AdhanPageState extends State<AdhanPage> with WidgetsBindingObserver {
  final _files = AdhanFiles.instance;
  Map<Object?, Object?>? _status;
  String? _playing;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    unawaited(_check());
    final a = widget.model.adhan;
    if (a.on) {
      unawaited(_files.fetch(adhanVoice(a.voice)!));
      unawaited(_files.fetch(adhanVoice(a.fajr)!));
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    if (_playing != null) _files.stop();
    super.dispose();
  }

  // Back from Android's settings: look again.
  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) unawaited(_check());
  }

  Future<void> _check() async {
    final s = await Phone.adhanStatus();
    if (mounted) setState(() => _status = s);
  }

  void _choose(AdhanVoice v) {
    final a = widget.model.adhan;
    widget.model.setAdhan(v.kind == AdhanKind.fajr ? a.copyWith(fajr: v.id) : a.copyWith(voice: v.id));
    unawaited(_files.fetch(v));
  }

  void _play(AdhanVoice v, {bool short = false}) {
    final key = '${v.id}$short';
    if (_playing == key) {
      _files.stop();
      setState(() => _playing = null);
      return;
    }
    _files.play(v, short: short);
    setState(() => _playing = key);
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: Listenable.merge([widget.model, _files]),
      builder: (context, _) {
        final a = widget.model.adhan;
        final friday = widget.model.isFridayNow;
        final warnings = _warnings();
        return SubPage(
          title: 'Adhān',
          subtitle: 'Plays in full when a prayer begins',
          children: [
            SettingsGroup(
              children: [
                SettingsRow(
                  title: 'Adhān at prayer times',
                  sub: a.on ? null : 'The chime plays instead',
                  trailing: Toggle(value: a.on, onChanged: (v) => _turn(v)),
                ),
              ],
            ),
            if (a.on && widget.model.alerts.on.isEmpty)
              const _Card(text: 'No prayer is chosen yet. Turn on the prayers you want the adhān for in Reminders.'),
            for (final w in warnings) w,
            SettingsGroup(
              label: 'Voice',
              children: [
                for (final v in adhanVoices.where((v) => v.kind == AdhanKind.regular))
                  _VoiceRow(voice: v, chosen: a.voice == v.id, playing: _playing == '${v.id}false', page: this),
              ],
            ),
            SettingsGroup(
              label: 'Fajr',
              note: 'Fajr has its own adhān, with \u2067«الصلاة خير من النوم»\u2069, prayer is better than sleep.',
              children: [
                for (final v in adhanVoices.where((v) => v.kind == AdhanKind.fajr))
                  _VoiceRow(voice: v, chosen: a.fajr == v.id, playing: _playing == '${v.id}false', page: this),
              ],
            ),
            SettingsGroup(
              label: 'Full or short',
              note: 'Short is the opening \u2067«الله أكبر، الله أكبر»\u2069. Fajr always plays in full.',
              children: [
                for (final p in [PrayerName.dhuhr, PrayerName.asr, PrayerName.maghrib, PrayerName.isha])
                  SettingsRow(
                    title: prayerLabel(p, friday: friday),
                    value: a.short.contains(p) ? 'Short' : 'Full',
                    trailing: Toggle(
                      value: !a.short.contains(p),
                      onChanged: (full) => widget.model.setAdhan(
                        a.copyWith(short: full ? (a.short.toSet()..remove(p)) : {...a.short, p}),
                      ),
                    ),
                  ),
                SettingsRow(
                  title: 'Hear the short one',
                  action: _playing == '${a.voice}true' ? 'Stop' : 'Play',
                  onTap: _files.has(adhanVoice(a.voice)!) ? () => _play(adhanVoice(a.voice)!, short: true) : null,
                ),
              ],
            ),
            const SizedBox(height: 8),
            Text(
              'To stop an adhān, tap Stop on its notification or swipe it away.',
              style: DhikrlyType.small.copyWith(color: context.colors.ink2),
            ),
            SettingsGroup(
              label: 'Recordings',
              note: 'Every adhān here is openly licensed, and was trimmed and made evenly loud for the app.',
              children: [
                for (final v in adhanVoices)
                  SettingsRow(
                    title: v.kind == AdhanKind.fajr ? '${v.name}, Fajr' : v.name,
                    sub: '${v.credit}. ${v.licence}.',
                    onTap: () => launchUrl(Uri.parse(v.source), mode: LaunchMode.externalApplication),
                    action: 'Source',
                  ),
              ],
            ),
          ],
        );
      },
    );
  }

  Future<void> _turn(bool on) async {
    final a = widget.model.adhan;
    widget.model.setAdhan(a.copyWith(on: on));
    if (on) {
      unawaited(_files.fetch(adhanVoice(a.voice)!));
      unawaited(_files.fetch(adhanVoice(a.fajr)!));
      await _check();
    }
  }

  /// What could keep the adhān from playing on time, each with the way to fix it.
  List<Widget> _warnings() {
    final s = _status;
    if (s == null || !widget.model.adhan.on) return const [];
    final out = <Widget>[];
    if (s['exact'] == false) {
      out.add(
        _Card(
          text: 'Android may play the adhān a few minutes late. Allow alarms for Dhikrly to have it on the minute.',
          action: 'Allow alarms',
          onPressed: Phone.openExactAlarmSettings,
        ),
      );
    }
    if (s['unrestricted'] == false) {
      final maker = '${s['maker'] ?? ''}';
      final extra = switch (maker) {
        'xiaomi' ||
        'redmi' ||
        'poco' => ' On Xiaomi phones, also turn on Autostart for Dhikrly and set Battery saver to No restrictions.',
        'samsung' => ' On Samsung phones, also take Dhikrly off Sleeping apps in Battery settings.',
        'oppo' ||
        'realme' ||
        'oneplus' => ' On this phone, also allow Dhikrly to run in the background and to start on its own.',
        'vivo' || 'iqoo' => ' On vivo phones, also allow High background power use and Autostart.',
        'huawei' || 'honor' => ' On this phone, also set Dhikrly to Manage manually in App launch.',
        _ => '',
      };
      out.add(
        _Card(
          text: 'Battery saving can silence the adhān while the phone sleeps. Set Dhikrly to Unrestricted.$extra',
          action: 'Open battery settings',
          onPressed: Phone.openBatterySettings,
        ),
      );
    }
    if (s['alarmVolume'] == 0) {
      out.add(
        const _Card(
          text: 'The alarm volume is off, so the adhān will be silent. Turn up Alarm volume in Sound settings.',
        ),
      );
    }
    return out;
  }
}

class _VoiceRow extends StatelessWidget {
  const _VoiceRow({required this.voice, required this.chosen, required this.playing, required this.page});

  final AdhanVoice voice;
  final bool chosen;
  final bool playing;
  final _AdhanPageState page;

  @override
  Widget build(BuildContext context) {
    final files = AdhanFiles.instance;
    final p = files.progress[voice.id];
    final has = files.has(voice);
    final sub = p != null
        ? 'Downloading, ${(p * 100).round()}%'
        : files.failed.contains(voice.id)
        ? 'Couldn’t download. Tap to try again'
        : has
        ? voice.about
        : '${voice.about}. ${voice.megabytes.toStringAsFixed(1)} MB to download';
    return SettingsRow(
      title: voice.name,
      sub: sub,
      leading: StateTile(state: chosen ? TileState.done : TileState.later, size: 22),
      action: chosen && has ? (playing ? 'Stop' : 'Play') : null,
      onTap: () {
        if (!chosen || !has) {
          page._choose(voice);
        } else {
          page._play(voice);
        }
      },
      semanticLabel: '${voice.name}, ${chosen ? 'chosen' : 'not chosen'}. $sub',
    );
  }
}

class _Card extends StatelessWidget {
  const _Card({required this.text, this.action, this.onPressed});

  final String text;
  final String? action;
  final Future<void> Function()? onPressed;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Padding(
      padding: const EdgeInsets.only(top: 8),
      child: GreyCard(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(text, style: DhikrlyType.body.copyWith(color: c.ink, fontSize: 15)),
            if (action != null) ...[const SizedBox(height: 14), BlockButton(label: action!, onPressed: onPressed)],
          ],
        ),
      ),
    );
  }
}
