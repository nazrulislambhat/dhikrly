import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/material.dart';

import '../data/today_model.dart';
import '../services/adhan.dart';
import '../services/phone.dart';
import '../theme/app_theme.dart';
import 'adhan_page.dart';
import 'settings_group.dart';
import 'widgets.dart';

/// A chime when each chosen prayer begins (this phone only), and the morning
/// and evening adhkār reminders, which are the same on every device.
class RemindersPage extends StatelessWidget {
  const RemindersPage({super.key, required this.model});

  final TodayModel model;

  @override
  Widget build(BuildContext context) {
    final r = model.reminders;
    return ListenableBuilder(
      listenable: Listenable.merge([model, r]),
      builder: (context, _) {
        final a = model.adhkar;
        final e = model.extra;
        final sn = model.sunnah;
        Widget chips<T>(List<(T, String)> choices, T value, ValueChanged<T> set) => Padding(
          padding: EdgeInsets.zero,
          child: Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final (v, label) in choices)
                IntrinsicWidth(
                  child: OptionChip(label: label, selected: v == value, onTap: () => set(v)),
                ),
            ],
          ),
        );
        final friday = model.isFridayNow;
        Future<void> turnOn(VoidCallback change) async {
          if (!r.allowed && !await r.askPermission()) await Phone.openSettings();
          change();
        }

