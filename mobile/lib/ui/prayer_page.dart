import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/material.dart';

import '../data/today_model.dart';
import '../data/watch_keys.dart';
import '../services/feedback.dart';
import '../theme/app_theme.dart';
import '../theme/tokens.dart';
import 'sunrise_row.dart';
import 'widgets.dart';

const _weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const _months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

String _short(String key) {
  final d = DateTime.parse('${key}T00:00:00Z');
  return '${_weekdays[d.weekday - 1]} ${d.day} ${_months[d.month - 1]}';
}

/// Prayer: the log of every day (the five, the Sunnah, nafl and tahajjud),
/// insights over 7, 30 and 90 days, and your masjid's iqamah times, as the
/// website's /salah pages keep them (salah_log_v1, synced).
class PrayerPage extends StatefulWidget {
  const PrayerPage({super.key, required this.model, this.applied});

  final TodayModel model;
  final Stream<Set<String>>? applied;

  @override
  State<PrayerPage> createState() => _PrayerPageState();
}

enum _View { log, insights, masjid }

class _PrayerPageState extends State<PrayerPage> {
  _View _view = _View.log;

  @override
  Widget build(BuildContext context) {
    final m = widget.model;
    return SafeArea(
      bottom: false,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          TopBar(
            title: 'Prayer',
            subtitle: m.location.city.isEmpty ? null : '${m.location.city}, ${m.settings.method.label}',
          ),
          SizedBox(
            height: 52,
            child: ListView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 4, DhikrlyTokens.gutter, 8),
              children: [
                for (final (v, label) in const [
                  (_View.log, 'Log'),
                  (_View.insights, 'Insights'),
                  (_View.masjid, 'Your masjid'),
                ])
                  Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: OptionChip(label: label, selected: _view == v, onTap: () => setState(() => _view = v)),
                  ),
              ],
            ),
          ),
          Expanded(
            child: WatchKeys(
              keys: const {salahLogKey, salahSettingsKey},
              applied: widget.applied,
              builder: (context) => ListenableBuilder(
                listenable: m,
                builder: (context, _) => switch (_view) {
                  _View.log => _Log(model: m),
                  _View.insights => _Insights(model: m),
                  _View.masjid => _Masjid(model: m),
                },
              ),
            ),
          ),
        ],
      ),
    );
  }
}

// ── Log ──────────────────────────────────────────────────────────────────────

class _Log extends StatefulWidget {
  const _Log({required this.model});

  final TodayModel model;

  @override
  State<_Log> createState() => _LogState();
}

class _LogState extends State<_Log> {
  late String _day = dayKey(widget.model.now);

