# Publishing Dhikrly on Google Play

The Android app ships two ways:

- **GitHub APK** (`apk.yml`): built on every push to develop or main with a new version in `mobile/assets/whats_new.json`. It updates itself from GitHub releases and asks for `REQUEST_INSTALL_PACKAGES`.
- **Google Play bundle** (`play.yml`): run by hand from the Actions tab. No self-updater, no install permission. Version codes start at 100001 so they never clash with the APK's.

A phone should get Dhikrly from one of the two. Play re-signs bundles with its own key (Play App Signing), so a Play install and a GitHub APK can't update each other.

## One-time setup in Play Console

1. Create the app: name **Dhikrly**, default language English, App, Free.
2. Package name comes from the first bundle: `com.stacknothing.dhikrly`.
3. Play App Signing: keep the default (Google holds the app signing key; the `KEYSTORE_BASE64` key becomes the upload key).
4. New personal developer accounts must run a **closed test with at least 12 testers for 14 days in a row** before production access. Start this first, it is the longest step.

## Each release

1. Merge to develop as usual (the version in `pubspec.yaml`, `config.dart` and `whats_new.json`).
2. Actions, **Android for Google Play**, Run workflow on the branch you want.
3. Download `dhikrly-play-aab` from the run and upload `dhikrly.aab` to the track (closed testing first).
4. Release notes: copy the newest entry of `whats_new.json`.

## Store listing

- **Short description** (80 characters max): Prayer times, the Qur’an and your adhkār, in one calm app.
- **Full description**:

  Dhikrly brings prayer, the Qur’an and remembrance together, without ads.

  Prayer: accurate times for your location with ten calculation methods and Ḥanafī or standard Asr, a chime when each prayer begins, a log of the five prayers and qaḍāʾ to make up, your masjid’s iqāmah, the qibla and masjids near you on a map.

  Qur’an: read every sūrah with translation, listen to five reciters with the word being recited highlighted, keep playing from the notification, and save recitations to listen offline.

  Remembrance: morning and evening adhkār from Ḥiṣn al-Muslim, a tasbīḥ counter, duʿāʾ for daily situations, the 99 Names and sunnah practices with their hadith.

  Seasons and tools: Ramadan with suhoor and iftar times and a fasting tracker, a zakāt calculator, an ʿUmrah guide, and a halal ingredient check.

  Sign in to keep everything the same on your phone and on dhikrly.com. Or use it without an account: it all works on the phone.

- **Category**: Lifestyle. **Tags**: religion, prayer.
- **Graphics**: 512×512 icon from `public/app-icons/android`, a 1024×500 feature graphic, and 2 to 8 phone screenshots (Today, Prayer, Qur’an reader, Adhkār, Settings).
- **Contact**: nazrul@nazrulislam.dev. **Privacy policy**: https://dhikrly.com/privacy

## Content rating

Fill in the IARC questionnaire honestly: reference/religious content, no violence, no user-to-user communication, no gambling. Expected rating: Everyone / PEGI 3.

## Target audience

18 and over is simplest (13+ also works). Don't select under-13 groups: that brings the Families policy.

## Permissions to declare

| Permission | Why Dhikrly needs it |
| --- | --- |
| Location (fine and coarse), while using the app | Prayer times, the qibla and masjids near you |
| Camera | Scanning a barcode in Halal check |
| Notifications, exact alarms, boot completed | Prayer chimes and reminders on the minute, kept after a restart |
| Foreground service, media playback | Qur’an recitation keeps playing with the screen off and shows in the notification |

Play asks for a **foreground service declaration** for media playback: choose "Media playback" and attach a short screen recording of starting recitation, locking the phone and controlling it from the notification.

Exact alarms use `SCHEDULE_EXACT_ALARM` (the person allows it in Settings), not the restricted `USE_EXACT_ALARM`, so no extra declaration is needed.

## Data safety form

| Data | Collected | Shared | Purpose | Notes |
| --- | --- | --- | --- | --- |
| Email address | Yes, only with an account | No | Account management | Supabase sign-in, email or Google |
| Name | Yes, only with Google sign-in | No | Account management | From the Google profile |
| App activity (prayer log, adhkār progress, settings) | Yes, only with an account | No | App functionality | Synced to the account; without an account it stays on the phone |
| Approximate and precise location | Yes | No | App functionality | Used on the phone for prayer times. The place name is looked up from coordinates with BigDataCloud and OpenStreetMap; nothing is stored with the account except the chosen city |
| Photos or video (camera) | No | No | | Barcodes are read on the phone |
| Crash logs | No | No | | Kept on the phone; sent only if the person emails a report |

- Data is encrypted in transit: **Yes** (HTTPS).
- People can ask for their data to be deleted: **Yes**. In the app: More, Settings, Delete account (opens dhikrly.com). Web link for the form: https://app.dhikrly.com/settings
- No ads, no analytics SDKs.

## Before each production release

- Install the closed-testing build on a phone without the GitHub APK and check sign-in with Google, a prayer chime, recitation from the notification and offline playback.
- Check the Pre-launch report in Play Console for crashes.