        return SubPage(
          title: 'Reminders',
          subtitle: 'Arrive even when Dhikrly is closed',
          children: [
            if (!r.allowed)
              _Notice(
                text: 'Android is blocking notifications from Dhikrly, so no reminder will arrive.',
                action: 'Allow notifications',
                onPressed: () async {
                  if (!await r.askPermission()) await Phone.openSettings();
                },
              )
            else if (!r.exact && (model.alerts.on.isNotEmpty || a.morningEnabled || a.eveningEnabled))
              _Notice(
                text: 'Reminders may come a few minutes late. Allow alarms for Dhikrly to have them on the minute.',
                action: 'Allow alarms',
                onPressed: r.askExact,
              ),
            SettingsGroup(
              label: 'When a prayer begins',
              children: [
                for (final p in PrayerName.values)
                  SettingsRow(
                    title: prayerLabel(p, friday: friday),
                    value: model.today?.of(p) == null ? null : formatClock(model.today!.of(p)!.toLocal()),
                    semanticLabel:
                        '${prayerLabel(p, friday: friday)} chime, ${model.alerts.on.contains(p) ? 'on' : 'off'}',
                    trailing: Toggle(
                      value: model.alerts.on.contains(p),
                      onChanged: (v) =>
                          v ? turnOn(() => model.setPrayerAlert(p, true)) : model.setPrayerAlert(p, false),
                    ),
                  ),
                _Choices(
                  title: 'Sound',
                  child: chips<String>(
                    const [('chime', 'Dhikrly chime'), ('phone', 'Phone’s sound'), ('adhan', 'Adhān')],
                    model.adhan.on ? 'adhan' : (e.phoneSound ? 'phone' : 'chime'),
                    (v) {
                      if (v == 'adhan') {
                        model.setAdhan(model.adhan.copyWith(on: true));
                        Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => AdhanPage(model: model)));
                        return;
                      }
                      model.setAdhan(model.adhan.copyWith(on: false));
                      model.setExtraReminders(e.copyWith(phoneSound: v == 'phone'));
                    },
                  ),
                ),
                if (model.adhan.on)
                  SettingsRow(
                    title: 'Adhān',
                    value: adhanVoice(model.adhan.voice)!.name,
                    onTap: () =>
                        Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => AdhanPage(model: model))),
                  ),
                _Choices(
                  title: model.adhan.on ? 'A reminder before the adhān' : 'The chime comes',
                  child: chips<int>(
                    [
                      for (final m in ExtraReminders.chimeChoices)
                        (m, m == 0 ? (model.adhan.on ? 'None' : 'At the time') : '$m min before'),
                    ],
                    e.chimeBefore,
                    (v) => model.setExtraReminders(e.copyWith(chimeBefore: v)),
                  ),
                ),
              ],
            ),
            SettingsGroup(
              label: 'Adhkār',
              note: 'The same as in Settings on dhikrly.com when you’re signed in.',
              children: [
                _TimeRow(
                  title: 'Morning adhkār',
                  enabled: a.morningEnabled,
                  time: a.morningTime,
                  onToggle: (v) => v
                      ? turnOn(() => model.setAdhkarReminders(morningEnabled: true))
                      : model.setAdhkarReminders(morningEnabled: false),
                  onTime: (t) => model.setAdhkarReminders(morningTime: t),
                ),
                _TimeRow(
                  title: 'Evening adhkār',
                  enabled: a.eveningEnabled,
                  time: a.eveningTime,
                  onToggle: (v) => v
                      ? turnOn(() => model.setAdhkarReminders(eveningEnabled: true))
                      : model.setAdhkarReminders(eveningEnabled: false),
                  onTime: (t) => model.setAdhkarReminders(eveningTime: t),
                ),
              ],
            ),
            SettingsGroup(
              label: 'Friday and the night',
              children: [
                _TimeRow(
                  title: 'Sūrat al-Kahf on Friday',
                  enabled: e.kahf,
                  time: e.kahfTime,
                  onToggle: (v) => v
                      ? turnOn(() => model.setExtraReminders(e.copyWith(kahf: true)))
                      : model.setExtraReminders(e.copyWith(kahf: false)),
                  onTime: (t) => model.setExtraReminders(e.copyWith(kahfTime: t)),
                ),
                SettingsRow(
                  title: 'Tahajjud',
                  sub: model.today?.lastThirdOfNight == null
                      ? 'When the last third of the night begins'
                      : 'The last third of the night, tonight at ${formatClock(model.today!.lastThirdOfNight!.toLocal())}',
                  semanticLabel: 'Tahajjud reminder, ${e.tahajjud ? 'on' : 'off'}',
                  trailing: Toggle(
                    value: e.tahajjud,
                    onChanged: (v) => v
                        ? turnOn(() => model.setExtraReminders(e.copyWith(tahajjud: true)))
                        : model.setExtraReminders(e.copyWith(tahajjud: false)),
                  ),
                ),
              ],
            ),
            SettingsGroup(
              label: 'Sunnah',
              note: 'The same as the Sunnah reminders on dhikrly.com.',
              children: [
                for (final (title, sub, on, set) in <(String, String, bool, SunnahReminders Function(bool))>[
                  ('Before Fajr', 'Two rakʿahs, at Fajr', sn.fajr, (v) => _sun(sn, fajr: v)),
                  ('Dhuhr', 'Four before and two after, at Dhuhr', sn.dhuhr, (v) => _sun(sn, dhuhr: v)),
                  ('Ḍuḥā', 'Twenty minutes after sunrise', sn.duha, (v) => _sun(sn, duha: v)),
                  ('Before sleep', 'At 10:00 PM', sn.sleep, (v) => _sun(sn, sleep: v)),
                  ('Friday', 'At 8:00 AM on Friday', sn.friday, (v) => _sun(sn, friday: v)),
                  (
                    'Monday and Thursday fasts',
                    'The evening before, at 9:00 PM',
                    sn.fasting,
                    (v) => _sun(sn, fasting: v),
                  ),
                ])
                  SettingsRow(
                    title: title,
                    sub: sub,
                    semanticLabel: '$title reminder, ${on ? 'on' : 'off'}',
                    trailing: Toggle(
                      value: on,
                      onChanged: (v) =>
                          v ? turnOn(() => model.setSunnahReminders(set(true))) : model.setSunnahReminders(set(false)),
                    ),
                  ),
              ],
            ),
            SettingsGroup(
              label: 'Ramadan',
              note: 'Only during Ramadan, by the Umm al-Qura calendar.',
              children: [
                SettingsRow(
                  title: 'Suhoor',
                  sub: '${e.suhoorBefore} minutes before Fajr',
                  semanticLabel: 'Suhoor reminder, ${e.suhoorBefore} minutes before Fajr, ${e.suhoor ? 'on' : 'off'}',
                  trailing: Toggle(
                    value: e.suhoor,
                    onChanged: (v) => v
                        ? turnOn(() => model.setExtraReminders(e.copyWith(suhoor: true)))
                        : model.setExtraReminders(e.copyWith(suhoor: false)),
                  ),
                ),
                if (e.suhoor)
                  _Choices(
                    title: 'How early',
                    child: chips<int>(
                      [for (final m in ExtraReminders.suhoorChoices) (m, '$m min')],
                      e.suhoorBefore,
                      (v) => model.setExtraReminders(e.copyWith(suhoorBefore: v)),
                    ),
                  ),
                if (e.suhoor)
                  SettingsRow(
                    title: 'Ring like an alarm',
                    sub: 'On silent too, until you stop it',
                    semanticLabel: 'Suhoor rings like an alarm, ${e.suhoorAlarm ? 'on' : 'off'}',
                    trailing: Toggle(
                      value: e.suhoorAlarm,
                      onChanged: (v) => model.setExtraReminders(e.copyWith(suhoorAlarm: v)),
                    ),
                  ),
                SettingsRow(
                  title: 'Iftar',
                  sub: 'At Maghrib, with the ifṭār duʿāʾ',
                  semanticLabel: 'Iftar reminder, ${e.iftar ? 'on' : 'off'}',
                  trailing: Toggle(
                    value: e.iftar,
                    onChanged: (v) => v
                        ? turnOn(() => model.setExtraReminders(e.copyWith(iftar: true)))
                        : model.setExtraReminders(e.copyWith(iftar: false)),
                  ),
                ),
                SettingsRow(
                  title: 'Odd nights of the last ten',
                  sub: 'After ʿIshāʾ on nights 21, 23, 25, 27 and 29',
                  semanticLabel: 'Odd nights reminder, ${e.qadrNights ? 'on' : 'off'}',
                  trailing: Toggle(
                    value: e.qadrNights,
                    onChanged: (v) => v
                        ? turnOn(() => model.setExtraReminders(e.copyWith(qadrNights: true)))
                        : model.setExtraReminders(e.copyWith(qadrNights: false)),
                  ),
                ),
              ],
            ),
            SettingsGroup(
              label: 'Quiet hours',
              note: 'Nothing else sounds in these hours. Reminders after them come as planned.',
              children: [
                SettingsRow(
                  title: 'Quiet hours',
                  sub: 'From ${_clock(e.quietFrom)} to ${_clock(e.quietTo)}',
                  semanticLabel: 'Quiet hours, ${e.quiet ? 'on' : 'off'}',
                  trailing: Toggle(
                    value: e.quiet,
                    onChanged: (v) => model.setExtraReminders(e.copyWith(quiet: v)),
                  ),
                ),
                if (e.quiet) ...[
                  _ClockRow(
                    title: 'Start',
                    time: e.quietFrom,
                    onTime: (t) => model.setExtraReminders(e.copyWith(quietFrom: t)),
                  ),
                  _ClockRow(
                    title: 'End',
                    time: e.quietTo,
                    onTime: (t) => model.setExtraReminders(e.copyWith(quietTo: t)),
                  ),
                  SettingsRow(
                    title: 'Let prayer reminders through',
                    semanticLabel: 'Let prayer reminders through quiet hours, ${e.quietLetPrayers ? 'on' : 'off'}',
                    trailing: Toggle(
                      value: e.quietLetPrayers,
                      onChanged: (v) => model.setExtraReminders(e.copyWith(quietLetPrayers: v)),
                    ),
                  ),
                  SettingsRow(
                    title: 'Let suḥūr through',
                    semanticLabel: 'Let suhoor through quiet hours, ${e.quietLetSuhoor ? 'on' : 'off'}',
                    trailing: Toggle(
                      value: e.quietLetSuhoor,
                      onChanged: (v) => model.setExtraReminders(e.copyWith(quietLetSuhoor: v)),
                    ),
                  ),
                ],
              ],
            ),
          ],
        );
      },
    );
  }
}

