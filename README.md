# Dhikrly — ذِكْرلي

![Dhikrly Preview](https://raw.githubusercontent.com/nazrulislambhat/dhikrly/main/public/dhikrly-cover-4k.svg)

> **Modern Islamic Lifestyle, Worship & Mindfulness Web App & PWA.**
> Complete with Adhkār, Ṣalāh, Qur’an reader & audio memorization tooling, Jumu'ah Mode, Zakāt & Nisāb calculator, Halal scanner, Qadā tracker, Qibla compass, and cross-device sync.

**Live App:** [https://dhikrly.com](https://dhikrly.com) · **Platform:** Web, Installable PWA & Native Android (.apk) · **Pricing:** 100% Free & Ad-Free (Ṣadaqah Jāriyah)

---

## 📸 App Screenshots

### Desktop & Web Sanctuary
| 🕌 Daily Ṣalāh Hub & Mosque Schedule | ⏱️ Live Desktop Sanctuary Workspace |
| :---: | :---: |
| <img src="public/screenshots/desktop-salah-hub.png" alt="Daily Salah Hub" width="540" /> | <img src="public/screenshots/desktop-hero-sanctuary.png" alt="Live Desktop Sanctuary" width="540" /> |

| 🎨 Theme Engine & Sanctuary Presets | 🔍 Halal Food & E-Number Scanner |
| :---: | :---: |
| <img src="public/screenshots/desktop-settings-theme.jpg" alt="Theme Engine and Presets" width="540" /> | <img src="public/screenshots/desktop-halal-scanner.jpg" alt="Halal Food Scanner" width="540" /> |

### Mobile PWA (iOS & Android)
| 🕌 Mobile Ṣalāh & Countdown | 📿 Daily Adhkār & Khushū' Flow | 🤲 Tactile Prayer Sliders |
| :---: | :---: | :---: |
| <img src="public/screenshots/mobile-salah-dashboard.jpg" alt="Mobile Salah Countdown" width="320" /> | <img src="public/screenshots/mobile-adhkar-flow.jpg" alt="Mobile Adhkar Flow" width="320" /> | <img src="public/screenshots/mobile-salah-prayers.png" alt="Mobile Prayer Cards" width="320" /> |

---

## ✨ Features Overview

### 🕌 1. Jumu'ah Mode
- **Automatic Friday Detection**: Automatically surfaces every Friday (from Thursday Maghrib until Friday Maghrib) with an on-demand preview toggle for testing anytime.
- **8 Sunan Checklist**:
  1. *Ghusl* (Full ritual bath)
  2. *Siwāk / Miswak* (Oral purification)
  3. *Clean Garments & ‘Itr / Perfume*
  4. *Surah Al-Kahf* (One-tap launcher directly into the Qur'an reader)
  5. *Abundant Salawāt* (Interactive $100\times$ counter with milestone feedback)
  6. *Early Arrival at the Masjid* (Prior to the Imām ascending the Minbar)
  7. *Quiet Attentiveness during the Khutbah*
  8. *Du’ā during the Hour of Response*
- **Prayer & Du’ā Timing**: Displays local Jumu'ah prayer time and calculates *Sa'at al-Istijābah* (the accepted du'ā window between ‘Asr and sunset).

### 📖 2. Holy Qur’an Reader, WBW & Memorization (Hifz) Tools
- **Complete 114 Surahs**: Offline-ready catalog with Indo-Pak script, Uthmani script, and authentic English translations.
- **Mushaf & Verse Reader Views**: Switch effortlessly between compact Mushaf pages (Indo-Pak script) and structured verse-by-verse view.
- **Word-by-Word (WBW) Translation & Isolated Audio**: Tap individual Arabic words to view root meanings, transliteration, English definitions, and listen to isolated word pronunciations directly via audio CDN.
- **Hifz Recite Mode (Active Memorization)**: Toggleable veiling that blurs upcoming verses until tapped, allowing users to recite from memory and test recall. Includes *"Reveal Next"*, *"Reveal All"*, and per-verse re-hiding.
- **Audio Repeat & Verse Range Looping**:
  - Repeat single Ayahs $N$ times ($1\times, 3\times, 5\times, 10\times, \infty$).
  - Verse Range Looping: Specify verse intervals (e.g. Ayah 1 to 5) and cycle repetitions for memorization rhythm.
- **Reciters & Audio Player**: Multiple world-renowned Qāriʾs with real-time word highlighting, variable playback rates ($0.5\times$ to $2\times$), and responsive timeline scrubbing.

### 📊 3. Qur’an Reading Tracker & Khatm Insights
- **Reading Logs**: Log exact Surahs and Ayahs read offline or online with reflections and timestamps.
- **Offline Surah Checklists**: Check off completed Surahs with batch presets (*+ First 5 Surahs*, *+ Juz 30*).
- **Spiritual Analytics**: Interactive Khatm progress percentage, 114 Surahs visual status grid, and 7-day recitation bar chart in `/insights`.

### 💰 4. Zakāt & Nisāb Calculator (`/zakat`)
- **Live & Editable Nisāb Thresholds**: Gold ($87.48\text{ g}$) and Silver ($612.36\text{ g}$) standards with customizable spot commodity prices.
- **Multi-Currency Support**: 10 global currencies (USD, GBP, EUR, SAR, AED, INR, PKR, BDT, MYR, CAD).
- **Asset Categories**: Cash in hand and bank accounts, precious metals, stocks/investments, and business inventory.
- **Deductions & Liability**: Accounts for short-term due debts and bills to determine exact net Zakatable wealth and $2.5\%$ liability.
- **Fiqh Guidance**: Explains the 8 eligible recipient categories based on Surah At-Tawbah (9:60).

### 🔍 5. Halal Food & E-Number Scanner (`/halal`)
- **Camera Barcode Scanner**: Uses device camera via the modern web `BarcodeDetector` API.
- **OpenFoodFacts Integration**: Automatically fetches ingredient breakdown for packaged food products.
- **Classification**: Categorizes ingredients and additives as **Halal**, **Mushbooh** (doubtful / requires verification), or **Haram** (e.g. E120 Carmine, E441 Gelatin, pork enzymes, non-halal animal fats).
- **Comprehensive E-Number Dictionary**: Searchable database of 100+ food additives with detailed dietary rulings.

### 🤲 6. Smart Missed Prayer (Qadā) Tracker (`/qada`)
- **Individual Prayer Counters**: Log missed prayers for Fajr, Dhuhr, Asr, Maghrib, Isha, and Witr.
- **Quick Logging**: `+1`, `-1`, `+5`, `-5` adjustments and a quick *"Prayed 1"* decrement button.
- **Estimation Wizard**: Accurately estimate missed prayers based on months or years since maturity/puberty.
- **Repayment Forecast**: Projects exact completion date based on daily repayment pacing (e.g. praying 1 Qadā with every Fard prayer).

### 🧭 7. Qibla Compass (`/qibla`)
- **Liquid-Damped Orientation**: Uses HTML5 DeviceOrientation API with exponential moving average (EMA) damping to eliminate erratic spin and North-crossing jitter on mobile devices.
- **Precision Heading**: Calculates exact Great Circle bearing to the Ka’bah ($21.4225^\circ\text{ N}, 39.8262^\circ\text{ E}$) from your exact geolocation.

### 🕋 8. Ṣalāh Times & Masjid Finder (`/salah`, `/masjids`)
- **Astronomical Calculation**: 10 calculation authorities (MWL, Karachi, Umm Al-Qura, ISNA, Egypt, Dubai, etc.).
- **Jurisprudence (Madhhab)**: Standard (earlier Asr) vs Ḥanafī (later Asr).
- **Daily Prayer Logging**: Mark prayers as Prayed, Jamā'ah (in congregation), Delayed, or Missed.
- **Sunnah, Tahajjud & Nafl Tracking**: Track rawātib, night vigil, Ishraq, and Duha.
- **Masjid Finder**: Locates nearby mosques using OpenStreetMap Overpass API without requiring private API keys.

### 📿 9. Adhkār & Fortress of the Muslim (`/`, `/adhkar`)
- **Curated Authentic Adhkār**: Morning, evening, before sleep, and after prayer supplications with Arabic, transliteration, and English meanings.
- **Interactive Counters**: Tap to count with subtle haptic/audio feedback, streaks, and a 16-week completion heatmap.
- **Custom Du'as**: Create and track your own personal supplications.

### 🌙 10. Ramadan Hub (`/ramadan`)
- **Fasting Tracker**: Live countdown to Suhoor and Iftar based on local prayer coordinates.
- **Tarawih & Khatmah**: Daily Tarawih tracker (8 or 20 Rak'ahs) and 30-day Qur'an completion planner.

### 🎧 11. Ambient Islamic Focus (`/ambient`)
- **Immersive Soundscapes**: Rain on masjid dome, desert night breeze, Makkah courtyard ambience, and dhikr breathing pacer.

### 👤 12. Personalized Profile & Settings (`/settings`)
- **Islamic Avatar Motifs**: Choose from 8 motifs (Hilāl 🌙, Qur’an 📖, Tasbīḥ 📿, Masjid 🕌, Fanous 🕯️, Olive 🌿, Rub al-Hizb ۞, Ka’bah 🕋) with 6 color accents.
- **Spiritual Aspiration (Niyyah)**: Set your personal spiritual goal with inspiring presets.
- **Madhhab Preference**: Standard (Shāfi‘ī, Mālikī, Ḥanbalī) vs Ḥanafī vs Ja‘farī.
- **GPS City Auto-Detection**: Instant reverse-geocoding of city/country via browser geolocation.
- **Daily Targets**: Set daily dhikr targets (33, 100, 300, 500, 1000) and daily Qur'an verse goals.
- **Hijri Moon Sighting Adjustment**: Offset calendar by $\pm 2$ days with live preview of today's Islamic date.
- **Data Sovereignty & JSON Export**: 1-click download of all user logs, bookmarks, and streaks as an encrypted JSON backup.

### 🔔 13. Web Push Notifications & Background Service
- **Serverless Scheduled Cron**: Background push notifications deliver authentic morning and evening adhkār at customized times even when the browser or app is closed.
- **Branded Notification Cards**: Vibrant brand icons, action buttons, and gentle Islamic vibration patterns.

### 🌿 14. Custom 404 Experience (`app/not-found.tsx`)
- Spiritually uplifting 404 error page featuring Surah Ad-Duha (93:7) with an interactive navigation recovery grid.

### 🤖 15. Native Android Client (`android/`)
- **Material You Dynamic Theming**: Wallpaper extraction on Android 12+ (API 31+) with fallback to the Sanctuary 5-color palette and pure AMOLED black mode.
- **Exact Background Azan Alarms**: `AlarmManager.setExactAndAllowWhileIdle` paired with a high-priority Foreground Service and `BOOT_COMPLETED` receiver for reliable prayer Azans even in deep Doze mode.
- **Jetpack Glance Home Screen Widgets**: Live upcoming prayer countdown and 10,000 Astaghfār quick-counter.
- **Local-First Room DB + Supabase Sync**: Offline persistence as single source of truth, synchronizing automatically with Supabase upon reconnection.
- **Full Sanctuary Suite**: Adhkār & Digital Tasbīḥ with real `VibrationEffect` haptics, 5 daily prayers + Makrooh windows, 10k Istighfār focus mode, and Settings.
- **Automated CI/CD**: Rebuilds and publishes official 20.7 MB APK releases automatically via GitHub Actions on every merge to `main`.

---

## 📱 Testing the Native Android App Locally

### 1. Direct ADB Install to a Connected Phone (Fastest)
1. Enable **Developer Options** and **USB Debugging** on your Android phone.
2. Connect your phone to your Mac via USB.
3. Install the pre-compiled 20.7 MB APK:
   ```bash
   adb install -r public/downloads/dhikrly-android.apk
   ```
4. Launch the app:
   ```bash
   adb shell am start -n com.dhikrly.app/.MainActivity
   ```

### 2. Local Gradle CLI Build
1. Install JDK 17 (one-time setup):
   ```bash
   brew install openjdk@17
   sudo ln -sfn /opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk /Library/Java/JavaVirtualMachines/openjdk-17.jdk
   ```
2. Build debug APK:
   ```bash
   cd android && ./gradlew assembleDebug
   ```
   Generated at `android/app/build/outputs/apk/debug/app-debug.apk`.
3. Build and install directly to phone or running emulator in one step:
   ```bash
   cd android && ./gradlew installDebug
   ```

### 3. Visual Testing with Android Studio & Emulators
1. Install Android Studio: `brew install --cask android-studio`.
2. Open Android Studio and select the `android/` directory.
3. In **Device Manager**, launch or create an Android Virtual Device (AVD) running API 34 or 35.
4. Click **Run (▶)** to deploy with full inspection, Logcat, and live Compose previews.

### 4. CI Testing on Feature Branches
Push changes to the `android` branch (`git push origin android`). GitHub Actions will automatically compile the APK and attach it to the [Release](https://github.com/nazrulislambhat/dhikrly/releases/tag/android-latest) so you can test before merging to `main`.

---

## 🛠️ Tech Stack

| Category | Technology |
|---|---|
| **Framework** | [Next.js 16](https://nextjs.org/) (App Router, Server & Client Components) |
| **Desktop Runtime** | [Electron 45](https://www.electronjs.org/) + [electron-builder](https://www.electron.build/) (Apple Silicon arm64 DMG) |
| **Language** | [TypeScript](https://www.typescriptlang.org/) (Strict typing) |
| **Styling** | [Tailwind CSS v4](https://tailwindcss.com/) with CSS custom properties |
| **Icons** | [Lucide React](https://lucide.dev/) |
| **Prayer Calculations** | [adhan](https://github.com/batoulapps/adhan-js) |
| **Analytics & Charts** | [Recharts](https://recharts.org/) |
| **Backend & Sync** | [Supabase](https://supabase.com/) (PostgreSQL & Row-Level Security) |
| **Push Notifications** | [web-push](https://github.com/web-push-libs/web-push) + Vercel Cron |
| **Barcode Scanning** | Native Web `BarcodeDetector` API + [OpenFoodFacts API](https://world.openfoodfacts.org/) |
| **Testing** | [Vitest](https://vitest.dev/) |
| **Typography** | Noto Naskh Arabic, Crimson Pro, Inter |

---

## 📁 Project Structure

```
dhikrly/
├── app/
│   ├── page.tsx                     # Daily Adhkār & Home Dashboard
│   ├── salah/page.tsx               # Ṣalāh Tracker, Times & Sunnah
│   ├── quran/page.tsx               # Qur'an Reader, WBW & Hifz Mode
│   ├── zakat/page.tsx               # Zakāt & Nisāb Threshold Calculator
│   ├── halal/page.tsx               # Barcode Scanner & E-Number Dictionary
│   ├── qada/page.tsx                # Smart Missed Prayer Tracker
│   ├── qibla/page.tsx               # Liquid-Damped Qibla Compass
│   ├── ramadan/page.tsx             # Ramadan & Fasting Tracker
│   ├── masjids/page.tsx             # Nearby Mosque Locator (OpenStreetMap)
│   ├── ambient/page.tsx             # Islamic Focus Soundscapes
│   ├── insights/page.tsx            # Khatm Analytics & Habit Trends
│   ├── adhkar/page.tsx              # Fortress of the Muslim Library
│   ├── download/page.tsx            # Download Hub & Platform Install Guides
│   ├── auth/callback/page.tsx       # Supabase OAuth PKCE Exchange Handler
│   ├── settings/page.tsx            # Profile, Madhhab, Targets & Export
│   ├── not-found.tsx                # Branded 404 Not Found Page
│   └── api/
│       ├── cron/notifications/      # Scheduled Push Notification Runner
│       ├── push/                    # Web Push Subscribe / Unsubscribe
│       └── quran/                   # Qur'an Proxy & Data Provider
├── electron/
│   ├── main.js                      # In-process Next.js launcher & macOS window manager
│   └── preload.js                   # Secure context bridge exposing desktop status
├── build/
│   └── icon.icns                    # Multi-resolution Apple ICNS icon (16x16 to 1024x1024)
├── scripts/
│   ├── build-desktop.sh             # Automated Next standalone & DMG build pipeline
│   └── after-pack.js                # electron-builder hook preserving standalone node_modules
├── components/
│   ├── AppShell.tsx                 # Navigation Shell, Drawer & Header
│   ├── MacAppBanner.tsx             # Temporary macOS .dmg announcement banner
│   ├── JumuahBanner.tsx             # Jumu'ah Checklist & Kahf Reminders
│   ├── QuranWordModal.tsx           # Word-by-Word Translation & Audio Modal
│   ├── QuranLoopModal.tsx           # Audio Repeat & Range Looping Modal
│   ├── QuranTrackerModal.tsx        # Qur'an Recitation Logging Modal
│   ├── AuthModal.tsx                # Supabase Email & Google Sign-In
│   ├── NotificationSettings.tsx     # Web Push Timing & Supabase SQL Helper
│   └── UpdateBanner.tsx             # In-App Version Update Notification
├── hooks/
│   ├── useAuth.ts                   # Supabase Session Management
│   ├── useSync.ts                   # Resilient Non-Destructive Cloud Sync
│   ├── useSalahSync.ts              # Prayer Progress Synchronization
│   ├── usePrayerTimes.ts            # Astronomical Calculation Hook
│   └── useAppUpdate.ts              # Changelog & Update Notification Hook
├── lib/
│   ├── jumuah.ts                    # Jumu'ah State & Timing Calculations
│   ├── quranWbw.ts                  # Quran.com WBW API & Audio CDN Loader
│   ├── halalData.ts                 # Food Additives & E-Numbers Database
│   ├── qadaStorage.ts               # Qadā Calculations & Forecast Engine
│   ├── quranTracker.ts              # Khatm Progress & Reading Analytics
│   ├── prayerTimes.ts               # Adhan.js Integration & Location Math
│   ├── storage.ts                   # Resilient LocalStorage Helpers
│   └── supabase.ts                  # Supabase Client Configuration
└── public/
    ├── sw.js                        # PWA Service Worker (Cache-first/Network-first)
    ├── manifest.json                # PWA Manifest
    ├── downloads/                   # Pre-built downloadable DMG distribution
    └── changelog.json               # In-App Update Changelog & Release Feed
```

---

## 🚀 Getting Started

### 1. Prerequisites
- **Node.js** 18.18+ or 20+
- **npm** 9+ or **pnpm**

### 2. Installation
```bash
git clone https://github.com/nazrulislambhat/dhikrly.git
cd dhikrly
npm install
```

### 3. Environment Configuration
Create a `.env.local` file based on `.env.example`:
```bash
# Supabase (Required for cloud sync & authentication)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Web Push VAPID (Generate via: npx web-push generate-vapid-keys)
NEXT_PUBLIC_VAPID_PUBLIC_KEY=your-public-key
VAPID_PRIVATE_KEY=your-private-key
VAPID_EMAIL=mailto:salam@dhikrly.com

# Cron Security (Random 32-byte secret)
CRON_SECRET=your-secure-cron-secret

# Public Site URL
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

### 4. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 5. Running Tests & Type Checks
```bash
npm run type-check   # Validate TypeScript types
npm test             # Run Vitest test suite
```

---

## 🗄️ Supabase Database Setup

Dhikrly uses a non-destructive, normalized database architecture. To enable cross-device sync:
1. In your Supabase Dashboard, go to the **SQL Editor**.
2. Run `supabase-schema.sql` to initialize user profile metadata, `practice_entries`, and notification subscriptions.
3. Enable **Email** and **Google** providers under **Authentication → Providers**.
4. In **Settings → Notification Settings**, a 1-click SQL migration button is provided to inspect or verify database tables.

---

## 📱 PWA & Offline Support

Dhikrly is built from the ground up as a **Progressive Web App**:
- **Offline First**: All 114 Surahs, adhkār collections, and E-number dictionaries are stored locally.
- **Installable**: Installable on iOS (Safari *Add to Home Screen*), Android (Chrome install banner), and desktop Chrome/Edge.
- **Service Worker Lifecycle**: Automatically notifies users via an in-app banner whenever a new release is deployed, enabling instant updates without hard-refreshing.

---

## 🍏 Native macOS Desktop App (.dmg)

Dhikrly is distributed as a high-performance, native macOS application packaged inside a standalone `.dmg` installer for Apple Silicon (M1/M2/M3/M4) running macOS 11+ (Big Sur through macOS Sequoia).

---

### 1. Where Are DMG Downloads Hosted? (GitHub Releases)

Because Git repositories enforce a strict **100 MB per-file limit** (`git push` will fail if compiled binaries are committed), compiled `.dmg` files (~215 MB) are kept in [`.gitignore`](.gitignore) and hosted on **GitHub Releases**:

| Storage Layer | Size Limit | Bandwidth / Cost | Purpose |
| :--- | :--- | :--- | :--- |
| **Git Repository** | 100 MB hard limit | ❌ Blocked on push | Source code only. `.dmg` and `dist/` are git-ignored. |
| **GitHub Releases** | **2 GB per file** | **100% Free & Unlimited** | Houses `.dmg` installers and `latest-mac.yml` manifests on GitHub's fast CDN. |
| **Next.js Web Redirect** | N/A | Zero server load | [`next.config.js`](next.config.js) automatically redirects `/downloads/Dhikrly-macOS.dmg` to the latest GitHub Release asset. |

Visitors downloading from [dhikrly.com/download](https://dhikrly.com/download) receive fast, CDN-cached downloads directly from GitHub without burdening your web server or Vercel bandwidth.

---

### 2. ⚡ Fully Automated Releases (GitHub Actions CI/CD)

You don't need to build `.dmg` installers on your local machine. Every release can be built and published automatically in the cloud via [`.github/workflows/release-desktop.yml`](.github/workflows/release-desktop.yml).

#### Option A: Release via Git Tag (Standard)
```bash
# 1. Update version in package.json if needed (e.g. 2.4.1)
# 2. Commit and push your changes to develop/main
git add .
git commit -m "feat: release v2.4.1"
git push origin develop

# 3. Create and push a version tag
git tag v2.4.1
git push origin v2.4.1
```

#### Option B: Release via 1-Click in GitHub Web UI
1. Open your repository on GitHub.
2. Go to the **Actions** tab.
3. In the left sidebar, click **Build & Release macOS App**.
4. Click **Run workflow** (it will auto-detect the version tag from `package.json` or you can enter a custom tag).

#### What the Cloud Pipeline Executes:
1. Spawns an official Apple Silicon runner (`macos-14`).
2. Installs dependencies with `npm ci`.
3. Runs `npm run build:desktop` (Next.js standalone build + Electron packaging).
4. Generates both the versioned installer (`Dhikrly-2.4.1-arm64.dmg`) and a universal alias (`Dhikrly-macOS.dmg`).
5. Publishes a new **GitHub Release** attaching:
   - `Dhikrly-2.4.1-arm64.dmg`
   - `Dhikrly-macOS.dmg` (for permanent website download links)
   - `latest-mac.yml` (update manifest for the auto-updater)
   - `Dhikrly-*.dmg.blockmap` (differential updates)

---

### 3. 🔄 In-App Auto-Updater (`electron-updater`)

Dhikrly macOS features a seamless background auto-updater:
- **Automatic Check**: On launch, the app queries GitHub Releases for updates based on the configured repository in [`electron-builder.json`](electron-builder.json).
- **Silent Download**: If a newer version exists, it downloads the lightweight differential blockmap in the background without interrupting your worship or dhikr.
- **1-Click Restart**: Once downloaded, an unobtrusive banner notifies the user with release notes and a **"Restart & Update"** button that quits the app, installs the new version, and relaunches automatically.

---

### 4. 🛠️ Local DMG Creation & Testing (Manual)

If you want to build and test the macOS `.dmg` locally on your Mac:

#### Prerequisites
- macOS running on Apple Silicon (M1/M2/M3/M4) or Intel.
- Node.js 18.18+ or 20+.
- Xcode Command Line Tools installed (`xcode-select --install`).

#### Build Commands
```bash
# Full automated pipeline: builds standalone Next.js & creates the DMG
npm run build:desktop

# Or use the shorthand alias:
npm run build:dmg
```

#### Local Pipeline Breakdown:
1. **Next.js Standalone Build**: Runs `next build` with `output: 'standalone'` enabled.
2. **Asset Synchronization**: Copies `.next/static/` and `public/` into `.next/standalone/`.
3. **App Icons Generation**: Uses macOS native `sips` and `iconutil` to generate high-resolution multi-scale icons (`build/icon.icns` and `electron/assets/tray-icon.png`).
4. **Electron Packaging**: Runs `npx electron-builder --mac dmg --arm64`.
5. **Standalone Preservation**: Executes [`scripts/after-pack.js`](scripts/after-pack.js) to guarantee standalone `node_modules` remain intact within the `.app` bundle.
6. **Output**: The ready-to-use `.dmg` is generated in `dist/` (e.g. `dist/Dhikrly-2.4.1-arm64.dmg`).

#### Testing the Local DMG
1. Double-click the generated `.dmg` in `dist/`.
2. Drag **Dhikrly** into your **Applications** folder.
3. Launch Dhikrly from Applications or Spotlight.
4. *(If macOS Gatekeeper flags an unnotarized local build, simply right-click the app in Applications and click **Open**, or run: `xattr -cr /Applications/Dhikrly.app`)*.

---

### 5. Local Desktop Development Mode

To develop the desktop shell with live hot-reloading:

```bash
# Terminal 1: Start Next.js development server
npm run dev

# Terminal 2: Launch the Electron container pointing to local dev
npm run electron:dev
```

---

### 6. Desktop Architecture & Performance Engineering

- **In-Process Server Execution (Zero Bouncing Dock Icon)**:
  Instead of spawning a background shell or separate Node binary with `child_process.spawn()` (which triggers macOS LaunchServices to display an uninitialized terminal icon bouncing in the Dock), Next.js's standalone `server.js` is loaded directly in-process on Electron's libuv event loop using `require()`. Startup takes ~48ms with zero terminal popups.

- **Apple Silicon Metal Hardware Acceleration (Zero Lag)**:
  Chromium GPU flags (`--enable-features=Metal,CanvasOopRasterization`, `--ignore-gpu-blocklist`, `--enable-zero-copy`) and disabled background timer throttling (`--disable-renderer-backgrounding`, `--disable-background-timer-throttling`) ensure butter-smooth 60+ FPS navigation, fluid animations, and immediate audio playback. Duplicate service workers on localhost are bypassed to eliminate disk caching contention.

- **Clean Menu Bar & Branding**:
  Next.js's default server renaming behavior is intercepted by freezing `process.title = 'Dhikrly'` via `Object.defineProperty`. The macOS top menu bar cleanly displays **Dhikrly**, with native keyboard shortcuts (`Cmd+,` for Settings, `Cmd+R` for reload, and `Cmd+Q` to quit).

- **RFC 8252-Compliant System Browser Google OAuth & Protocol Return (`dhikrly://`)**:
  Google strictly blocks embedded Electron webviews with *"Couldn’t sign you in: This browser or app may not be secure"*. Dhikrly natively routes Google authentication to your default system browser (Safari, Chrome, Arc, etc.) via `shell.openExternal`. Upon successful sign-in, the browser automatically hands off the authentication code back to the native Dhikrly macOS app using the registered `dhikrly://auth/callback` custom URL scheme and local loopback handoff bridge, instantly bringing Dhikrly back into focus and establishing your session.

- **Origin-Pinned Persistence (`127.0.0.1:39482`)**:
  Local storage and IndexedDB caches are strictly origin- and port-scoped. By pinning the server to port `39482`, all prayer logs, adhkār counters, audio bookmarks, and custom du'as persist reliably across launches.

---

### 7. Background Notifications & Menu Bar Operation

- **Will notifications work when the app window is closed?**
  **Yes!** On macOS, closing the window (clicking the red "X" or pressing `Cmd+W`) hides the window instead of destroying the process. Dhikrly continues running quietly in the background macOS Menu Bar (<0.1% CPU), keeping all prayer schedulers and dhikr timers active.

- **Native macOS Menu Bar Status Item (Tray)**:
  A discreet Dhikrly icon sits in the macOS Menu Bar. Left-click toggles the main window, and right-click reveals quick controls:
  - Quick link to **Prayer & Adhan Times**
  - **Notification Settings**
  - **Start at Login** (starts silently in the background on Mac boot)
  - **Test macOS Notification** (1-click verification)
  - **Check for Updates**
  - **Quit Dhikrly** (`Cmd+Q`)

- **Launch at Mac Startup**:
  Configured with `openAsHidden: true`. When you turn on or log in to your Mac, Dhikrly starts quietly in the background without getting in your way, so you never miss an Adhan or Morning/Evening Dhikr reminder even after a reboot.

- **Native macOS Notification Center & Permissions**:
  All alerts are dispatched via macOS `UNUserNotificationCenter` with authentic chimes, high-resolution brand icons, and 1-click notification routing back into the app. Location permissions for prayer calculations are automatically handled with native macOS permission prompts.

---

## 🔒 Data Privacy & Sovereignty

- **No Third-Party Trackers**: Dhikrly does not track, monetize, or sell user data.
- **Local-First Storage**: All worship logs, prayer counters, and notes reside securely on your device.
- **Full JSON Export**: Easily export your entire spiritual history in open JSON format anytime from **Settings → Data Sovereignty**.

---

## 🤝 Contributing

Contributions are welcomed with open arms.
1. Fork the repository.
2. Create your feature branch (`git checkout -b feature/amazing-feature`).
3. Commit your changes (`git commit -m 'feat: add amazing feature'`).
4. Push to the branch (`git push origin feature/amazing-feature`).
5. Open a Pull Request against `develop`.

---

## 📄 License & Sadaqah Jariyah

This project is licensed under the [MIT License](LICENSE).

_May Allah accept this effort, forgive our shortcomings, and make it a source of continuous benefit for the Ummah. آمين_
