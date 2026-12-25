# Dhikrly for Android

The Dhikrly app for Android phones, built with Flutter. It shares the website's
account, sync, colours and logo. The web app stays in React (the Next.js app at
the root of this repo).

## What's here

- `lib/theme/tokens.dart`: colours, radii, the logo's sky and the accent list,
  generated from the website's tokens. Don't edit it: change
  `app/swiss/tokens.css`, `app/swiss/accents.css` or `lib/accent.ts`, then run
  `node scripts/mobile/gen-tokens.mjs` from the repo root. A test fails if the
  two drift apart.
- `lib/theme/appearance.dart`: light, dark or match device, and the accent.
  They're saved under the same keys and in the same shape as on the web
  (`duas_settings_v3` → `themeMode`, `dhikrly_accent_v1`), so sync carries them
  between the app and the website.
- `lib/theme/app_theme.dart`: the Swiss design as a Flutter theme. Screens read
  colours with `context.colors` and text styles from `DhikrlyType`.
- `lib/ui/`: screens. `widgets.dart` holds the primitives (rows, section heads,
  state tiles, buttons, big numbers); build screens from those.
  `dhikrly_mark.dart` draws the D-sun mark.
- `lib/data/today_model.dart`: what Today shows, from `dhikrly_core`. Prayers
  ticked here are written to `salah_log_v1` and qaḍāʾ to
  `dhikrly_qada_tracker_v1`, the website's keys, so they sync both ways.
- The masjid finder and the Qur'an reader call the website's own API
  (`Config.webBase`), so the providers, filter and order, and the Qur'an
  script and translation, are the website's.
- `lib/services/`: what only the phone does. `reminders.dart` schedules prayer
  chimes and adhkār reminders with Android; `place.dart` is "Use my location";
  `phone.dart` talks to `MainActivity.kt` (the phone's time zone).
- `android_overlay/`: copied into the generated `android/` folder:
  `MainActivity.kt`; `PrayerWidget.kt`, the home-screen widget, which gets
  three days of times from the app and moves on to the next prayer by itself;
  the opening screen (the D-sun on the day sky, the night sky in dark mode);
  the status-bar D and the prayer chime
  (`res/raw/adhan_chime.ogg`, the website's chime, made by
  `tool/make_chime.py`).
- `assets/fonts/`: Inter for everything, and Amiri for the Qur'an, adhkār and
  duʿāʾ. Both are under the SIL Open Font License.
- `tool/setup_android.py`: sets up the `android/` folder that `flutter create`
  generates: the app's name, permissions, the reminder receivers, the files in
  `android_overlay/`, and the launcher icons, which come from
  `public/app-icons/android`.

## Build

The `android/` folder isn't kept in git. To make it and run the app:

    cd mobile
    flutter create --platforms=android --org com.stacknothing --project-name dhikrly .
    rm -f test/widget_test.dart
    python3 tool/setup_android.py
    flutter run

The package name is `com.stacknothing.dhikrly`. It can't change once the app is
on the Play Store.

## Checks

GitHub Actions (`.github/workflows/mobile.yml`) runs on every pull request that
touches the app. It checks that the colours match the website, runs
`flutter analyze` and `flutter test`, and builds a debug APK. You can download
the APK from the run's page to try it on a phone.