  Future<void> _choose(PrayerName p, PrayerStatus? current, bool friday) async {
    final c = context.colors;
    final picked = await showModalBottomSheet<(PrayerStatus?,)>(
      context: context,
      showDragHandle: true,
      backgroundColor: c.bg,
      builder: (sheet) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 0, DhikrlyTokens.gutter, 8),
              child: Text(
                '${prayerLabel(p, friday: friday)}, ${_short(_day)}',
                style: DhikrlyType.title.copyWith(color: c.ink, fontSize: 22),
              ),
            ),
            for (final (s, label, sub) in const [
              (PrayerStatus.prayed, 'Prayed', 'On time'),
              (PrayerStatus.jamah, 'In jamāʿah', 'With the congregation'),
              (PrayerStatus.delayed, 'Prayed late', 'After its time'),
              (PrayerStatus.missed, 'Missed', 'Add it to Qaḍāʾ if you owe it'),
            ])
              RowTile(
                title: label,
                sub: sub,
                leading: StateTile(state: current == s ? TileState.done : TileState.later, size: 22),
                semanticLabel: '$label${current == s ? ', chosen' : ''}',
                onTap: () => Navigator.of(sheet).pop((s,)),
              ),
            if (current != null)
              Padding(
                padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 8, DhikrlyTokens.gutter, 0),
                child: QuietButton(label: 'Clear', muted: true, onPressed: () => Navigator.of(sheet).pop((null,))),
              ),
            const SizedBox(height: 12),
          ],
        ),
      ),
    );
    if (picked == null) return;
    AppFeedback.light();
    final m = widget.model;
    m.saveLog(withPrayer(m.storage.read(salahLogKey), _day, p, picked.$1));
  }

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final m = widget.model;
    final stored = m.storage.read(salahLogKey);
    final today = dayKey(m.now);
    final week = dayKeysEnding(today, 7).reversed.toList();
    final day = dayOf(stored, _day);
    final friday = DateTime.parse('${_day}T00:00:00Z').weekday == DateTime.friday;
    final isToday = _day == today;
    return ListView(
      padding: const EdgeInsets.only(bottom: 120),
      children: [
        SizedBox(
          height: 78,
          child: ListView(
            scrollDirection: Axis.horizontal,
            reverse: true,
            padding: const EdgeInsets.symmetric(horizontal: DhikrlyTokens.gutter),
            children: [
              for (final k in week)
                Padding(
                  padding: const EdgeInsets.only(left: 8),
                  child: _DayChip(
                    label: k == today ? 'Today' : _weekdays[DateTime.parse('${k}T00:00:00Z').weekday - 1],
                    date: DateTime.parse('${k}T00:00:00Z').day,
                    kept: dayOf(stored, k).kept,
                    selected: k == _day,
                    onTap: () => setState(() => _day = k),
                  ),
                ),
            ],
          ),
        ),
        if (!isToday)
          Padding(
            padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 12, DhikrlyTokens.gutter, 0),
            child: Text(
              'Filling in ${_short(_day)}. It syncs like today does.',
              style: DhikrlyType.small.copyWith(color: c.ink2),
            ),
          ),
        SectionHead('The five', trailing: Text('${day.kept} of 5')),
        for (final p in PrayerName.values) ...[
          Builder(
            builder: (context) {
              final s = day.status(p);
              final running = isToday && m.today != null ? prayerInTime(m.today!, m.now) : null;
              final left = running != null && running.prayer == p ? running.minutesLeft : null;
              final word = switch (s) {
                PrayerStatus.prayed => 'Prayed',
                PrayerStatus.jamah => 'Jamāʿah',
                PrayerStatus.delayed => 'Late',
                PrayerStatus.missed => 'Missed',
                null => isToday && m.today?.of(p) != null ? formatClock(m.today!.of(p)!.toLocal()) : '',
              };
              final tile = switch (s) {
                PrayerStatus.missed => TileState.missed,
                null => TileState.later,
                _ => TileState.done,
              };
              return RowTile(
                title: prayerLabel(p, friday: friday),
                sub: left != null
                    ? '${formatCountdown(left)} left${s == null ? ', tap to mark' : ''}'
                    : s == null
                    ? 'Tap to mark'
                    : null,
                detail: word,
                emphasis: left != null && s == null,
                leading: StateTile(state: tile),
                semanticLabel:
                    '${prayerLabel(p, friday: friday)}, ${s == null ? 'not marked' : word}${left == null ? '' : ', ${formatCountdown(left)} left'}',
                onTap: () => _choose(p, s, friday),
              );
            },
          ),
          if (p == PrayerName.fajr && isToday && m.today?.sunrise != null) _SunriseRow(at: m.today!.sunrise!),
        ],
        SectionHead('Sunnah', trailing: Text('${day.sunnahKept} of ${sunnahRawatib.length}')),
        for (final s in sunnahRawatib)
          RowTile(
            title: s.label,
            leading: StateTile(state: day.sunnah(s.key) ? TileState.done : TileState.later, size: 22),
            semanticLabel: '${s.label}, ${day.sunnah(s.key) ? 'prayed' : 'not yet'}',
            onTap: () {
              AppFeedback.light();
              m.saveLog(withSunnah(m.storage.read(salahLogKey), _day, s.key, !day.sunnah(s.key)));
            },
          ),
        const SectionHead('Nafl'),
        for (final n in naflPrayers)
          RowTile(
            title: n.label,
            sub: '${n.when}, ${n.rakats} rakʿahs',
            leading: StateTile(state: day.nafl(n.key) ? TileState.done : TileState.later, size: 22),
            semanticLabel: '${n.label}, ${day.nafl(n.key) ? 'prayed' : 'not yet'}',
            onTap: () {
              AppFeedback.light();
              m.saveLog(withNafl(m.storage.read(salahLogKey), _day, n.key, !day.nafl(n.key)));
            },
          ),
        const SectionHead('Tahajjud'),
        RowTile(
          title: day.tahajjud ? 'Prayed tahajjud' : 'Tahajjud',
          sub: 'In the night, best in its last third',
          leading: StateTile(state: day.tahajjud ? TileState.done : TileState.later, size: 22),
          onTap: () {
            AppFeedback.light();
            m.saveLog(withTahajjud(m.storage.read(salahLogKey), _day, prayed: !day.tahajjud));
          },
        ),
        Container(
          constraints: const BoxConstraints(minHeight: 60),
          padding: const EdgeInsets.symmetric(horizontal: DhikrlyTokens.gutter),
          child: Row(
            children: [
              Expanded(
                child: Text('Rakʿahs', style: DhikrlyType.body.copyWith(color: c.ink)),
              ),
              RoundButton(
                symbol: '−',
                label: 'Two fewer rakʿahs',
                onPressed: day.tahajjudRakats > 0
                    ? () => m.saveLog(withTahajjud(m.storage.read(salahLogKey), _day, rakats: day.tahajjudRakats - 2))
                    : null,
              ),
              SizedBox(width: 56, child: Center(child: BigNumber('${day.tahajjudRakats}', size: 19, tint: false))),
              RoundButton(
                symbol: '+',
                label: 'Two more rakʿahs',
                onPressed: () =>
                    m.saveLog(withTahajjud(m.storage.read(salahLogKey), _day, rakats: day.tahajjudRakats + 2)),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _DayChip extends StatelessWidget {
  const _DayChip({
    required this.label,
    required this.date,
    required this.kept,
    required this.selected,
    required this.onTap,
  });

  final String label;
  final int date;
  final int kept;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final ink = selected ? c.onTint : c.ink;
    return Semantics(
      button: true,
      selected: selected,
      label: '$label $date, $kept of 5 prayers',
      excludeSemantics: true,
      child: GestureDetector(
        onTap: withTap(onTap),
        child: Container(
          width: 64,
          padding: const EdgeInsets.symmetric(vertical: 8),
          decoration: BoxDecoration(color: selected ? c.tint : c.alt, borderRadius: BorderRadius.circular(16)),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Text(
                label,
                style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: ink),
              ),
              Text(
                '$date',
                style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800, color: ink, height: 1.2),
              ),
              Text('$kept/5', style: TextStyle(fontSize: 11.5, color: selected ? c.onTint : c.ink2)),
            ],
          ),
        ),
      ),
    );
  }
}