String _clock(String hhmm) {
  final p = hhmm.split(':');
  return formatClock(DateTime(2000, 1, 1, int.parse(p[0]), int.parse(p[1])));
}

/// A time of day, tap to change.
class _ClockRow extends StatelessWidget {
  const _ClockRow({required this.title, required this.time, required this.onTime});

  final String title;
  final String time;
  final ValueChanged<String> onTime;

  @override
  Widget build(BuildContext context) {
    final p = time.split(':');
    return SettingsRow(
      title: title,
      sub: '${_clock(time)}, tap to change',
      semanticLabel: '$title at ${_clock(time)}, tap to change',
      onTap: () async {
        final picked = await showTimePicker(
          context: context,
          initialTime: TimeOfDay(hour: int.parse(p[0]), minute: int.parse(p[1])),
        );
        if (picked == null) return;
        onTime('${picked.hour.toString().padLeft(2, '0')}:${picked.minute.toString().padLeft(2, '0')}');
      },
    );
  }
}

class _Notice extends StatelessWidget {
  const _Notice({required this.text, required this.action, required this.onPressed});

  final String text;
  final String action;
  final VoidCallback onPressed;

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
            const SizedBox(height: 14),
            BlockButton(label: action, onPressed: onPressed),
          ],
        ),
      ),
    );
  }
}

