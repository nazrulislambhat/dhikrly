import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/material.dart' hide DayPeriod;
import 'package:flutter/services.dart';

import '../data/today_model.dart';
import '../services/place.dart';
import '../services/problems.dart';
import '../services/profile.dart';
import '../services/safe_start.dart';
import '../theme/app_theme.dart';
import '../theme/tokens.dart';
import 'daily_list_view.dart';
import 'home_grid.dart';
import 'jumuah_page.dart';
import 'quran_reader_page.dart';
import 'prayer_settings_page.dart';
import 'reminders_page.dart';
import 'sunrise_row.dart';
import 'widgets.dart';

/// Today: the sky for this part of the day, the next prayer with its
/// countdown, the five prayers to tick, and the day's tools. The same data and
/// wording as components/today/TodayScreen.tsx on the website.
class TodayPage extends StatelessWidget {
  const TodayPage({super.key, required this.model, this.applied, this.onTab});

  final TodayModel model;
  final Stream<Set<String>>? applied;

  /// Opens a tab from a tile: 1 Qur'an, 2 Dhikr.
  final ValueChanged<int>? onTab;

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: model,
      builder: (context, _) => ListView(
        padding: const EdgeInsets.only(bottom: 120),
        children: [
          _Sky(model: model),
          if (SafeStart.active) const _SafeNotice(),
          _NextPrayer(model: model),
          if (jumuahFriday(model.now) != null)
            Padding(
              padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 20, DhikrlyTokens.gutter, 0),
              child: BlockButton(
                label: 'Jumuʿah: the sunnahs of Friday',
                kind: ButtonKind.secondary,
                onPressed: () => _open(
                  context,
                  JumuahPage(
                    storage: model.storage,
                    applied: applied,
                    onReadKahf: () => _open(context, QuranReaderPage(storage: model.storage, surah: 18)),
                  ),
                ),
              ),
            ),
          HomeGrid(model: model, applied: applied, onTab: onTab),
          _Prayers(model: model),
          DailyListView(storage: model.storage, applied: applied),
          _Tools(model: model),
        ],
      ),
    );
  }
}

const _months = [
  'January', 'February', 'March', 'April', 'May', 'June', //
  'July', 'August', 'September', 'October', 'November', 'December',
];
const _weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/// "Friday 25 December, 5 Rajab 1448", as the website's date line.
String _dateLine(DateTime now, [int hijriOffset = 0]) {
  final h = now.add(Duration(days: hijriOffset));
  final hijri = toHijri(CivilDate(h.year, h.month, h.day));
  final g = '${_weekdays[now.weekday - 1]} ${now.day} ${_months[now.month - 1]}';
  return hijri == null ? g : '$g, ${hijri.dayMonthYear}';
}

/// A sky of its own for each part of the day, so the band says which prayer's
/// time it is at a glance: dawn pink at Fajr, gold after sunrise, the green of
/// the mark at Dhuhr, afternoon blue at ʿAṣr, red at Maghrib, night at ʿIshāʾ.
({Color sky, Color sun, Color ink}) _skyColors(DayPeriod? p) => switch (p) {
  DayPeriod.fajr => (sky: LogoSky.dawn, sun: LogoSky.sunDawn, ink: LogoSky.dawnInk),
  DayPeriod.duha => (sky: LogoSky.morning, sun: LogoSky.sunDay, ink: LogoSky.morningInk),
  DayPeriod.dhuhr || null => (sky: LogoSky.day, sun: LogoSky.sunDay, ink: LogoSky.sunDay),
  DayPeriod.asr => (sky: LogoSky.afternoon, sun: LogoSky.sunAfternoon, ink: LogoSky.sunDay),
  DayPeriod.maghrib => (sky: LogoSky.dusk, sun: LogoSky.sunDusk, ink: LogoSky.sunDay),
  DayPeriod.isha => (sky: LogoSky.night, sun: LogoSky.sunNight, ink: LogoSky.sunNight),
};