// ── Insights ─────────────────────────────────────────────────────────────────

class _Insights extends StatefulWidget {
  const _Insights({required this.model});

  final TodayModel model;

  @override
  State<_Insights> createState() => _InsightsState();
}

class _InsightsState extends State<_Insights> {
  int _days = 30;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final m = widget.model;
    final today = dayKey(m.now);
    final i = SalahInsights.of(m.storage.read(salahLogKey), today, _days);
    final quran = QuranProgress.fromStored(m.storage.read(quranProgressKey));
    final verses = dayKeysEnding(localDateKey(m.now), _days).fold(0, (n, k) => n + quran.versesOn(k));
    Widget stat(String label, String value, {String? sub}) => Expanded(
      child: Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(color: c.alt, borderRadius: BorderRadius.circular(DhikrlyTokens.radiusCard)),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(label, style: DhikrlyType.small.copyWith(color: c.ink2, fontSize: 13)),
            const SizedBox(height: 4),
            BigNumber(value, size: 28),
            if (sub != null) Text(sub, style: DhikrlyType.small.copyWith(color: c.ink2, fontSize: 12.5)),
          ],
        ),
      ),
    );
    return ListView(
      padding: const EdgeInsets.only(bottom: 120),
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 4, DhikrlyTokens.gutter, 12),
          child: Wrap(
            spacing: 8,
            children: [
              for (final d in const [7, 30, 90])
                OptionChip(label: '$d days', selected: _days == d, onTap: () => setState(() => _days = d)),
            ],
          ),
        ),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: DhikrlyTokens.gutter),
          child: Column(
            children: [
              Row(
                children: [
                  stat('Prayers kept', '${i.keptPercent}%', sub: 'of the five, each day'),
                  const SizedBox(width: 10),
                  stat('All five', '${i.perfectDays}', sub: i.perfectDays == 1 ? 'day' : 'days'),
                ],
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  stat('Streak', '${i.streak}', sub: 'best ${i.bestStreak}'),
                  const SizedBox(width: 10),
                  stat('In jamāʿah', '${i.jamah}', sub: i.missed > 0 ? '${i.missed} missed' : 'none missed'),
                ],
              ),
            ],
          ),
        ),
        const SectionHead('Each prayer'),
        for (final p in PrayerName.values)
          Padding(
            padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 6, DhikrlyTokens.gutter, 6),
            child: Row(
              children: [
                SizedBox(
                  width: 72,
                  child: Text(prayerLabel(p), style: DhikrlyType.body.copyWith(color: c.ink)),
                ),
                Expanded(
                  child: Semantics(
                    label: '${prayerLabel(p)}, ${i.perPrayer[p]} of $_days days',
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(4),
                      child: LinearProgressIndicator(
                        value: (i.perPrayer[p] ?? 0) / _days,
                        minHeight: 10,
                        color: c.tint,
                        backgroundColor: c.fill,
                      ),
                    ),
                  ),
                ),
                SizedBox(
                  width: 64,
                  child: Text(
                    '${i.perPrayer[p]}/$_days',
                    textAlign: TextAlign.right,
                    style: DhikrlyType.small.copyWith(
                      color: c.ink2,
                      fontFeatures: const [FontFeature.tabularFigures()],
                    ),
                  ),
                ),
              ],
            ),
          ),
        const SectionHead('Day by day'),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: DhikrlyTokens.gutter),
          child: _Heatmap(days: i.list, tint: c.tint, empty: c.fill),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 8, DhikrlyTokens.gutter, 0),
          child: Text(
            'Darker squares are days with more of the five kept.',
            style: DhikrlyType.small.copyWith(color: c.ink3, fontSize: 12.5),
          ),
        ),
        const SectionHead('Beyond the five'),
        RowTile(title: 'Sunnah prayers', detail: '${i.sunnah}'),
        RowTile(title: 'Nights of tahajjud', detail: '${i.tahajjudNights}'),
        RowTile(title: 'Qur’an verses read', detail: '$verses'),
      ],
    );
  }
}

