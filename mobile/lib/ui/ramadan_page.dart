import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../data/today_model.dart';
import '../data/watch_keys.dart';
import '../services/feedback.dart';
import '../theme/app_theme.dart';
import '../theme/tokens.dart';
import 'mushaf_page.dart';
import 'qada_page.dart';
import 'reminders_page.dart';
import 'widgets.dart';

/// Ramadan, as app/ramadan (design B): Today, Month, Khatmah and Duʿāʾ tabs.
/// A missed fast goes into qaḍāʾ; the khatmah is pages a day that catch up
/// after a missed day. The tracker, khatmah and qaḍāʾ sync.
class RamadanPage extends StatefulWidget {
  const RamadanPage({super.key, required this.model, this.applied});

  final TodayModel model;
  final Stream<Set<String>>? applied;

  @override
  State<RamadanPage> createState() => _RamadanPageState();
}

enum _Tab { today, month, khatmah, dua }

const _goals = [(KhatmahGoal.day30, 'End of Ramadan'), (KhatmahGoal.night27, 'Night 27'), (KhatmahGoal.twice, 'Twice')];

const _months = [
  'January', 'February', 'March', 'April', 'May', 'June', //
  'July', 'August', 'September', 'October', 'November', 'December',
];
const _weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

String _pagesLabel(int from, int to, int total) {
  if (total <= quranPages) return 'Pages $from to $to';
  final a = mushafPageOf(from);
  final b = mushafPageOf(to);
  if (from > quranPages) return 'Pages $a to $b, second khatmah';
  if (to > quranPages) return 'Pages $a to 604, then 1 to $b';
  return 'Pages $a to $b';
}

String _inHours(Duration d) {
  final mins = d.inMinutes < 0 ? 0 : d.inMinutes;
  final h = mins ~/ 60;
  return h > 0 ? 'in $h h ${mins % 60} min' : 'in $mins min';
}

class _RamadanPageState extends State<RamadanPage> {
  var _tab = _Tab.today;
  int? _picked;

  CivilDate get _civilToday {
    final n = widget.model.now;
    return CivilDate(n.year, n.month, n.day);
  }

  CivilDate _dateOf(RamadanWhen w, int day) {
    final d = DateTime.utc(w.start.year, w.start.month, w.start.day).add(Duration(days: day - 1));
    return CivilDate(d.year, d.month, d.day);
  }

  void _mark(RamadanWhen w, int day, FastMark mark) {
    final s = widget.model.storage;
    final tracker = s.read(ramadanTrackerKey);
    final current = fastMarkOf(ramadanDayOf(tracker, day, w.year));
    final next = current == mark ? FastMark.none : mark;
    final qada = s.read(qadaKey);
    final r = markFast(
      tracker: tracker,
      qada: qada,
      day: day,
      year: w.year,
      mark: next,
      date: day == w.day ? _civilToday.toString() : null,
    );
    s.write(ramadanTrackerKey, r.tracker);
    if (qadaFasts(r.qada) != qadaFasts(qada)) {
      widget.model.changeQada(QadaState.fromStored(r.qada, now: widget.model.now));
    }
    AppFeedback.light();
    setState(() {});
  }

  void _setField(RamadanWhen w, int day, String field, bool value) {
    final s = widget.model.storage;
    s.write(ramadanTrackerKey, setRamadanField(s.read(ramadanTrackerKey), day, w.year, field, value));
    AppFeedback.light();
    setState(() {});
  }

  void _writeKhatmah(Map<String, Object?> v) {
    widget.model.storage.write(ramadanKhatmahKey, v);
    AppFeedback.light();
    setState(() {});
  }