/// Where the sun sits in the band: low at dawn and dusk, high by day, and a
/// small pale disc, the moon, at night.
Alignment _sunAt(DayPeriod p) => switch (p) {
  DayPeriod.fajr => const Alignment(0.75, 1.1),
  DayPeriod.duha => const Alignment(0.7, 0.1),
  DayPeriod.dhuhr => const Alignment(0.8, -0.85),
  DayPeriod.asr => const Alignment(0.85, -0.2),
  DayPeriod.maghrib => const Alignment(0.8, 1.15),
  DayPeriod.isha => const Alignment(0.8, -0.7),
};

/// The band at the top: the Dhikrly mark's sky for this part of the day, its
/// name, and until when. The one moving moment on the screen: when the part of
/// the day changes, the sky and the sun move to the next.
class _Sky extends StatelessWidget {
  const _Sky({required this.model});

  final TodayModel model;

  @override
  Widget build(BuildContext context) {
    final p = model.period;
    final t = model.today;
    // The band names the next prayer and counts down to it. While a prayer's
    // time is still running, it also says until when that one can be prayed.
    final pr = model.prayer;
    final friday = model.isFridayNow;
    final running = t == null ? null : prayerInTime(t, model.now);
    final nextTime = pr == null ? null : (pr.nextTime ?? t?.of(pr.next));
    final heading = pr == null ? null : prayerLabel(pr.next, friday: friday);
    final colors = _skyColors(p?.period);
    final night = p?.period == DayPeriod.isha;
    final d = motion(context, 380);
    // Dark status bar icons on the light skies (dawn and morning).
    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: colors.ink.computeLuminance() < 0.4 ? SystemUiOverlayStyle.dark : SystemUiOverlayStyle.light,
      child: AnimatedContainer(
        duration: d,
        curve: Curves.easeInOut,
        color: colors.sky,
        child: SafeArea(
          bottom: false,
          child: SizedBox(
            height: 232,
            child: Stack(
              children: [
                AnimatedAlign(
                  duration: d,
                  curve: Curves.easeInOut,
                  alignment: p == null ? const Alignment(0.8, -0.6) : _sunAt(p.period),
                  child: ExcludeSemantics(
                    child: AnimatedContainer(
                      duration: d,
                      width: night ? 44 : 84,
                      height: night ? 44 : 84,
                      margin: const EdgeInsets.all(16),
                      decoration: BoxDecoration(color: colors.sun, shape: BoxShape.circle),
                    ),
                  ),
                ),
                Positioned.fill(
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 14, DhikrlyTokens.gutter, 22),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          _dateLine(model.now, Profile.of(model.storage).hijriOffset),
                          style: DhikrlyType.small.copyWith(color: colors.ink),
                        ),
                        const Spacer(),
                        if (heading != null) Text('Next prayer', style: DhikrlyType.small.copyWith(color: colors.ink)),
                        Semantics(
                          header: true,
                          label: heading == null ? 'Today' : 'Next prayer, $heading',
                          excludeSemantics: true,
                          child: Text(
                            heading ?? 'Today',
                            style: DhikrlyType.display.copyWith(color: colors.ink, fontSize: 56, letterSpacing: -2.2),
                          ),
                        ),
                        if (pr != null && nextTime != null) ...[
                          const SizedBox(height: 2),
                          Semantics(
                            label: 'in ${formatCountdown(pr.minutesUntilNext)}, at ${formatClock(nextTime.toLocal())}',
                            excludeSemantics: true,
                            child: Text.rich(
                              TextSpan(
                                children: [
                                  TextSpan(
                                    text: 'in ${formatCountdown(pr.minutesUntilNext)}',
                                    style: DhikrlyType.number.copyWith(
                                      color: colors.ink,
                                      fontSize: 24,
                                      fontFeatures: const [FontFeature.tabularFigures()],
                                    ),
                                  ),
                                  TextSpan(
                                    text: '  at ${formatClock(nextTime.toLocal())}',
                                    style: DhikrlyType.body.copyWith(color: colors.ink),
                                  ),
                                ],
                              ),
                            ),
                          ),
                          if (running != null && running.prayer != pr.next) ...[
                            const SizedBox(height: 6),
                            Text(
                              '${prayerLabel(running.prayer, friday: friday)} can be prayed until ${formatClock(running.ends.toLocal())}, ${formatCountdown(running.minutesLeft)} left',
                              style: DhikrlyType.body.copyWith(color: colors.ink, fontWeight: FontWeight.w600),
                            ),
                          ],
                        ],
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _NextPrayer extends StatelessWidget {
  const _NextPrayer({required this.model});

  final TodayModel model;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final pr = model.prayer;
    final friday = model.isFridayNow;
    if (pr == null || model.today == null) return const SizedBox.shrink();
    final current = pr.current;
    final currentDone = current == null || isPrayed(model.statusOf(current));
    final makrooh = model.makrooh;

    return Padding(
      padding: const EdgeInsets.fromLTRB(0, 20, 0, 0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (model.guessed) _WhereCard(model: model),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: DhikrlyTokens.gutter),
            child: Row(
              children: [
                Expanded(
                  child: Text('Prayer times for', style: DhikrlyType.small.copyWith(color: c.ink2)),
                ),
                Text(model.location.city, style: DhikrlyType.small.copyWith(color: c.ink2)),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 2, DhikrlyTokens.gutter, 0),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                if (makrooh != null && makrooh.isMakrooh)
                  Padding(
                    padding: const EdgeInsets.only(top: 6),
                    child: Text(
                      'Avoid voluntary prayer for ${formatCountdown(makrooh.minutesRemaining)}.',
                      style: DhikrlyType.small.copyWith(color: c.ink2, fontWeight: FontWeight.w500),
                    ),
                  ),
              ],
            ),
          ),
          if (current != null && (!currentDone || model.justMarked == current))
            Padding(
              padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 16, DhikrlyTokens.gutter, 0),
              child: AnimatedSwitcher(
                duration: motion(context),
                child: !currentDone
                    ? SizedBox(
                        key: const ValueKey('mark'),
                        width: double.infinity,
                        child: BlockButton(
                          label: 'I’ve prayed ${prayerLabel(current, friday: friday)}',
                          large: true,
                          onPressed: () => model.setPrayed(current, true, fromHero: true),
                        ),
                      )
                    : Row(
                        key: const ValueKey('undo'),
                        children: [
                          const StateTile(state: TileState.done, size: 22),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Semantics(
                              liveRegion: true,
                              child: Text(
                                '${prayerLabel(current, friday: friday)} is marked as prayed.',
                                style: DhikrlyType.body.copyWith(color: c.ink, fontWeight: FontWeight.w500),
                              ),
                            ),
                          ),
                          QuietButton(
                            label: 'Undo prayer',
                            muted: true,
                            onPressed: () => model.setPrayed(current, false),
                          ),
                        ],
                      ),
              ),
            ),
          _DayProgress(model: model),
        ],
      ),
    );
  }
}