SunnahReminders _sun(
  SunnahReminders s, {
  bool? fajr,
  bool? dhuhr,
  bool? duha,
  bool? sleep,
  bool? friday,
  bool? fasting,
}) => SunnahReminders(
  fajr: fajr ?? s.fajr,
  dhuhr: dhuhr ?? s.dhuhr,
  duha: duha ?? s.duha,
  sleep: sleep ?? s.sleep,
  friday: friday ?? s.friday,
  fasting: fasting ?? s.fasting,
);

/// A titled set of choices inside a group.
class _Choices extends StatelessWidget {
  const _Choices({required this.title, required this.child});

  final String title;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 14, 16, 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(title, style: DhikrlyType.body.copyWith(color: c.ink, fontSize: 17)),
          const SizedBox(height: 10),
          child,
        ],
      ),
    );
  }
}

class _TimeRow extends StatelessWidget {
  const _TimeRow({
    required this.title,
    required this.enabled,
    required this.time,
    required this.onToggle,
    required this.onTime,
  });

  final String title;
  final bool enabled;
  final String time;
  final ValueChanged<bool> onToggle;
  final ValueChanged<String> onTime;

  @override
  Widget build(BuildContext context) {
    final parts = time.split(':');
    final at = DateTime(2000, 1, 1, int.parse(parts[0]), int.parse(parts[1]));
    return SettingsRow(
      title: title,
      sub: 'At ${formatClock(at)}, tap to change',
      semanticLabel: '$title at ${formatClock(at)}, ${enabled ? 'on' : 'off'}',
      trailing: Toggle(value: enabled, onChanged: onToggle),
      onTap: () async {
        final picked = await showTimePicker(
          context: context,
          initialTime: TimeOfDay(hour: at.hour, minute: at.minute),
        );
        if (picked == null) return;
        onTime('${picked.hour.toString().padLeft(2, '0')}:${picked.minute.toString().padLeft(2, '0')}');
      },
    );
  }
}
