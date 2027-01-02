import 'dart:async';
import 'dart:convert';

import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/widgets.dart';

import '../services/adhan.dart';
import '../services/phone.dart';
import '../services/reminders.dart';
import 'app_storage.dart';

/// Everything the Today screen shows, kept current: the place and its prayer
/// times, the part of the day, today's ticked prayers, qaḍāʾ and reminders.
/// Reads and writes the same keys as the website, so a prayer ticked on the
/// phone shows on dhikrly.com and the reverse.
class TodayModel extends ChangeNotifier with WidgetsBindingObserver {
  TodayModel({required this.storage, required this.reminders, Stream<Set<String>>? applied, DateTime Function()? clock})
    : _clock = clock ?? DateTime.now {
    _appliedSub = applied?.listen(_onApplied);
  }

  final AppStorage storage;
  final Reminders reminders;
  final DateTime Function() _clock;
  StreamSubscription<Set<String>>? _appliedSub;
  Timer? _tick;
  String? _zone;
  String? _timesFor;

  late DateTime now;
  late SalahSettings settings;
  late SalahLocation location;
  bool guessed = true;
  DayPrayerTimes? today;
  DayPrayerTimes? tomorrow;
  DayPeriodState? period;
  CurrentAndNext? prayer;
  MakroohStatus? makrooh;
  Map<String, Object?> day = const {};
  late QadaState qada;
  late PrayerAlerts alerts;
  late AdhkarReminders adhkar;
  late ExtraReminders extra;

  /// The prayer just ticked from the hero, so it can offer Undo for a moment.
  PrayerName? justMarked;
  Timer? _justMarkedTimer;

  Future<void> start() async {
    _zone = await Phone.timeZone();
    _load();
    WidgetsBinding.instance.addObserver(this);
    _tick = Timer.periodic(const Duration(seconds: 15), (_) => _advance());
    unawaited(_schedule());
    unawaited(takeWidgetTaps());
  }

  /// With the app closed (lib/main.dart backgroundRefresh): works the times
  /// out and plans the reminders and widgets again, then stops.
  Future<void> refreshInBackground() async {
    _zone = await Phone.timeZone();
    _load();
    await _schedule();
    await showTasbihOnWidget();
  }

  // ── The tasbīḥ widget ────────────────────────────────────────────────────

  static const tasbihCounterKey = 'tasbih_counter_v1';

  /// Moves when widget taps are added, so an open Tasbīḥ screen reloads.
  static final tasbihTaken = ValueNotifier<int>(0);

  /// Adds the taps made on the tasbīḥ widget to the count (and the lifetime
  /// total), then shows the widget the count as it now stands.
  Future<void> takeWidgetTaps() async {
    final n = await Phone.takeTasbihTaps();
    if (n > 0) {
      final r = tasbihAfterTaps(storage.read(tasbihCounterKey), n);
      storage.write(tasbihCounterKey, r.stored);
      storage.write(tasbihLifetimeKey, lifetimeOf(storage.read(tasbihLifetimeKey)) + n);
      tasbihTaken.value++;
    }
    await showTasbihOnWidget();
  }

  Future<void> showTasbihOnWidget() =>
      Phone.updateTasbihWidget(jsonEncode(tasbihWidgetState(storage.read(tasbihCounterKey))));

  // ── Reading ──────────────────────────────────────────────────────────────

  void _load() {
    now = _clock();
    settings = SalahSettings.fromStored(storage.read(salahSettingsKey));
    final saved = settings.location;
    guessed = saved == null;
    location = saved ?? locationForTimeZone(_zone);
    qada = QadaState.fromStored(storage.read(qadaKey), now: now);
    alerts = PrayerAlerts.fromStored(storage.read(prayerAlertsKey));
    adhkar = AdhkarReminders.fromStored(storage.read(adhkarRemindersKey));
    extra = ExtraReminders.fromStored(storage.read(extraRemindersKey));
    _timesFor = null;
    _advance(notify: false);
    notifyListeners();
  }

  DayPrayerTimes timesOn(DateTime localDay) => calculatePrayerTimes(
    latitude: location.lat,
    longitude: location.lng,
    date: CivilDate(localDay.year, localDay.month, localDay.day),
    method: settings.method,
    asrMethod: settings.asrMethod,
  );

  /// Moves the clock on; works the day's times out again on a new local day.
  void _advance({bool notify = true}) {
    now = _clock();
    final key = '${now.year}-${now.month}-${now.day}';
    if (_timesFor != key) {
      _timesFor = key;
      today = timesOn(now);
      tomorrow = timesOn(DateTime(now.year, now.month, now.day + 1));
    }
    final t = today!;
    final khutbah = isFridayNow ? timeOnDate(_khutbahTime(), now) : null;
    period = resolveDayPeriod(now: now, today: t, tomorrow: tomorrow, fridayKhutbah: khutbah);
    prayer = getCurrentAndNextPrayer(t, now);
    makrooh = checkMakroohStatus(t, now, asrMethod: settings.asrMethod);
    day = normalizeDayLog(allLogs(storage.read(salahLogKey))[dayKey(now)], dayKey(now));
    if (notify) notifyListeners();
  }

