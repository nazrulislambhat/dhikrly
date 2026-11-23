# Dhikrly Android — Native Kotlin & Jetpack Compose

Native Android client for Dhikrly, built with modern Android development standards, Jetpack Compose, Material 3 Dynamic Theming, and local-first offline synchronization.

---

## 🌟 Key Architectural Features

- **Material You Dynamic Theming**: Wallpaper-based dynamic color on Android 12+ (API 31+) with fallback to Dhikrly’s 5-color Sacred Forest palette (`#073B3A` Pine Teal, `#0B6E4F` Forest Sanctuary, `#08A045` Sunnah Green, `#6BBF59` Apple Sage, `#DDB771` Antique Gold) and pure AMOLED black mode.
- **Exact Background Azan Engine**: `AlarmManager.setExactAndAllowWhileIdle` paired with a high-priority Foreground Service and `BOOT_COMPLETED` receiver for reliable prayer Azans even in deep Doze mode.
- **Jetpack Glance Widgets**: Declarative Compose-driven Home Screen and Lock Screen widgets for live prayer countdowns and 10,000 Istighfār quick-counters.
- **Offline-First Room DB + Supabase**: Local SQLite Room database acting as the single source of truth, with automatic delta synchronization to Supabase upon network reconnection.
- **Full Sanctuary Suite**:
  - **Adhkār & Digital Tasbīḥ**: Authentic Morning and Evening remembrances with full Arabic vocalization, transliteration, and interactive bead counting with real tactile haptics (`VibrationEffect`).
  - **Ṣalāh Schedule**: 5 daily prayers + Sunrise with countdown and proscribed Makrooh window alerts.
  - **10,000 Istighfār Sanctuary**: Immersive focus mode with step multipliers (`+1`, `+10`, `+33`, `+100`, `+1000`) and streak persistence.
  - **Sanctuary Settings**: Theme switching, prayer calculation methods (MWL, ISNA, Umm al-Qura, Karachi), and 100% Halal Khidmah pledge.

---

## 🧪 Testing the Android App Locally (Before Pushing)

### Option 1: Fast Direct ADB Install to Physical Phone (Recommended)
If you have an Android device and `adb` installed:

1. **Enable USB Debugging on your phone**:
   - Go to **Settings** > **About Phone** > tap **Build Number** 7 times.
   - Go to **Settings** > **Developer Options** > enable **USB Debugging**.
2. **Connect your phone to your Mac via USB**.
3. **Install the pre-compiled APK directly**:
   ```bash
   adb install -r public/downloads/dhikrly-android.apk
   ```
4. **Launch the app via ADB**:
   ```bash
   adb shell am start -n com.dhikrly.app/.MainActivity
   ```

---

### Option 2: Build & Compile from Source via Command Line
To compile Kotlin bytecode directly on your local machine:

1. **Install JDK 17** (one-time setup):
   ```bash
   brew install openjdk@17
   sudo ln -sfn /opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk /Library/Java/JavaVirtualMachines/openjdk-17.jdk
   ```
2. **Build the Debug APK**:
   ```bash
   cd android
   ./gradlew assembleDebug
   ```
   The compiled APK will be generated at:
   `android/app/build/outputs/apk/debug/app-debug.apk`

3. **Install directly to a connected device or running emulator**:
   ```bash
   ./gradlew installDebug
   ```

---

### Option 3: Visual Testing with Android Studio & Emulators

1. Install Android Studio:
   ```bash
   brew install --cask android-studio
   ```
2. Open Android Studio > **Open** > Select the `android/` directory.
3. Open **Device Manager** and create an Android Virtual Device (AVD), such as a Pixel 8 or Pixel 9 running API 34 or API 35.
4. Click the green **Run (▶)** button to deploy and test live with full layout inspection, logcat, and dynamic color previewing.

---

### Option 4: Automated CI Testing on Feature Branches
You do **not** need to push to `main` to build an official release:
1. Push any changes to the `android` branch (`git push origin android`).
2. GitHub Actions (`.github/workflows/build-android-apk.yml`) will automatically compile the APK on `ubuntu-latest`.
3. Download the built APK from the GitHub Actions run artifact or the [Release page](https://github.com/nazrulislambhat/dhikrly/releases/tag/android-latest).
4. Verify on your phone, then merge the pull request into `main`.

---

## 🛠️ Project Structure

```
android/
├── app/
│   ├── build.gradle.kts           # App module configuration & dependencies
│   ├── src/main/
│   │   ├── AndroidManifest.xml    # Permissions, receivers, services, widget metadata
│   │   ├── java/com/dhikrly/app/
│   │   │   ├── DhikrlyApplication.kt
│   │   │   ├── MainActivity.kt    # Root Scaffold with Material 3 NavigationBar
│   │   │   ├── alarm/             # Exact AlarmManager scheduler, receiver & foreground service
│   │   │   ├── data/local/        # Room DB, DAOs, Entity definitions
│   │   │   ├── data/sync/         # Supabase client provider & live network sync manager
│   │   │   ├── feature/
│   │   │   │   ├── adhkar/        # Morning/Evening Adhkar & Digital Tasbih screen
│   │   │   │   ├── salah/         # 5 daily prayers, countdown & Makrooh alerts screen
│   │   │   │   ├── istighfar/     # 10,000 Istighfar Compose screen & tactile haptics
│   │   │   │   └── settings/      # Sanctuary settings, theming & Halal Khidmah pledge
│   │   │   ├── ui/theme/          # M3 Dynamic color tokens, theme & typography
│   │   │   └── widget/            # Jetpack Glance home screen widgets
│   │   └── res/                   # Drawables, mipmaps, themes, and widget provider xml
├── gradle/
│   ├── wrapper/                   # Gradle wrapper script & jar
│   └── libs.versions.toml         # Version Catalog
├── build.gradle.kts               # Root build script
├── settings.gradle.kts            # Project settings
└── gradle.properties
```

---

## 🔄 Automated CI/CD Release Engine
When merged to `main`, GitHub Actions (`.github/workflows/build-android-apk.yml`):
1. Sets up JDK 17 and Android SDK 35.
2. Compiles the native APK via `./gradlew assembleDebug`.
3. Publishes the updated APK and SHA-256 checksum to GitHub Releases under tag `android-latest`.
4. Automatically synchronizes the binary into `public/downloads/dhikrly-android.apk` so the web downloads page always serves the latest build.
