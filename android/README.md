# Dhikrly Android — Native Kotlin & Jetpack Compose

Native Android client for Dhikrly, built with modern Android development standards.

## 🌟 Key Architectural Features

- **Material You Dynamic Theming**: Wallpaper-based dynamic color on Android 12+ (API 31+) with fallback to Dhikrly’s 5-color Sacred Forest palette (`#073B3A` Pine Teal, `#0B6E4F` Forest Sanctuary, `#08A045` Sunnah Green, `#6BBF59` Apple Sage, `#DDB771` Antique Gold) and pure AMOLED black mode.
- **Exact Background Azan Engine**: `AlarmManager.setExactAndAllowWhileIdle` paired with a high-priority Foreground Service and `BOOT_COMPLETED` receiver for reliable prayer Azans even in deep Doze mode.
- **Jetpack Glance Widgets**: Declarative Compose-driven Home Screen and Lock Screen widgets for live prayer countdowns and 10,000 Istighfār quick-counters.
- **Offline-First Room DB + Supabase**: Local SQLite Room database acting as the single source of truth, with automatic delta synchronization to Supabase upon network reconnection.
- **10,000 Istighfār Sanctuary**: Full-screen immersive distraction-free focus mode with tactile haptic feedback and volume-button blind counting.

## 🛠️ Project Structure

```
android/
├── app/
│   ├── build.gradle.kts           # App module configuration & dependencies
│   ├── src/main/
│   │   ├── AndroidManifest.xml    # Permissions, receivers, services, widget metadata
│   │   ├── java/com/dhikrly/app/
│   │   │   ├── DhikrlyApplication.kt
│   │   │   ├── MainActivity.kt
│   │   │   ├── alarm/             # Exact AlarmManager scheduler, receiver & foreground service
│   │   │   ├── data/local/        # Room DB, DAOs, Entity definitions
│   │   │   ├── data/sync/         # Supabase client provider & live network sync manager
│   │   │   ├── feature/istighfar/ # 10,000 Istighfar Compose screen & tactile haptics
│   │   │   ├── ui/theme/          # M3 Dynamic color tokens, theme & typography
│   │   │   └── widget/            # Jetpack Glance home screen widgets
│   │   └── res/                   # Resource configs, themes, and widget provider xml
├── gradle/libs.versions.toml      # Version Catalog
├── build.gradle.kts               # Root build script
├── settings.gradle.kts            # Project settings
└── gradle.properties
```

## 🚀 Opening in Android Studio

1. Open Android Studio (Ladybug or newer recommended).
2. Select **Open** and choose the `android/` directory.
3. Sync Gradle and run on an Android 12+ emulator or physical device.