  bool get isFridayNow => now.weekday == DateTime.friday;

  /// Your masjid (the chosen one of settings.localMasjids), or null.
  Map<String, Object?>? get masjid {
    final list = settings.raw['localMasjids'];
    final masjids = list is List
        ? list.whereType<Map>().map((m) => m.cast<String, Object?>()).toList()
        : const <Map<String, Object?>>[];
    if (masjids.isEmpty) return null;
    final id = settings.raw['selectedMasjidId'];
    return masjids.firstWhere((m) => m['id'] == id, orElse: () => masjids.first);
  }

  /// The iqamah time ("HH:mm") your masjid has for [p], if any.
  String? iqamahOf(PrayerName p) {
    final t = (masjid?['timings'] as Map?)?[p.name];
    final v = t is Map ? t['iqamahTime'] : null;
    return v is String && v.isNotEmpty ? v : null;
  }

  /// The active local masjid's Friday time, as the website reads it.
  String? _khutbahTime() {
    final raw = settings.raw;
    final list = raw['localMasjids'];
    final masjids = list is List ? list.whereType<Map>().toList() : const <Map>[];
    if (masjids.isEmpty) return null;
    final id = raw['selectedMasjidId'];
    final m = masjids.firstWhere((m) => m['id'] == id, orElse: () => masjids.first);
    final dhuhr = (m['timings'] as Map?)?['dhuhr'];
    if (dhuhr is! Map) return null;
    final v = dhuhr['iqamahTime'] ?? dhuhr['azanTime'];
    return v is String && v.isNotEmpty ? v : null;
  }

  PrayerStatus? statusOf(PrayerName p) => PrayerStatus.parse((day['prayers'] as Map?)?[p.name]);

  int get prayedCount => PrayerName.values.where((p) => isPrayed(statusOf(p))).length;

  // ── Changing ─────────────────────────────────────────────────────────────

  void setPrayed(PrayerName p, bool prayed, {bool fromHero = false}) {
    final key = dayKey(now);
    storage.write(salahLogKey, withPrayer(storage.read(salahLogKey), key, p, prayed ? PrayerStatus.prayed : null));
    _justMarkedTimer?.cancel();
    justMarked = prayed && fromHero ? p : null;
    if (justMarked != null) {
      _justMarkedTimer = Timer(const Duration(milliseconds: 3500), () {
        justMarked = null;
        notifyListeners();
      });
    }
    _advance();
  }

  /// Prayed in congregation, from the masjid finder.
  void setJamah(PrayerName p) {
    storage.write(salahLogKey, withPrayer(storage.read(salahLogKey), dayKey(now), p, PrayerStatus.jamah));
    _advance();
  }

  void setLocation(SalahLocation l) => _saveSettings(settings.copyWith(location: l));

  /// Saves the settings with some of the website's fields changed (such as
  /// localMasjids and selectedMasjidId), keeping the rest.
  void setSettingsFields(Map<String, Object?> fields) => _saveSettings({...settings.copyWith(), ...fields});

  /// A day of the log changed (sunnah, nafl, tahajjud or a past prayer).
  void saveLog(Map<String, Object?> logs) {
    storage.write(salahLogKey, logs);
    _advance();
  }

  void setMethod(CalcMethod m) => _saveSettings(settings.copyWith(method: m));
  void setAsrMethod(AsrMethod m) => _saveSettings(settings.copyWith(asrMethod: m));

  void _saveSettings(Map<String, Object?> next) {
    storage.write(salahSettingsKey, next);
    _load();
    unawaited(_schedule());
  }

  /// "I fasted today" on the ifṭār notification: "fasted:<year>:<day>".
  void markFastedFrom(String payload) {
    final parts = payload.split(':');
    if (parts.length != 3 || parts[0] != 'fasted') return;
    final year = int.tryParse(parts[1]);
    final day = int.tryParse(parts[2]);
    if (year == null || day == null || day < 1 || day > 30) return;
    final r = markFast(
      tracker: storage.read(ramadanTrackerKey),
      qada: storage.read(qadaKey),
      day: day,
      year: year,
      mark: FastMark.fasted,
    );
    storage.write(ramadanTrackerKey, r.tracker);
    if (qadaFasts(r.qada) != qada.fasts) {
      changeQada(QadaState.fromStored(r.qada, now: _clock()));
    } else {
      notifyListeners();
    }
  }

  void changeQada(QadaState next) {
    storage.write(qadaKey, next.toStored(_clock()));
    qada = QadaState.fromStored(storage.read(qadaKey), now: _clock());
    notifyListeners();
  }