TileState _tile(RowState s) => switch (s) {
  RowState.done => TileState.done,
  RowState.next => TileState.next,
  RowState.later => TileState.later,
  RowState.missed => TileState.missed,
};

String _short(PrayerName p, bool friday) => p == PrayerName.dhuhr && friday ? 'Jum' : prayerLabel(p);

/// Five bars, one a prayer, filling as the day's prayers are kept.
class _DayProgress extends StatelessWidget {
  const _DayProgress({required this.model});

  final TodayModel model;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final friday = model.isFridayNow;
    final next = model.prayer!.next;
    return Container(
      margin: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 20, DhikrlyTokens.gutter, 0),
      padding: const EdgeInsets.only(top: 14),
      decoration: BoxDecoration(
        border: Border(top: BorderSide(color: c.line)),
      ),
      child: Column(
        children: [
          Row(
            children: [
              Expanded(
                child: Text('Day progress', style: DhikrlyType.small.copyWith(color: c.ink2, fontSize: 12.5)),
              ),
              Text(
                '${model.prayedCount} of 5 prayers kept',
                style: DhikrlyType.small.copyWith(color: c.ink2, fontSize: 12.5),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Row(
            children: [
              for (final p in PrayerName.values) ...[
                if (p != PrayerName.fajr) const SizedBox(width: 8),
                Expanded(child: _bar(context, p, next, friday)),
              ],
            ],
          ),
        ],
      ),
    );
  }

  Widget _bar(BuildContext context, PrayerName p, PrayerName next, bool friday) {
    final c = context.colors;
    final status = model.statusOf(p);
    final state = prayerRowState(p, status, next);
    final started = canMark(model.today!.of(p), model.now);
    final prayed = isPrayed(status);
    final (fill, border) = switch (state) {
      RowState.done => (c.tint, null),
      RowState.next => (c.tintSoft, c.tint),
      RowState.missed => (c.danger, null),
      RowState.later => (c.line2, null),
    };
    final body = Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            _short(p, friday),
            style: TextStyle(
              fontSize: 12,
              fontWeight: state == RowState.next || state == RowState.done ? FontWeight.w600 : FontWeight.w400,
              color: state == RowState.next ? c.tint : (state == RowState.done ? c.ink : c.ink2),
            ),
          ),
          const SizedBox(height: 6),
          AnimatedContainer(
            duration: motion(context),
            height: 8,
            decoration: BoxDecoration(
              color: fill,
              borderRadius: BorderRadius.circular(4),
              border: border == null ? null : Border.all(color: border),
            ),
          ),
        ],
      ),
    );
    if (!started) return ConstrainedBox(constraints: const BoxConstraints(minHeight: 44), child: body);
    final name = prayerLabel(p, friday: friday);
    return Semantics(
      button: true,
      label: '$name, ${prayed ? 'prayed, tap to undo' : 'tap to mark as prayed'}',
      excludeSemantics: true,
      child: InkWell(
        onTap: withTap(() => model.setPrayed(p, !prayed)),
        enableFeedback: false,
        child: ConstrainedBox(constraints: const BoxConstraints(minHeight: 44), child: body),
      ),
    );
  }
}