  void _readNow(KhatmahPlan plan) {
    final t = plan.today;
    if (t == null) return;
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => MushafPage(storage: widget.model.storage, page: mushafPageOf(t.from)),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    // The model ticks every 15 seconds, so the countdown and the day move on.
    return ListenableBuilder(
      listenable: widget.model,
      builder: (context, _) => WatchKeys(
        keys: const {ramadanTrackerKey, ramadanKhatmahKey, qadaKey},
        applied: widget.applied,
        builder: (context) {
          final w = ramadanWhen(_civilToday);
          if (w == null) {
            return const SubPage(title: 'Ramadan', children: [_Note('Ramadan dates aren’t available for this year.')]);
          }
          final s = widget.model.storage;
          final tracker = s.read(ramadanTrackerKey);
          final plan = khatmahPlan(s.read(ramadanKhatmahKey), year: w.year, today: w.day ?? 1, length: w.length);
          final start = w.start;
          final daysUntil = DateTime.utc(
            start.year,
            start.month,
            start.day,
          ).difference(DateTime.utc(_civilToday.year, _civilToday.month, _civilToday.day)).inDays;
          final startLabel =
              '${_weekdays[DateTime.utc(start.year, start.month, start.day).weekday - 1]} ${start.day} ${_months[start.month - 1]}';
          final subtitle = w.day != null
              ? 'Day ${w.day} of ${w.length}'
              : daysUntil == 1
              ? 'Ramaḍān ${w.year} begins tomorrow, $startLabel'
              : 'Ramaḍān ${w.year} begins $startLabel, in $daysUntil days';

          return Scaffold(
            body: SafeArea(
              child: ListView(
                padding: const EdgeInsets.only(bottom: 48),
                children: [
                  TopBar(title: 'Ramadan', subtitle: subtitle, onBack: () => Navigator.of(context).maybePop()),
                  _Tabs(value: _tab, onChanged: (t) => setState(() => _tab = t)),
                  ...switch (_tab) {
                    _Tab.today => _today(context, w, tracker, plan),
                    _Tab.month => _month(context, w, tracker),
                    _Tab.khatmah => _khatmah(context, w, plan),
                    _Tab.dua => [for (final dua in ramadanDuas) _DuaBlock(dua: dua)],
                  },
                ],
              ),
            ),
          );
        },
      ),
    );
  }

