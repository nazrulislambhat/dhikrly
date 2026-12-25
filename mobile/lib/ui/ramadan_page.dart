import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../data/today_model.dart';
import '../data/watch_keys.dart';
import '../services/feedback.dart';
import '../theme/app_theme.dart';
import '../theme/tokens.dart';
import 'widgets.dart';

/// Ramadan, as app/ramadan: suhoor and iftar times, a 30-day tracker, the
/// khatmah by juzʾ, and Ramadan's duʿāʾ. The tracker and khatmah sync.
class RamadanPage extends StatefulWidget {
  const RamadanPage({super.key, required this.model, this.applied});

  final TodayModel model;
  final Stream<Set<String>>? applied;

  @override
  State<RamadanPage> createState() => _RamadanPageState();
}

class _RamadanPageState extends State<RamadanPage> {
  late int _day = _todayInRamadan ?? 1;

  int? get _todayInRamadan {
    final n = widget.model.now;
    final h = toHijri(CivilDate(n.year, n.month, n.day));
    return h != null && h.month == 9 ? h.day : null;
  }

  void _set(String field, Object? value) {
    final s = widget.model.storage;
    final stored = s.read(ramadanTrackerKey);
    final n = widget.model.now;
    final date = _day == _todayInRamadan ? CivilDate(n.year, n.month, n.day).toString() : null;
    s.write(ramadanTrackerKey, RamadanDay.of(stored, _day).withField(stored, field, value, date: date));
    AppFeedback.light();
    setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    final m = widget.model;
    final s = m.storage;
    return WatchKeys(
      keys: const {ramadanTrackerKey, ramadanKhatmahKey},
      applied: widget.applied,
      builder: (context) {
        final c = context.colors;
        final stored = s.read(ramadanTrackerKey);
        final d = RamadanDay.of(stored, _day);
        final juz = khatmahJuz(s.read(ramadanKhatmahKey));
        final inRamadan = _todayInRamadan;
        final fasted = [for (var i = 1; i <= 30; i++) RamadanDay.of(stored, i)].where((x) => x.fasted).length;
        return SubPage(
          title: 'Ramadan',
          subtitle: inRamadan == null ? 'Your fasts, tarāwīḥ and khatmah' : 'Day $inRamadan of Ramadan',
          children: [
            if (m.today?.fajr != null && m.today?.maghrib != null)
              GreyCard(
                child: Row(
                  children: [
                    Expanded(
                      child: _Time(label: 'Suhoor ends', value: formatClock(m.today!.fajr!.toLocal())),
                    ),
                    Expanded(
                      child: _Time(label: 'Iftar', value: formatClock(m.today!.maghrib!.toLocal())),
                    ),
                  ],
                ),
              ),
            Padding(
              padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 10, DhikrlyTokens.gutter, 0),
              child: Text(
                'Suhoor ends at Fajr and iftar is at Maghrib, for ${m.location.city.isEmpty ? 'your location' : m.location.city}.',
                style: DhikrlyType.small.copyWith(color: c.ink2),
              ),
            ),
            SectionHead('Thirty days', trailing: Text('$fasted fasted')),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: DhikrlyTokens.gutter),
              child: Wrap(
                spacing: 6,
                runSpacing: 6,
                children: [
                  for (var i = 1; i <= 30; i++)
                    Builder(
                      builder: (context) {
                        final x = RamadanDay.of(stored, i);
                        final sel = i == _day;
                        return Semantics(
                          button: true,
                          selected: sel,
                          label: 'Day $i${x.fasted ? ', fasted' : ''}',
                          excludeSemantics: true,
                          child: GestureDetector(
                            onTap: withTap(() => setState(() => _day = i)),
                            child: Container(
                              width: 44,
                              height: 44,
                              alignment: Alignment.center,
                              decoration: BoxDecoration(
                                color: sel ? c.tint : (x.fasted ? c.tintSoft : c.alt),
                                borderRadius: BorderRadius.circular(12),
                                border: i == inRamadan && !sel ? Border.all(color: c.tint, width: 1.5) : null,
                              ),
                              child: Text(
                                '$i',
                                style: TextStyle(
                                  fontWeight: FontWeight.w700,
                                  color: sel ? c.onTint : (x.fasted ? c.tint : c.ink),
                                ),
                              ),
                            ),
                          ),
                        );
                      },
                    ),
                ],
              ),
            ),
            SectionHead('Day $_day'),
            for (final (field, label, on) in [
              ('fasted', 'Fasted', d.fasted),
              ('tarawih', 'Prayed tarāwīḥ', d.tarawih),
              ('quranJuz', 'Read a juzʾ of the Qur’an', d.quranJuz),
              ('sadaqah', 'Gave ṣadaqah', d.sadaqah),
            ])
              RowTile(
                title: label,
                leading: StateTile(state: on ? TileState.done : TileState.later, size: 22),
                semanticLabel: '$label, ${on ? 'done' : 'not yet'}',
                onTap: () => _set(field, !on),
              ),
            SectionHead('Khatmah', trailing: Text('${juz.length} of 30')),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: DhikrlyTokens.gutter),
              child: Wrap(
                spacing: 6,
                runSpacing: 6,
                children: [
                  for (var j = 1; j <= 30; j++)
                    Semantics(
                      button: true,
                      toggled: juz.contains(j),
                      label: 'Juzʾ $j',
                      excludeSemantics: true,
                      child: GestureDetector(
                        onTap: withTap(() {
                          s.write(ramadanKhatmahKey, withKhatmahJuz(s.read(ramadanKhatmahKey), j, !juz.contains(j)));
                          AppFeedback.light();
                          setState(() {});
                        }),
                        child: Container(
                          width: 44,
                          height: 44,
                          alignment: Alignment.center,
                          decoration: BoxDecoration(
                            color: juz.contains(j) ? c.tint : c.alt,
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: Text(
                            '$j',
                            style: TextStyle(fontWeight: FontWeight.w700, color: juz.contains(j) ? c.onTint : c.ink),
                          ),
                        ),
                      ),
                    ),
                ],
              ),
            ),
            const SectionHead('Duʿāʾ of Ramadan'),
            for (final dua in ramadanDuas) _DuaBlock(dua: dua),
          ],
        );
      },
    );
  }
}