class _Heatmap extends StatelessWidget {
  const _Heatmap({required this.days, required this.tint, required this.empty});

  final List<(String, LoggedDay)> days;
  final Color tint;
  final Color empty;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      label: '${days.where((d) => d.$2.kept == 5).length} of ${days.length} days with all five prayers',
      child: Wrap(
        spacing: 4,
        runSpacing: 4,
        children: [
          for (final (_, d) in days)
            Container(
              width: days.length > 30 ? 18 : 28,
              height: days.length > 30 ? 18 : 28,
              decoration: BoxDecoration(
                color: d.kept == 0 ? empty : tint.withValues(alpha: 0.2 + 0.16 * d.kept),
                borderRadius: BorderRadius.circular(5),
              ),
            ),
        ],
      ),
    );
  }
}

// ── Your masjid ──────────────────────────────────────────────────────────────

class _Masjid extends StatefulWidget {
  const _Masjid({required this.model});

  final TodayModel model;

  @override
  State<_Masjid> createState() => _MasjidState();
}

class _MasjidState extends State<_Masjid> {
  late final _name = TextEditingController(text: (widget.model.masjid?['name'] as String?) ?? '');

  @override
  void dispose() {
    _name.dispose();
    super.dispose();
  }

  /// Saves your masjid with [timings] and the name typed, as one of
  /// settings.localMasjids, chosen.
  void _save({Map<String, Object?>? timings}) {
    final m = widget.model;
    final current = m.masjid;
    final list = m.settings.raw['localMasjids'];
    final masjids = list is List
        ? list.whereType<Map>().map((x) => x.cast<String, Object?>()).toList()
        : <Map<String, Object?>>[];
    final id = (current?['id'] as String?) ?? 'masjid-${DateTime.now().millisecondsSinceEpoch}';
    final next = <String, Object?>{
      ...?current,
      'id': id,
      'name': _name.text.trim().isEmpty ? 'My masjid' : _name.text.trim(),
      'timings': timings ?? (current?['timings'] as Map?)?.cast<String, Object?>() ?? <String, Object?>{},
      'updatedAt': DateTime.now().toUtc().toIso8601String(),
    };
    final i = masjids.indexWhere((x) => x['id'] == id);
    if (i >= 0) {
      masjids[i] = next;
    } else {
      masjids.add(next);
    }
    m.setSettingsFields({'localMasjids': masjids, 'selectedMasjidId': id});
  }