class _Prayers extends StatelessWidget {
  const _Prayers({required this.model});

  final TodayModel model;

  @override
  Widget build(BuildContext context) {
    final t = model.today;
    final pr = model.prayer;
    if (t == null || pr == null) return const SizedBox.shrink();
    final friday = model.isFridayNow;
    return Column(
      children: [
        SectionHead('Prayers', trailing: Text('${model.prayedCount} of 5')),
        for (final p in PrayerName.values) ...[
          _row(p, t, pr, friday),
          if (p == PrayerName.fajr && t.sunrise != null) sunriseRow(context, t.sunrise!),
        ],
        if (t.lastThirdOfNight != null) const SectionHead('Night'),
        if (t.lastThirdOfNight != null)
          RowTile(
            title: 'Last third of the night',
            sub: 'Begins before Fajr',
            detail: formatClock(t.lastThirdOfNight!.toLocal()),
          ),
      ],
    );
  }

  Widget _row(PrayerName p, DayPrayerTimes t, CurrentAndNext pr, bool friday) {
    final status = model.statusOf(p);
    final state = prayerRowState(p, status, pr.next);
    final started = canMark(t.of(p), model.now);
    final prayed = isPrayed(status);
    final name = prayerLabel(p, friday: friday);
    final running = prayerInTime(t, model.now);
    final left = running?.prayer == p ? running!.minutesLeft : null;
    final sub = left != null && !prayed
        ? '${formatCountdown(left)} left, tap to mark'
        : left != null
        ? 'Prayed, ${formatCountdown(left)} left'
        : started && pr.current == p && !prayed && p == PrayerName.fajr
        ? 'Ended at sunrise, tap to mark'
        : started && pr.current == p && !prayed
        ? 'Now, tap to mark'
        : prayed
        ? 'Prayed, tap to undo'
        : status == PrayerStatus.missed
        ? 'Missed, tap to mark'
        : model.iqamahOf(p) != null
        ? 'Iqamah ${clock24to12(model.iqamahOf(p)!)}'
        : null;
    final at = t.of(p);
    final stateWord = switch (state) {
      RowState.done => 'prayed',
      RowState.next => 'next',
      RowState.missed => 'missed',
      RowState.later => 'not yet',
    };
    return RowTile(
      title: name,
      sub: sub,
      detail: at == null ? null : formatClock(at.toLocal()),
      emphasis: state == RowState.next,
      leading: StateTile(state: _tile(state)),
      semanticLabel: started
          ? '$name, ${prayed ? 'prayed, tap to undo' : 'tap to mark as prayed'}'
          : '$name, $stateWord${at == null ? '' : ', ${formatClock(at.toLocal())}'}',
      onTap: started ? () => model.setPrayed(p, !prayed) : null,
    );
  }
}