  List<Widget> _today(BuildContext context, RamadanWhen w, Object? tracker, KhatmahPlan plan) {
    final c = context.colors;
    final m = widget.model;
    final fajr = m.today?.fajr?.toLocal();
    final maghrib = m.today?.maghrib?.toLocal();
    final now = m.now;
    final day = w.day;
    final owed = m.qada.fasts;
    return [
      if (fajr != null && maghrib != null)
        Padding(
          padding: const EdgeInsets.only(top: 16),
          child: GreyCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            now.isAfter(maghrib) ? 'Ifṭār was at' : 'Ifṭār',
                            style: DhikrlyType.small.copyWith(color: c.ink2),
                          ),
                          FittedBox(
                            fit: BoxFit.scaleDown,
                            alignment: Alignment.centerLeft,
                            child: BigNumber(formatClock(maghrib), size: 40, tint: false),
                          ),
                        ],
                      ),
                    ),
                    if (!now.isAfter(maghrib))
                      Padding(
                        padding: const EdgeInsets.only(bottom: 8, left: 12),
                        child: Text(
                          _inHours(maghrib.difference(now)),
                          style: TextStyle(fontSize: 15, fontWeight: FontWeight.w600, color: c.tint),
                        ),
                      ),
                  ],
                ),
                const SizedBox(height: 12),
                Divider(height: 1, color: c.line),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        now.isBefore(fajr) ? 'Suḥūr ends' : 'Suḥūr ended',
                        style: DhikrlyType.body.copyWith(color: c.ink2),
                      ),
                    ),
                    Text(
                      formatClock(fajr),
                      style: DhikrlyType.body.copyWith(color: c.ink, fontWeight: FontWeight.w600),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      if (day != null) ...[
        _FastChoice(
          question: 'Did you fast today?',
          mark: fastMarkOf(ramadanDayOf(tracker, day, w.year)),
          onMark: (mk) => _mark(w, day, mk),
        ),
        ..._dayToggles(w, tracker, day),
      ] else
        const _Note(
          'Each day of Ramadan you can mark your fast, tarāwīḥ and ṣadaqah here. A missed fast goes into your qaḍāʾ, to make up after Ramadan.',
        ),
      _KhatmahCard(
        plan: plan,
        canMark: false,
        firstDay: day == null,
        onRead: () => _readNow(plan),
        onOpen: () => setState(() => _tab = _Tab.khatmah),
      ),
      if (day != null) ...[
        const SectionHead('Tonight'),
        _Note(
          isOddNight(day + 1)
              ? 'Tonight is night ${day + 1}, one of the odd nights of the last ten. Seek Laylat al-Qadr in it.'
              : day >= 20
              ? 'Tonight is night ${day + 1} of the last ten.'
              : 'The last ten nights begin on night 21. The odd nights, 21, 23, 25, 27 and 29, are marked in Month.',
        ),
      ],
      Padding(
        padding: const EdgeInsets.only(top: 16),
        child: RowTile(
          title: 'Ramadan reminders',
          sub: 'Suḥūr, ifṭār and the odd nights',
          onTap: () => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => RemindersPage(model: m))),
        ),
      ),
      if (owed > 0)
        Padding(
          padding: const EdgeInsets.only(top: 16),
          child: RowTile(
            title: owed == 1 ? '1 fast to make up' : '$owed fasts to make up',
            sub: 'In your qaḍāʾ',
            onTap: () => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => QadaPage(model: m))),
          ),
        ),
    ];
  }

  List<Widget> _dayToggles(RamadanWhen w, Object? tracker, int day) {
    final d = ramadanDayOf(tracker, day, w.year);
    return [
      const SizedBox(height: 16),
      RowTile(
        title: 'Tarāwīḥ',
        trailing: Toggle(value: d.tarawih, onChanged: (v) => _setField(w, day, 'tarawih', v)),
      ),
      RowTile(
        title: 'Ṣadaqah',
        trailing: Toggle(value: d.sadaqah, onChanged: (v) => _setField(w, day, 'sadaqah', v)),
      ),
    ];
  }

  List<Widget> _month(BuildContext context, RamadanWhen w, Object? tracker) {
    final c = context.colors;
    final marks = [for (var i = 1; i <= w.length; i++) fastMarkOf(ramadanDayOf(tracker, i, w.year))];
    final fasted = marks.where((x) => x == FastMark.fasted).length;
    final missed = marks.where((x) => x == FastMark.missed).length;
    final selected = _picked ?? w.day ?? 1;
    final lead = DateTime.utc(w.start.year, w.start.month, w.start.day).weekday - 1;
    final sel = _dateOf(w, selected);
    final selWeekday = DateTime.utc(sel.year, sel.month, sel.day).weekday - 1;
    return [
      Padding(
        padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 16, DhikrlyTokens.gutter, 0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                Text(
                  'Ramaḍān ${w.year}',
                  style: DhikrlyType.body.copyWith(color: c.ink, fontWeight: FontWeight.w700, fontSize: 17),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Text(
                    '$fasted fasted${missed > 0 ? ', $missed missed' : ''}',
                    textAlign: TextAlign.right,
                    style: DhikrlyType.small.copyWith(color: c.ink2),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 10),
            Row(
              children: [
                for (final d in const ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'])
                  Expanded(
                    child: Text(
                      d,
                      textAlign: TextAlign.center,
                      style: DhikrlyType.small.copyWith(color: c.ink2, fontSize: 12),
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 4),
            LayoutBuilder(
              builder: (context, box) {
                const gap = 4.0;
                final cell = (box.maxWidth - gap * 6) / 7;
                return Wrap(
                  spacing: gap,
                  runSpacing: gap,
                  children: [
                    for (var i = 0; i < lead; i++) SizedBox(width: cell, height: 52),
                    for (var n = 1; n <= w.length; n++)
                      _DayCell(
                        size: cell,
                        day: n,
                        date: _dateOf(w, n).day,
                        mark: marks[n - 1],
                        odd: isOddNight(n),
                        today: n == w.day,
                        selected: n == selected,
                        onTap: () => setState(() => _picked = n),
                      ),
                  ],
                );
              },
            ),
            const SizedBox(height: 8),
            Text(
              'Big number is the day of Ramaḍān, small is the date. Green is fasted, a red ring is missed, and pale green marks the odd nights of the last ten. Tap a day to change it.',
              style: DhikrlyType.small.copyWith(color: c.ink2, height: 1.5),
            ),
          ],
        ),
      ),
      SectionHead('Day $selected, ${_weekdays[selWeekday]} ${sel.day} ${_months[sel.month - 1]}'),
      if (w.day != null && selected <= w.day!) ...[
        _FastChoice(
          question: selected == w.day ? 'Did you fast today?' : 'Did you fast on day $selected?',
          mark: marks[selected - 1],
          onMark: (mk) => _mark(w, selected, mk),
        ),
        ..._dayToggles(w, tracker, selected),
      ] else
        _Note(w.day == null ? 'Ramadan hasn’t begun yet.' : 'This day hasn’t come yet.'),
    ];
  }

  List<Widget> _khatmah(BuildContext context, RamadanWhen w, KhatmahPlan plan) {
    final s = widget.model.storage;
    return [
      const SectionHead('Finish by'),
      Padding(
        padding: const EdgeInsets.symmetric(horizontal: DhikrlyTokens.gutter),
        child: Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            for (final (goal, label) in _goals)
              OptionChip(
                label: label,
                selected: plan.goal == goal,
                onTap: () => _writeKhatmah(withKhatmahGoal(s.read(ramadanKhatmahKey), goal, year: w.year)),
              ),
          ],
        ),
      ),
      _KhatmahCard(
        plan: plan,
        canMark: w.day != null,
        firstDay: w.day == null,
        onRead: () => _readNow(plan),
        onMark: () => _writeKhatmah(
          plan.doneToday
              ? unmarkKhatmahRead(s.read(ramadanKhatmahKey), plan)
              : markKhatmahRead(s.read(ramadanKhatmahKey), plan, year: w.year, today: w.day ?? 1),
        ),
      ),
      if (plan.coming.isNotEmpty) ...[
        const SectionHead('Coming days'),
        for (final d in plan.coming) RowTile(title: 'Day ${d.day}', detail: _pagesLabel(d.from, d.to, plan.total)),
      ],
      const SizedBox(height: 16),
      GreyCard(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'If you miss a day',
              style: DhikrlyType.body.copyWith(color: context.colors.ink, fontWeight: FontWeight.w600),
            ),
            const SizedBox(height: 4),
            Text(
              'Nothing is lost. The pages left are shared over the days left, so the next days are a page or two longer, and you still finish on time.',
              style: DhikrlyType.small.copyWith(color: context.colors.ink2, height: 1.5),
            ),
          ],
        ),
      ),
    ];
  }
}