  void setPrayerAlert(PrayerName p, bool on) {
    storage.write(prayerAlertsKey, alerts.toggled(p, on).toStored());
    alerts = PrayerAlerts.fromStored(storage.read(prayerAlertsKey));
    notifyListeners();
    unawaited(_schedule());
  }

  /// Al-Kahf, tahajjud, suhoor and iftar, and the chime's timing and sound.
  /// This phone's adhān (lib/services/adhan.dart).
  AdhanPrefs get adhan => AdhanPrefs.fromStored(storage.read(adhanKey));

  void setAdhan(AdhanPrefs next) {
    storage.write(adhanKey, next.toStored());
    notifyListeners();
    unawaited(_schedule());
  }

  /// After a voice finishes downloading: set the adhāns with it.
  void adhanFilesChanged() => unawaited(_schedule());

  void setExtraReminders(ExtraReminders next) {
    storage.write(extraRemindersKey, next.toStored());
    extra = ExtraReminders.fromStored(storage.read(extraRemindersKey));
    notifyListeners();
    unawaited(_schedule());
  }

  SunnahReminders get sunnah => SunnahReminders.fromStored(storage.read(sunnahRemindersKey));

  void setSunnahReminders(SunnahReminders next) {
    storage.write(sunnahRemindersKey, next.toStored());
    notifyListeners();
    unawaited(_schedule());
  }

  void setAdhkarReminders({bool? morningEnabled, String? morningTime, bool? eveningEnabled, String? eveningTime}) {
    storage.write(
      adhkarRemindersKey,
      adhkar.copyWith(
        morningEnabled: morningEnabled,
        morningTime: morningTime,
        eveningEnabled: eveningEnabled,
        eveningTime: eveningTime,
      ),
    );
    adhkar = AdhkarReminders.fromStored(storage.read(adhkarRemindersKey));
    notifyListeners();
    unawaited(_schedule());
  }

  Timer? _scheduleTimer;
  Completer<void>? _scheduleDone;
  String? _widgetJson;

  /// Reminders and the widget, worked out again a moment after the last
  /// change, so a burst of changes (a sync, a resume) does it once.
  Future<void> _schedule() async {
    _scheduleTimer?.cancel();
    final done = _scheduleDone ??= Completer<void>();
    _scheduleTimer = Timer(const Duration(milliseconds: 600), () async {
      _scheduleDone = null;
      try {
        reminders.phoneSound = extra.phoneSound;
        reminders.suhoorAlarm = extra.suhoorAlarm;
        reminders.adhan = adhan;
        await reminders.reschedule(
          planReminders(
            now: _clock(),
            // A week ahead, so reminders keep coming if the app isn't
            // opened for a few days; each opening tops it up again.
            days: 7,
            timesFor: timesOn,
            alerts: alerts,
            adhkar: adhkar,
            extra: extra,
            sunnah: SunnahReminders.fromStored(storage.read(sunnahRemindersKey)),
          ),
        );
        // The home-screen widget gets the same times, three days ahead.
        final json = jsonEncode(widgetSchedule(now: _clock(), timesFor: timesOn, city: location.city));
        if (json != _widgetJson) {
          _widgetJson = json;
          await Phone.updateWidget(json);
        }
      } finally {
        done.complete();
      }
    });
    return done.future;
  }

  // ── Keeping current ──────────────────────────────────────────────────────

  void _onApplied(Set<String> keys) {
    if (keys.contains(salahLogKey) || keys.contains(qadaKey)) _load();
    // Settings from another device: the location and method change the
    // times, and the reminders follow.
    if (keys.contains(salahSettingsKey) ||
        keys.contains(prayerAlertsKey) ||
        keys.contains(extraRemindersKey) ||
        keys.contains(sunnahRemindersKey)) {
      _load();
      unawaited(_schedule());
    }
    if (keys.contains(tasbihCounterKey)) unawaited(showTasbihOnWidget());
    if (keys.contains(adhkarRemindersKey)) {
      adhkar = AdhkarReminders.fromStored(storage.read(adhkarRemindersKey));
      notifyListeners();
      unawaited(_schedule());
    }
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    // Leaving: the widget shows the count as the app left it.
    if (state == AppLifecycleState.paused) unawaited(showTasbihOnWidget());
    if (state != AppLifecycleState.resumed) return;
    unawaited(takeWidgetTaps());
    // Back on screen: the time zone or the day may have changed meanwhile.
    unawaited(() async {
      _zone = await Phone.timeZone() ?? _zone;
      _load();
      await reminders.refreshStatus();
      await _schedule();
    }());
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _tick?.cancel();
    _scheduleTimer?.cancel();
    _justMarkedTimer?.cancel();
    unawaited(_appliedSub?.cancel());
    super.dispose();
  }
}