class _Tools extends StatelessWidget {
  const _Tools({required this.model});

  final TodayModel model;

  @override
  Widget build(BuildContext context) {
    final loc = model.location;
    final reminderCount = model.alerts.on.length;
    return Column(
      children: [
        const SectionHead('Settings'),
        RowTile(
          title: 'Prayer times',
          sub: '${loc.city.isEmpty ? 'Your location' : loc.city}, ${model.settings.method.label}',
          onTap: () => _open(context, PrayerSettingsPage(model: model)),
        ),
        RowTile(
          title: 'Reminders',
          sub: reminderCount == 0 ? 'A chime when each prayer begins' : 'A chime for $reminderCount of 5 prayers',
          onTap: () => _open(context, RemindersPage(model: model)),
        ),
      ],
    );
  }
}

void _open(BuildContext context, Widget page) =>
    Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => page));

/// Shown when the last launch froze: what's off, and a way to send the report.
class _SafeNotice extends StatelessWidget {
  const _SafeNotice();

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return GreyCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            'Safe mode',
            style: DhikrlyType.body.copyWith(color: c.ink, fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 4),
          Text(
            'Dhikrly stopped responding last time, so it started without sync and background recitation. '
            'Your data is safe. Sending the report helps fix it.',
            style: DhikrlyType.small.copyWith(color: c.ink2),
          ),
          const SizedBox(height: 12),
          BlockButton(label: 'Report a problem', onPressed: () => Problems.report()),
        ],
      ),
    );
  }
}

/// Shown on Today until the city is set: the times come from a guess based on
/// the phone's time zone, which can be hundreds of kilometres out. One tap
/// finds the phone, or the city can be chosen or the guess kept.
class _WhereCard extends StatefulWidget {
  const _WhereCard({required this.model});

  final TodayModel model;

  @override
  State<_WhereCard> createState() => _WhereCardState();
}

class _WhereCardState extends State<_WhereCard> {
  bool _busy = false;
  String? _error;

  Future<void> _locate() async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      widget.model.setLocation(await locateMe());
    } on PlaceError catch (e) {
      if (mounted) setState(() => _error = e.message);
    } catch (_) {
      if (mounted) setState(() => _error = 'Couldn’t find your location. Choose your city instead.');
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final m = widget.model;
    final city = m.location.city.isEmpty ? 'a nearby city' : m.location.city;
    return Container(
      margin: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 0, DhikrlyTokens.gutter, 20),
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(color: c.alt, borderRadius: BorderRadius.circular(DhikrlyTokens.radiusCard)),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text('Are these times for you?', style: DhikrlyType.title.copyWith(color: c.ink, fontSize: 18)),
          const SizedBox(height: 6),
          Text(
            'They’re for $city, a guess from your phone’s time zone. Prayer times change from city to city, '
            'so set where you are.',
            style: DhikrlyType.small.copyWith(color: c.ink2),
          ),
          if (_error != null) ...[
            const SizedBox(height: 8),
            Text(_error!, style: DhikrlyType.small.copyWith(color: c.danger)),
          ],
          const SizedBox(height: 14),
          BlockButton(label: _busy ? 'Finding you' : 'Use my location', onPressed: _busy ? null : _locate),
          const SizedBox(height: 8),
          BlockButton(
            label: 'Choose my city',
            kind: ButtonKind.secondary,
            onPressed: () => _open(context, PrayerSettingsPage(model: m)),
          ),
          const SizedBox(height: 4),
          QuietButton(label: 'Keep $city', muted: true, onPressed: () => m.setLocation(m.location)),
        ],
      ),
    );
  }
}