class _Tabs extends StatelessWidget {
  const _Tabs({required this.value, required this.onChanged});

  final _Tab value;
  final ValueChanged<_Tab> onChanged;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    const labels = {_Tab.today: 'Today', _Tab.month: 'Month', _Tab.khatmah: 'Khatmah', _Tab.dua: 'Duʿāʾ'};
    return Container(
      decoration: BoxDecoration(
        border: Border(bottom: BorderSide(color: c.line)),
      ),
      child: SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: DhikrlyTokens.gutter),
        child: Row(
          children: [
            for (final t in _Tab.values)
              Padding(
                padding: const EdgeInsets.only(right: 22),
                child: Semantics(
                  selected: t == value,
                  button: true,
                  child: InkWell(
                    onTap: withTap(() => onChanged(t)),
                    enableFeedback: false,
                    child: Container(
                      constraints: const BoxConstraints(minHeight: 44),
                      alignment: Alignment.center,
                      decoration: BoxDecoration(
                        border: Border(bottom: BorderSide(color: t == value ? c.tint : Colors.transparent, width: 2.5)),
                      ),
                      child: Text(
                        labels[t]!,
                        style: TextStyle(
                          fontSize: 15,
                          fontWeight: t == value ? FontWeight.w600 : FontWeight.w500,
                          color: t == value ? c.ink : c.ink2,
                        ),
                      ),
                    ),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class _Note extends StatelessWidget {
  const _Note(this.text);

  final String text;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 16, DhikrlyTokens.gutter, 0),
    child: Text(text, style: DhikrlyType.body.copyWith(color: context.colors.ink2, height: 1.5)),
  );
}

class _FastChoice extends StatelessWidget {
  const _FastChoice({required this.question, required this.mark, required this.onMark});

  final String question;
  final FastMark mark;
  final ValueChanged<FastMark> onMark;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Padding(
      padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 22, DhikrlyTokens.gutter, 0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            question,
            style: DhikrlyType.body.copyWith(color: c.ink, fontWeight: FontWeight.w700, fontSize: 17),
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              Expanded(
                child: Semantics(
                  toggled: mark == FastMark.fasted,
                  child: BlockButton(
                    label: 'Fasted',
                    kind: mark == FastMark.fasted ? ButtonKind.primary : ButtonKind.secondary,
                    onPressed: () => onMark(FastMark.fasted),
                  ),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Semantics(
                  toggled: mark == FastMark.missed,
                  child: BlockButton(
                    label: 'Missed',
                    kind: mark == FastMark.missed ? ButtonKind.danger : ButtonKind.secondary,
                    onPressed: () => onMark(FastMark.missed),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Text(
            mark == FastMark.missed
                ? 'Added to your qaḍāʾ, to make up after Ramadan.'
                : 'A missed fast goes into your qaḍāʾ, to make up after Ramadan.',
            style: DhikrlyType.small.copyWith(color: c.ink2),
          ),
        ],
      ),
    );
  }
}

class _DayCell extends StatelessWidget {
  const _DayCell({
    required this.size,
    required this.day,
    required this.date,
    required this.mark,
    required this.odd,
    required this.today,
    required this.selected,
    required this.onTap,
  });

  final double size;
  final int day;
  final int date;
  final FastMark mark;
  final bool odd;
  final bool today;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final (bg, fg) = switch (mark) {
      FastMark.fasted => (c.tint, c.onTint),
      FastMark.missed => (c.bg, c.danger),
      FastMark.none => odd ? (c.tintSoft, c.tint) : (c.alt, c.ink),
    };
    final border = mark == FastMark.missed
        ? Border.all(color: c.danger, width: 2)
        : selected
        ? Border.all(color: c.ink, width: 2)
        : null;
    return Semantics(
      button: true,
      selected: selected,
      label:
          'Day $day${mark == FastMark.fasted
              ? ', fasted'
              : mark == FastMark.missed
              ? ', missed'
              : ''}${odd ? ', an odd night' : ''}',
      excludeSemantics: true,
      child: GestureDetector(
        onTap: withTap(onTap),
        child: Container(
          width: size,
          height: 52,
          decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(10), border: border),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Text(
                '$day',
                style: TextStyle(
                  fontSize: 15,
                  color: fg,
                  fontWeight: today || odd ? FontWeight.w700 : FontWeight.w500,
                  fontFeatures: const [FontFeature.tabularFigures()],
                ),
              ),
              Text('$date', style: TextStyle(fontSize: 10, color: fg.withValues(alpha: 0.8))),
            ],
          ),
        ),
      ),
    );
  }
}