  Future<void> _pick(PrayerName p) async {
    final current = widget.model.iqamahOf(p);
    final parts = current?.split(':');
    final picked = await showTimePicker(
      context: context,
      initialTime: parts != null && parts.length == 2
          ? TimeOfDay(hour: int.tryParse(parts[0]) ?? 13, minute: int.tryParse(parts[1]) ?? 0)
          : TimeOfDay.fromDateTime(widget.model.today?.of(p)?.toLocal() ?? DateTime.now()),
      helpText: 'Iqamah for ${prayerLabel(p)}',
    );
    if (picked == null) return;
    final hhmm = '${picked.hour.toString().padLeft(2, '0')}:${picked.minute.toString().padLeft(2, '0')}';
    final timings = Map<String, Object?>.of((widget.model.masjid?['timings'] as Map?)?.cast<String, Object?>() ?? {});
    timings[p.name] = {...((timings[p.name] as Map?)?.cast<String, Object?>() ?? {}), 'iqamahTime': hhmm};
    _save(timings: timings);
  }

  void _clear(PrayerName p) {
    final timings = Map<String, Object?>.of((widget.model.masjid?['timings'] as Map?)?.cast<String, Object?>() ?? {});
    final t = Map<String, Object?>.of((timings[p.name] as Map?)?.cast<String, Object?>() ?? {})..remove('iqamahTime');
    timings[p.name] = t;
    _save(timings: timings);
  }

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final m = widget.model;
    return ListView(
      padding: const EdgeInsets.only(bottom: 120),
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 4, DhikrlyTokens.gutter, 0),
          child: Text(
            'The jamāʿah times of the masjid you go to. They show beside each prayer on Today, and the Dhuhr '
            'time is used for Jumuʿah on Fridays. They sync with the website.',
            style: DhikrlyType.small.copyWith(color: c.ink2),
          ),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 14, DhikrlyTokens.gutter, 6),
          child: TextField(
            controller: _name,
            textInputAction: TextInputAction.done,
            onSubmitted: (_) => _save(),
            onTapOutside: (_) {
              FocusScope.of(context).unfocus();
              if ((_name.text.trim()) != ((m.masjid?['name'] as String?) ?? '')) _save();
            },
            decoration: InputDecoration(
              labelText: 'Masjid name',
              filled: true,
              fillColor: c.alt,
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(DhikrlyTokens.radiusButton),
                borderSide: BorderSide.none,
              ),
            ),
          ),
        ),
        const SectionHead('Iqamah'),
        for (final p in PrayerName.values)
          RowTile(
            title: p == PrayerName.dhuhr ? 'Dhuhr and Jumuʿah' : prayerLabel(p),
            sub: m.today?.of(p) == null ? null : 'Begins ${formatClock(m.today!.of(p)!.toLocal())}',
            detail: m.iqamahOf(p) == null ? 'Set' : clock24to12(m.iqamahOf(p)!),
            emphasis: m.iqamahOf(p) != null,
            onTap: () => _pick(p),
            trailing: m.iqamahOf(p) == null
                ? null
                : QuietButton(label: 'Clear', muted: true, onPressed: () => _clear(p)),
          ),
      ],
    );
  }
}

/// Sunrise between Fajr and Dhuhr: when Fajr's time ends. Not a prayer, so
/// it has no tile to tick, only the sun.
class _SunriseRow extends StatelessWidget {
  const _SunriseRow({required this.at});

  final DateTime at;

  @override
  Widget build(BuildContext context) => sunriseRow(context, at);
}
