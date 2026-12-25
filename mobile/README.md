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
- `lib/ui/`: screens. `dhikrly_mark.dart` draws the D-sun mark.
- `assets/fonts/`: Inter for everything, and Amiri for the Qur'an, adhkār and
  duʿāʾ. Both are under the SIL Open Font License.
- `tool/setup_android.py`: sets up the `android/` folder that `flutter create`
  generates: the app's name, permissions and the launcher icons, which come from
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
