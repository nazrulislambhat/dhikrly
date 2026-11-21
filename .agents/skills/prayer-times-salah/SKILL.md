---
name: prayer-times-salah
description: >-
  Details astronomical calculation methods, ephemeris logic, Makrūh windows, and Qada tracking for Dhikrly.
  Use when modifying Ṣalāh schedules, Azān notifications, or prayer settings.
---

# Ṣalāh Times, Ephemeris & Prayer Schedules

Dhikrly calculates high-precision Islamic prayer times locally offline using astronomical ephemeris formulas.

## Calculation Methods & Jurisprudence

Dhikrly supports major global Islamic calculation conventions in [`lib/prayerTimes.ts`](file:///Users/nazrul/code/dhikrly/lib/prayerTimes.ts):

- **Karachi** (University of Islamic Sciences, Karachi): Fajr 18°, Isha 18°.
- **MWL** (Muslim World League): Fajr 18°, Isha 17°.
- **ISNA** (Islamic Society of North America): Fajr 15°, Isha 15°.
- **Makkah** (Umm al-Qura University): Fajr 18.5°, Isha 90 min after Maghrib (120 min in Ramadan).
- **Egypt** (Egyptian General Authority of Survey): Fajr 19.5°, Isha 17.5°.
- **Tehran** (Institute of Geophysics, University of Tehran): Fajr 17.7°, Isha 14°, Maghrib 4.5°.
- **Jafari** (Shia Ithna Ashari): Fajr 16°, Isha 14°, Maghrib 4°.

### ‘Asr Juristic Methods
- **Standard (Shafi'i, Maliki, Hanbali)**: Shadow equals object length ($1 \times \text{length}$).
- **Hanafi**: Shadow equals twice object length ($2 \times \text{length}$).

## Makrūh (Forbidden) Prayer Windows

[`lib/makroohTimes.ts`](file:///Users/nazrul/code/dhikrly/lib/makroohTimes.ts) calculates three forbidden/disliked times when voluntary (nafl) prayer is prohibited:

1. **Sunrise window**: From sunrise until the sun has risen the height of a spear (~15–20 minutes after sunrise).
2. **Solar Noon (Zawaal / Istiwā’)**: Exactly when the sun is at its zenith until it moves past the meridian (~5–10 minutes before Dhuhr).
3. **Sunset window**: From when the sun turns pale yellow until sunset (~15–20 minutes before Maghrib, except for that day's Asr if delayed).

## Storage & Notifications

- Settings stored in `salah_settings_v1` via [`lib/salahStorage.ts`](file:///Users/nazrul/code/dhikrly/lib/salahStorage.ts).
- Missed prayers (Qada) tracked in `qada_tracker_v1` via [`lib/qadaStorage.ts`](file:///Users/nazrul/code/dhikrly/lib/qadaStorage.ts).
- Azān notifications scheduled via Service Worker & Web Push in [`lib/azanNotificationService.ts`](file:///Users/nazrul/code/dhikrly/lib/azanNotificationService.ts).