class _Time extends StatelessWidget {
  const _Time({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: DhikrlyType.small.copyWith(color: c.ink2, fontWeight: FontWeight.w500),
        ),
        BigNumber(value, size: 28),
      ],
    );
  }
}

class _DuaBlock extends StatelessWidget {
  const _DuaBlock({required this.dua});

  final RamadanDua dua;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Container(
      padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 16, DhikrlyTokens.gutter, 8),
      decoration: BoxDecoration(
        border: Border(bottom: BorderSide(color: c.line)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            dua.title,
            style: DhikrlyType.body.copyWith(color: c.ink, fontWeight: FontWeight.w600),
          ),
          const SizedBox(height: 10),
          Text(
            dua.arabic,
            textDirection: TextDirection.rtl,
            textAlign: TextAlign.right,
            locale: const Locale('ar'),
            style: DhikrlyType.quran.copyWith(color: c.ink, fontSize: 23, height: 1.9),
          ),
          const SizedBox(height: 6),
          Text(dua.transliteration, style: DhikrlyType.small.copyWith(color: c.ink2, fontSize: 14)),
          const SizedBox(height: 4),
          Text(dua.meaning, style: DhikrlyType.body.copyWith(color: c.ink2, fontSize: 14.5, height: 1.55)),
          const SizedBox(height: 4),
          Text(dua.reference, style: DhikrlyType.small.copyWith(color: c.ink3, fontSize: 12.5)),
          Align(
            alignment: Alignment.centerRight,
            child: QuietButton(
              label: 'Copy',
              muted: true,
              onPressed: () {
                Clipboard.setData(ClipboardData(text: '${dua.arabic}\n\n${dua.meaning}\n\n${dua.reference}'));
                ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Copied.')));
              },
            ),
          ),
        ],
      ),
    );
  }
}
