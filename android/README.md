# Dhikrly Android — Native Sanctuary App

Official Android client for Dhikrly, built with modern Android standards, native hardware integrations, and 100% feature parity with the Dhikrly sanctuary ecosystem.

## 🌟 Key Features & Architecture

- **100% Feature Parity**: Delivers every single feature of the Dhikrly platform:
  - **Full Holy Qur’an**: Complete 114 Surahs, Ayah-by-Ayah reader, audio recitations (Mishary Alafasy, AbdulBaset), transliterations, translations, bookmarks, and offline downloads.
  - **Authentic Adhkār & Du‘ās**: Morning, Evening, After Ṣalāh, Sleep, Distress, Ruqyah, and Ḥiṣn al-Muslim collections with audio.
  - **Astronomical Ṣalāh Engine**: GPS/city-based precise prayer calculations, countdown timers, Makrūh prohibition windows, and Qadā debt tracker.
  - **10,000 Astaghfār & Tasbīḥ**: Dedicated tactile bead counters with multiplier steps (+1, +10, +33, +100, +1000).
  - **Qibla Compass & Masjids**: Device sensor-driven Ka‘bah direction compass and verified local mosque locator.
  - **Spiritual Analytics & Streaks**: Habit consistency scores, daily reflections, and prayer completion heatmaps.
  - **99 Names of Allāh, Ramaḍān & Zakāt**: Comprehensive Islamic tools for daily devotion and sacred pillars.
- **Native Edge-to-Edge UI**:
  - Immersive full-screen layout with themed status and navigation bars in Dhikrly’s authentic Sanctuary palette (`#041D1C` Midnight Surface, `#073B3A` Pine Teal, and pure `#000000` AMOLED dark mode).
  - Native Android `SwipeRefreshLayout` with `#0B6E4F` Forest Sanctuary spinner.
  - Native double-tap back button confirmation to prevent accidental app closes.
- **Hardware Haptic Bridge**:
  - Direct `@JavascriptInterface` bridge (`DhikrlyNativeBridge`) binding to Android’s `Vibrator` / `VibratorManager` (`VibrationEffect.createPredefined` & `createWaveform`).
  - Automatically polyfills `navigator.vibrate` so every bead tap, counter increment, and prayer check delivers tactile physical vibration without latency.
- **Exact Background Azān Engine**:
  - `AlarmManager.setExactAndAllowWhileIdle` paired with a high-priority Foreground Service (`AzanPlaybackService`) and `BOOT_COMPLETED` receiver for reliable Azān alarms even when the phone is locked or in deep Doze mode.
- **Jetpack Glance Home Screen Widget**:
  - Declarative Compose Glance widget (`PrayerGlanceWidget`) displaying next prayer countdown, 10k counter progress, and one-tap app launch.
- **Native Offline Sanctuary Fallback**:
  - If launched offline before any cache is established, the app presents an elegant native sanctuary fallback with an interactive offline Tasbīḥ counter, ensuring the user is never stranded on a blank error page.
- **Continuous CI/CD Rebuild Pipeline**:
  - GitHub Actions automatically rebuilds and publishes the native APK on every commit and merge to `main`.

## 🛠️ Project Structure

```
android/
├── app/
│   ├── build.gradle.kts           # App module configuration, dependencies, and ViewBinding
│   ├── src/main/
│   │   ├── AndroidManifest.xml    # Permissions, receivers, services, widget metadata
│   │   ├── java/com/dhikrly/app/
│   │   │   ├── DhikrlyApplication.kt  # Notification channels setup
│   │   │   ├── MainActivity.kt        # Edge-to-edge native WebView shell with offline fallback
│   │   │   ├── bridge/                # DhikrlyNativeBridge: haptics, exact azan, share, toast
│   │   │   ├── alarm/                 # AlarmManager scheduler, receiver & foreground service
│   │   │   ├── data/local/            # Room DB, DAOs, Entity definitions
│   │   │   ├── data/sync/             # Supabase client provider & live network sync manager
│   │   │   ├── ui/theme/              # Design system tokens (Pine Teal, Forest Sanctuary, etc.)
│   │   │   └── widget/                # Jetpack Glance home screen widget
│   │   └── res/
│   │       ├── layout/activity_main.xml # Native shell with SwipeRefresh & offline sanctuary
│   │       ├── values/themes.xml        # Light theme styling
│   │       ├── values-night/themes.xml  # AMOLED dark theme styling
│   │       └── mipmap-*/                # Native app launcher icons
├── gradle/libs.versions.toml      # Dependency Version Catalog
├── build.gradle.kts               # Root build script
├── settings.gradle.kts            # Project settings
└── gradle.properties
```

## 🚀 Testing Locally

### 1. Direct ADB Installation of Precompiled Binary
```bash
adb install -r public/downloads/dhikrly-android.apk
```

### 2. Local Gradle Build (Requires JDK 17)
```bash
cd android
./gradlew assembleDebug
./gradlew installDebug
```
