# Changelog

All notable changes to Dhikrly are documented in this file and synchronized with [`public/changelog.json`](file:///Users/nazrul/code/dhikrly/public/changelog.json).

---

## [2.5.1] - 2026-11-23

### Added
- **Full Feature Parity Android Sanctuary Architecture**: Native Kotlin Android client with 100% full feature parity across all 41 sanctuary modules:
  - Complete Holy Qur’an reader with audio recitation (Mishary Alafasy, AbdulBaset), translations, transliterations, bookmarks, and offline packages.
  - Authentic Sunnah Adhkār with human reciter audio and categorized collections.
  - Astronomical Ṣalāh calculator with GPS precision, Makrūh prohibition status, and Qadā tracker.
  - 10,000 Astaghfār focus mode with multiplier steps (+1, +10, +33, +100, +1000).
  - Qibla sensor compass, nearby verified Masjids, Spiritual Insights & heatmaps, 99 Names of Allāh, Ramaḍān hub, Zakāt calculator, and Ambient soundscapes.
- **Dhikrly Native Hardware Bridge (`DhikrlyNativeBridge`)**:
  - Direct low-latency hardware haptics binding to Android’s `Vibrator` and `VibratorManager` (`VibrationEffect.createPredefined` and `createWaveform`).
  - Auto-polyfilled `navigator.vibrate` routing all bead taps, counters, and prayer checkboxes directly to native vibration.
  - Native Android share sheet integration (`Intent.ACTION_SEND`) for sharing verses and remembrances.
  - Native toast alerts and geolocation runtime permission dispatcher.
- **Native Edge-to-Edge Design & Offline Sanctuary Fallback**:
  - Full-screen immersion with system status bar and navigation bar tinted to Dhikrly’s authentic Sanctuary palette (`#041D1C` Midnight Surface, `#073B3A` Pine Teal, and `#000000` AMOLED dark mode).
  - Android `SwipeRefreshLayout` with `#0B6E4F` Forest Sanctuary spinner.
  - Double-tap back button confirmation to prevent accidental app termination.
  - Native offline sanctuary fallback view with interactive offline Tasbīḥ counter ensuring users are never stranded.
- **Continuous CI/CD Rebuild Pipeline**:
  - Updated GitHub Actions workflow `.github/workflows/build-android-apk.yml` to trigger on every push/merge to `main`, guaranteeing the native Android app is automatically rebuilt with every update across the entire sanctuary platform.

---

## [2.4.5] - 2026-11-09

### Added
- **Offline Qur’an Full Download Package (V2)**: Download individual Surahs (`1–114`), Juz (`1–30`), or all 114 Surahs (6,236 Āyāt) per reciter with Uthmani text, translations, transliteration, and word-by-word metadata persisted in `IndexedDB` (`dhikrly_offline_quran_v2` via `idb-keyval`) and audio blobs stored in `CacheStorage` (`dhikrly-quran-audio-v2`).
- **Resumable Download Queue & Integrity Checks**: Concurrency-limited download manager (`concurrency: 3`) with pause, resume, cancel, jittered exponential backoff, Background Fetch API support, chunked HTTP `Range` + `If-Range` fallback for Safari/Firefox/Electron, audio validation, and automatic V1 → V2 schema migration.
- **Storage Inspector & Quota Guardrails**: Live `navigator.storage.estimate()` parity, `navigator.storage.persist()` eviction protection, per-reciter/per-Surah storage breakdown, cellular/`saveData` & low-space warnings, and 1-click single-Surah, reciter, and full purge.
- **Comprehensive Offline Tests**: Added Vitest tests (`lib/offline/offline.test.ts`, `components/UpdateBanner.test.ts`) and desktop + mobile Playwright E2E coverage (`e2e/offline-quran.spec.ts`).

### Improved
- **Randomized In-App Update Progress Bar**: Replaced predefined progress constants with randomized monotonic progress steps and jittered intervals in [`components/UpdateBanner.tsx`](file:///Users/nazrul/code/dhikrly/components/UpdateBanner.tsx).
- **Zero-CLS Settings & Offline Audio Routing**: Eliminated layout shift on Settings tab switching (`?tab=offline-quran` SSR pre-selection), isolated modal/download state from chapter reloads, stabilized mobile Surah/Juz row heights across progress updates, and prioritized local `blob:` playback and offline Service Worker navigation routing.
- **Electron & PWA Stability**: Enabled `persistent-storage` permissions in Electron (`electron/main.js`) and guarded `controllerchange` reloads against initial first-visit SW claims (`hooks/useAppUpdate.ts`).

---

## [2.4.4] - 2026-11-07

### Added
- **Live Ṣalāh Timings & Precision Countdown**: Real-time astronomical prayer calculation across the home landing page and hero with current prayer indicator, live second-by-second countdown to next prayer, and active Makrooh alerts.
- **Live Interface Preview Overhaul**: Added live 5-prayer astronomical timings, closest community mosque preview with upcoming Iqāmah/Azān schedule, daily refreshing Qur’an verse of Tadabbur, and daily refreshing Adhkār Du'ā with an integrated custom counter.
- **Fast On-Device Interactive Tasbīḥ Counter**: Live hero preview widget featuring frequent adhkār dropdown (Subḥān Allāh, Al-ḥamdu lillāh, Allāhu Akbar, Astaghfirullāh, etc.), custom max count editor, and acoustic click feedback, starting from 0 with zero cloud overhead.
- **Fiery Vermilion (`#FF3A20`) Live Accent Theme**: Added `#FF3A20` to selectable app accent palettes in Settings with real-time UI switching, root CSS variable updates, and anti-FOUC head bootstrap script.
- **Compact Offline Floating Pill Notifier**: Ultra-compact floating glass pill with gold pulse dot and transparent 'Will sync once online' status, eliminating artificial queue counts.
- **Prohibited / Makrooh Prayer Time Alert (`#FF3A20`)**: Dedicated fiery alert vermilion (`#FF3A20`) highlighting forbidden voluntary prayer windows (Sunrise, Midday Zawāl, Sunset) across Ṣalāh clocks and hero live interface previews.
- **Enhanced Offline PWA Service Worker**: Pre-caches core application routes and employs cache-first strategy for immutable Next.js static chunks with offline fallback.

### Improved
- **Eliminated Mobile Horizontal Scroll on Ṣalāh Page**: Resolved viewport overflow on mobile viewports (<420px) across local masjid tables, prayer cards, date navigation picker, and Sunan checklist.
- **Locked in Split Architectural Hero Layout**: Permanently set Split Architectural design as primary hero and purged temporary layout testing switcher.
- **Harmonized Container Widths Across App Shell**: Aligned Terms of Service, Privacy Policy, Pro, and subpages to 72rem container width matching the landing page.
- **Centered Sanctuary Redesign for About & Contact**: Refined editorial layout with interactive message dispatcher and quote cards.
- **5-Color Coolors Palette Architecture**: Strictly standardized on `#073B3A` (Pine Teal), `#0B6E4F` (Forest Sanctuary), `#08A045` (Vivid Sunnah), `#6BBF59` (Apple Sage), and `#DDB771` (Antique Gold).

### Removed
- Purged unused hero variations (`HeroCenteredSanctuary` and `HeroAtmosphericEditorial`).

---

## [2.4.3] - 2026-11-02

### Added
- **Guided First-Run Onboarding Modal**: 2-step setup on first visit with GPS auto-detection, popular global Islamic hubs, Madhhab selection, and notification onboarding.
- **GDPR & App Store Account Deletion**: Self-serve permanent account and cloud data deletion with confirmation modal and server-side cascade cleanup.
- **Branded Next.js Error Boundaries**: Added `app/error.tsx` and `app/global-error.tsx` featuring Surah Ali 'Imran (3:173) with recovery navigation.

---

## [2.4.2] - 2026-10-30

### Added
- **Khushū‘ Flow Instant Batch Completion**: Added a 1-tap "Complete All" action button for high-count adhkār and du‘ās (100× and 1000×) on both the central Rosary disc and the quick-action pill strip.
- **Dhikr Flow Keyboard Shortcut (<kbd>C</kbd>)**: Complete 100× and 1000× repetitions with a single key press without needing repeated taps.
- **Authentic Apple Vector Branding**: Added pixel-perfect Apple vector icon component ([`components/AppleIcon.tsx`](file:///Users/nazrul/code/dhikrly/components/AppleIcon.tsx)) across macOS download banners, notification settings, and the multi-platform download hub.

### Improved
- **Settings Dynamic Island Floating Sync Pill**: Redesigned the bulky full-width sticky footer into a compact, responsive floating glass Dynamic Island pill centered at the viewport bottom with live saving spinner and mirrored desktop header status.
- **Resolved Insights & Ṣalāh Analytics Crash**: Fixed client-side exception when clicking the "Ṣalāh Analytics" tab in `/insights` caused by unmounted state calculations and missing prayer labels (`PRAYER_LABELS[p]?.en` object child bug).
- **Eliminated React Hydration Warnings**: Resolved 6 Next.js hydration mismatches on the Insights page with `suppressHydrationWarning` and safe client mount guards.
- **Supabase Offline Safety & Token Refresh Silencing**: Disabled background token refresh, session persistence, and URL detection when Supabase is unconfigured, purging stale auth tokens and intercepting placeholder domain network calls (`net::ERR_NAME_NOT_RESOLVED` and `TypeError: Failed to fetch at installHook.js`).
- **Data Robustness & Sanitization**: Guarded [`lib/salahStorage.ts`](file:///Users/nazrul/code/dhikrly/lib/salahStorage.ts) (`normalizeDayLog`) and [`lib/quranTracker.ts`](file:///Users/nazrul/code/dhikrly/lib/quranTracker.ts) (`computeQuranStats`) against null, corrupt, or undefined `localStorage` entries.
- **React 19 Recharts Compatibility**: Overrode `react-is@^19.3.1` in package dependencies to prevent chart rendering failures under React 19.
- **Service Worker Localhost Bypass**: Prevented service worker interference and offline caching on localhost and Next.js hot-reload chunks during local development.

### Removed
- Removed legacy full-width sticky footer bar in Settings in favor of the floating Dynamic Island sync pill.

---

## [2.4.1] - 2026-10-25

### Added
- **Official Apple macOS Application (.dmg Installer)**: Standalone desktop release packaged with Electron and self-contained Next.js runtime, featuring native traffic lights, macOS application menus, and one-click drag-to-Applications installation.
- **Direct In-App macOS Download Hub (`/download`)**: Upgraded the macOS card to provide immediate one-click `.dmg` downloading with interactive step-by-step setup guides.
- **Native Window Drag Regions**: Smooth window repositioning with designated top-header drag region and non-drag interactive controls.
- **Full Native Desktop Auto-Updater**: Background update downloader via `electron-updater` with Tray menu status, in-app update banner integration, and 1-click restart-and-install.
- **Chrome on Android Theme Color**: Configured dual light/dark adaptive meta theme-color tags and pre-hydration matching to seamlessly tint the Android mobile address bar.

### Improved
- **In-Process Server Architecture (Eliminated Bouncing Dock Terminal)**: Executed Next.js server directly in-process within Electron's main thread in 43ms, completely removing background child processes and eliminating the bouncing terminal Dock icon.
- **macOS Metal & GPU Hardware Acceleration**: Enabled zero-copy GPU rasterization, Metal canvas acceleration, and 60/120 FPS ProMotion display optimization to eliminate interface lag.
- **Compositor & Blur Layer Promotion**: Promoted frosted-glass navigation bars to dedicated GPU hardware layers using `transform: translateZ(0)` to eliminate scrolling stutter.
- **System Default Browser Google OAuth & Deep Link Protocol Return (`dhikrly://`)**: Resolved Google's OAuth webview security blocker; authentication opens the system default browser, cleanly redirects back via `dhikrly://`, and completes PKCE session exchange into native app storage.
- **Fixed macOS Notification Center & Authentic App Icon**: Packaged 512×512 PNG, registered `appUserModelId`, and auto-approved notification permissions for reliable alert display with the official mosque icon.
- **macOS Native Geolocation & System Prompt**: Configured `NSLocationWhenInUseUsageDescription` in Info.plist for accurate prayer time location authorization.
- **OS-Level macOS Detection for .dmg Announcement Banner**: Refined device detection to strictly display the Mac app banner on macOS desktop browsers while hiding on other platforms and inside the DMG itself.
- **Restored Native macOS App Title & Settings Menu**: Removed `next-server (16.1.7)` title from top menu bar and added native "Settings…" (<kbd>⌘,</kbd>) shortcut.
- **Persistent Local Storage & Dedicated Port**: Pinned desktop server to port 39482 for seamless data persistence across app restarts.
- **Bypassed Service Worker in Desktop Mode**: Disabled PWA service worker caching on localhost to prevent proxy contention and request latency.

---

## [2.4.0] - 2026-10-23

### Added
- **Live App Accent Theme Engine**: Dynamic 6-color palette (Sacred Emerald, Sunset Amber, Oasis Teal, Sapphire Sky, Damask Rose, Night Amethyst) that updates CSS root variables in real time.
- **User Profile Photo Fetch & Upload**: Google/OAuth avatar sync, client-side canvas compression (<35KB), and custom image URLs.
- **Modern Monogram Initials Avatar**: Brand-accented monogram initials when no custom photo is provided.
- **Qur’an Hifz Memorization Recall Mode**: Veiling toggle that blurs upcoming verses in the reader until tapped.
- **Audio Repeat & Loop Presets**: Loop verses 1×, 3×, 5×, 10× for memorization review.
- **Pre-Prayer Warning Timers**: Configure reminder alerts 5, 10, or 15 minutes before Azan time.
- **Makrooh (Prohibited) Times Protection**: Alert guard against praying during forbidden windows (Sunrise, Zenith Zawāl, Sunset).
- **Dhikr Ergonomics & Haptics**: Vibration intensity settings, acoustic bead clicks, and full-screen tap counter.
- **Live Storage Diagnostics & Data Inspector**: Live counters for adhkār, streaks, bookmarks, prayer days, and byte usage.
- **Complete JSON Backup Import & Restore**: Full data sovereignty for cross-device migration.
- **Sunni Fiqh Library & Book Recommendations (`/books`)**: Curated jurisprudence works across the 4 Sunni Madhhabs with verified purchase links.
- **Dedicated Multi-Platform Download & PWA Hub (`/download`)**: Showcase for native Apple iOS, Android, macOS, and PWA installation guides.

---

## [2.3.0] - 2026-10-16

### Added
- **Dhikrly Pro Architecture & Modal**: Type-safe pro tiers, preview modal, Halal Khidmah covenant, and offline test voucher engine.
- **Dhikrly Pro Feature Pipeline Hub (`/pro`)**: Comprehensive roadmap showcasing upcoming features.
- **Makrooh (Prohibited) Prayer Clocks**: Shurūq, Zawāl, and Ghurūb times with live countdowns on the Salah tracker.
- **Live Geolocation Nearby Masjid Finder (`/masjids`)**: GPS-powered mosque locator with interactive radar sweep and Google Maps navigation.
- **Regional Purchasing Power Parity (PPP) Pricing**: Localized Indian Rupee (₹) pricing with automatic country detection.

---

## [2.0.0] - 2026-10-16

### Added
- **Offline Qur’an Catalog**: All 114 Surahs pre-bundled locally with instant search and multi-provider audio fallbacks.
- **Cloud Sync**: Supabase PostgreSQL cloud sync with multi-device synchronization.
- **Continuous 360° Qibla Compass**: Liquid EMA damping and tilt compensation.