class _KhatmahCard extends StatelessWidget {
  const _KhatmahCard({
    required this.plan,
    required this.canMark,
    required this.firstDay,
    required this.onRead,
    this.onMark,
    this.onOpen,
  });

  final KhatmahPlan plan;
  final bool canMark;
  final bool firstDay;
  final VoidCallback onRead;
  final VoidCallback? onMark;
  final VoidCallback? onOpen;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final t = plan.today;
    if (plan.finished && !plan.doneToday) {
      return Padding(
        padding: const EdgeInsets.only(top: 16),
        child: GreyCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Khatmah finished',
                style: DhikrlyType.body.copyWith(color: c.ink, fontWeight: FontWeight.w700, fontSize: 17),
              ),
              const SizedBox(height: 4),
              Text(
                plan.total > quranPages
                    ? 'You read the Qurʾān twice this Ramadan.'
                    : 'You read the whole Qurʾān this Ramadan.',
                style: DhikrlyType.small.copyWith(color: c.ink2),
              ),
            ],
          ),
        ),
      );
    }
    if (t == null) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.only(top: 16),
      child: GreyCard(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    plan.doneToday
                        ? 'Read today'
                        : firstDay
                        ? 'Day 1’s reading'
                        : 'Today’s reading',
                    style: DhikrlyType.body.copyWith(color: c.ink, fontWeight: FontWeight.w700, fontSize: 17),
                  ),
                ),
                Text(
                  plan.behind > 0 ? '${plan.behind} pages behind' : 'On track',
                  style: TextStyle(
                    fontSize: 14,
                    color: plan.behind > 0 ? c.ink2 : c.tint,
                    fontWeight: plan.behind > 0 ? FontWeight.w400 : FontWeight.w600,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8),
            Text(
              _pagesLabel(t.from, t.to, plan.total),
              style: TextStyle(fontSize: 22, fontWeight: FontWeight.w700, color: c.ink),
            ),
            const SizedBox(height: 12),
            ClipRRect(
              borderRadius: BorderRadius.circular(4),
              child: LinearProgressIndicator(
                value: plan.read / plan.total,
                minHeight: 6,
                color: c.tint,
                backgroundColor: c.fill,
                semanticsLabel: 'Khatmah',
              ),
            ),
            const SizedBox(height: 8),
            Text(
              '${plan.read} of ${plan.total} pages read${plan.behind > 0 ? '. The pages left are shared over the days left.' : ''}',
              style: DhikrlyType.small.copyWith(color: c.ink2),
            ),
            const SizedBox(height: 4),
            Wrap(
              spacing: 12,
              children: [
                if (!plan.doneToday) QuietButton(label: 'Read now', onPressed: onRead),
                if (onMark != null && canMark)
                  QuietButton(label: plan.doneToday ? 'Not read after all' : 'Mark as read', onPressed: onMark),
                if (onOpen != null) QuietButton(label: 'Plan', onPressed: onOpen),
              ],
            ),
          ],
        ),
      ),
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
