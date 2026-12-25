import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/material.dart';

import '../data/today_model.dart';
import '../services/phone.dart';
import '../theme/app_theme.dart';
import '../theme/tokens.dart';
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
        final c = context.colors;
        final a = model.adhkar;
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
            const SectionHead('When a prayer begins'),
            for (final p in PrayerName.values)
              RowTile(
                title: prayerLabel(p, friday: friday),
                detail: model.today?.of(p) == null ? null : formatClock(model.today!.of(p)!.toLocal()),
                trailing: Toggle(
                  value: model.alerts.on.contains(p),
                  onChanged: (v) => v ? turnOn(() => model.setPrayerAlert(p, true)) : model.setPrayerAlert(p, false),
                ),
                semanticLabel: '${prayerLabel(p, friday: friday)} chime',
              ),
            Padding(
              padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 10, DhikrlyTokens.gutter, 0),
              child: Text(
                'Plays the Dhikrly chime. Set on this phone only.',
                style: DhikrlyType.small.copyWith(color: c.ink2),
              ),
            ),
            const SectionHead('Adhkār'),
            _AdhkarRow(
              title: 'Morning adhkār',
              enabled: a.morningEnabled,
              time: a.morningTime,
              onToggle: (v) => v
                  ? turnOn(() => model.setAdhkarReminders(morningEnabled: true))
                  : model.setAdhkarReminders(morningEnabled: false),
              onTime: (t) => model.setAdhkarReminders(morningTime: t),
            ),
            _AdhkarRow(
              title: 'Evening adhkār',
              enabled: a.eveningEnabled,
              time: a.eveningTime,
              onToggle: (v) => v
                  ? turnOn(() => model.setAdhkarReminders(eveningEnabled: true))
                  : model.setAdhkarReminders(eveningEnabled: false),
              onTime: (t) => model.setAdhkarReminders(eveningTime: t),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 10, DhikrlyTokens.gutter, 0),
              child: Text(
                'The same as in Settings on dhikrly.com when you’re signed in.',
                style: DhikrlyType.small.copyWith(color: c.ink2),
              ),
            ),
          ],
        );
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

class _AdhkarRow extends StatelessWidget {
  const _AdhkarRow({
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
    return RowTile(
      title: title,
      sub: 'At ${formatClock(at)}, tap to change',
      trailing: Toggle(value: enabled, onChanged: onToggle),
      semanticLabel: '$title at ${formatClock(at)}',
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
