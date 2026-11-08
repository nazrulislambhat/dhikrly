# Dhikrly Product & Engineering Roadmap (`TODO.md`)

*Living product specifications, active engineering tasks, and long-term technical roadmap for Dhikrly.*

---

## 1. Completed Features (Production Live)

The following capabilities are fully engineered, tested, and actively deployed in production:

### Ṣalāh & Astronomical Timings
- **Astronomical Prayer Calculation Engine**: Precision on-device prayer calculations (Fajr, Shurūq, Dhuhr, ‘Asr, Maghrib, ‘Ishā’) with automatic GPS geolocation, Madhhab selection (Hanafi / Shafi‘i/Standard), and major calculation methodologies (MWL, ISNA, Egypt, Makkah, Karachi).
- **Prohibited / Makrūh Prayer Time Alerts (`#FF3A20`)**: Real-time guards alerting users during voluntary prayer forbidden windows (Sunrise/Shurūq, Midday Zawāl, and Sunset/Ghurūb) with distinct alert vermilion UI indicators.
- **Local Masjid Iqāmah & Azān Tracker**: Support for up to 5 community mosques with custom Iqāmah schedules, Azān offsets, and upcoming prayer previews.
- **Slide-to-Finish Daily Prayer Log**: Interactive completion slider with undo safety, Qadā calculation, and offline persistence.
- **Pre-Prayer Warning Timers**: Customizable alerts 5, 10, or 15 minutes prior to Azān.

### Authentic Adhkār & Du‘ās
- **Authentic Morning & Evening Adhkār**: Full collections based on *Ḥiṣn al-Muslim* (Fortress of the Muslim) with Arabic script, transliteration, English translation, and verified Hadīth references.
- **Khushū‘ Flow Mode**: Minimalist, distraction-free reading experience with centered Arabic typography, repetition counters, and progress meters.
- **Batch Completion (<kbd>C</kbd> Shortcut)**: 1-tap "Complete All" action and physical keyboard shortcut for high-repetition adhkār (100× and 1000×).
- **Streak & Habit Tracking**: Daily streaks, cumulative adhkār totals, and celebratory milestones without artificial guilt mechanics.

### Digital Tasbīḥ Counter
- **Physical Bead Simulation**: 33-bead visual ring counter displaying beads progressing sequentially around the circumference.
- **Ergonomic Acoustic Feedback**: High-performance singleton Web Audio click synthesizer preventing audio context exhaustion during rapid tapping.
- **Post-Ṣalāh 33/33/34 Routine Sequence**: Automatic progression through Subḥān Allāh (33×), Al-ḥamdu lillāh (33×), Allāhu Akbar (34×).
- **Full-Screen Tap Mode & Keyboard Navigation**: Tap anywhere on the viewport or use <kbd>Space</kbd>/<kbd>Enter</kbd> to count.

### Holy Qur’an Reader
- **Complete 114 Surahs**: Full offline text with Surah index, Ayah counts, revelation order, and page navigation.
- **Translation & Transliteration**: Clear modern English translation and pronunciation guidance.
- **Audio Reciter Streaming**: Verses streaming with multiple renowned Qāri' selections (Mishary Rashid Alafasy, Abdul Basit, etc.).
- **Ayah Memorization Loops**: Repeat single verses or selections 1×, 3×, 5×, 10×, or continuous (∞) loop.
- **Hifdh Recall "Mist Mode" (Veiling)**: Visual memory recall testing by veiling upcoming verses until tapped or recited.
- **Word-by-Word Breakdown**: Interactive modal revealing root words, morphology, and transliterations.

### Standalone macOS Desktop App
- **Apple macOS Application (.dmg Installer)**: Standalone native desktop release packaged with Electron and an in-process Next.js server running in 43ms.
- **Native Window Controls & Menus**: Native traffic lights, top draggable header regions, and macOS native application menus with <kbd>⌘,</kbd> settings shortcut.
- **Metal GPU Hardware Acceleration**: Zero-copy GPU rasterization, ProMotion 120 FPS rendering, and promoted compositor layers.
- **PKCE Google OAuth & Deep Link Return (`dhikrly://`)**: Safe browser-based authentication redirecting seamlessly back into the native app.
- **Auto-Updater Engine**: Background update discovery via `electron-updater` with in-app banner notifications and 1-click restart-and-install.

### Multi-Platform Download & Waitlist Hub
- **Progressive Web App (PWA)**: 1-click installation on iOS, Android, and Desktop with offline service worker caching.
- **Waitlist Subscriber Persistence**: Dedicated `/api/waitlist` endpoint storing native app waitlist subscribers with Supabase database sync, duplicate deduplication, offline fallback, and CSV/JSON admin export (`/api/waitlist?export=true`).
- **Device-Adaptive Download Center (`/download`)**: OS-aware platform cards, feature comparison table (PWA vs. Native), and direct `.dmg` downloads.

### Islamic Utilities & Fiqh
- **Halal Food & E-Number Scanner (`/halal`)**: Instant barcode scanner and database of over 1,000 European food additives and E-numbers categorized by Sunni dietary fiqh (Halal, Mushbooh, Haram).
- **Sunni Fiqh Library (`/books`)**: Curated classical works across the Hanafi, Maliki, Shafi‘i, and Hanbali traditions with authorized editions and purchase links.
- **99 Beautiful Names of Allāh (`/names`)**: Asmā’ Allāh al-Ḥusnā with meanings, Quranic occurrences, and spiritual reflections.
- **Situational Du‘ās & Tadabbur (`/tadabbur`)**: Contextual supplications for illness, distress, guidance (Istikhārah), travel, and family.
- **Umrah & Hajj Companion (`/umrah`)**: Step-by-step Tawāf, Sa‘y, and Maqām Ibrāhīm guidance with checklists and duas.
- **Qadā Missed Prayer Tracker (`/qada`)**: Systematic multi-year missed prayer recovery calculator with pace forecasting.
- **Ramadan & Fasting Hub (`/ramadan`)**: Suḥūr and Ifṭār countdowns, fasting intention du‘ās, and Laylat al-Qadr adhkār.
- **Haramayn Ambient Soundscapes (`/ambient`)**: High-fidelity field recordings from the Grand Mosque in Makkah and the Prophet’s Mosque in Madinah.

### Design System & Data Sovereignty
- **Sanctuary 5-Color Palettes**: Curated Coolors palette system (Pine Teal `#073B3A`, Forest Sanctuary `#0B6E4F`, Vivid Sunnah `#08A045`, Apple Sage `#6BBF59`, Antique Gold `#DDB771`, and Fiery Vermilion `#FF3A20`) with anti-FOUC injection.
- **Purged Decorative Clutter**: Replaced all artificial AI sparkle and star icons with authentic Islamic motifs (Heart, Book, Crescent, Rosary).
- **Data Sovereignty & Privacy**: Complete local-first storage, JSON backup export/restore, and GDPR-compliant 1-click account and data deletion.

---

## 2. Features In Progress & Needing Refinement

The following features are currently partially implemented, in testing, or require immediate optimization:

- [ ] **Background Push Notification Worker Consistency**: Improve Web Push service worker registration reliability on desktop browsers and macOS Safari when operating as an installed PWA.
- [ ] **Simultaneous Multi-Device Tasbīḥ Counter Sync**: Resolve race conditions when counting adhkār simultaneously on desktop and mobile through optimistic CRDT timestamping.
- [ ] **Fine-Grained Geolocation Fallback**: Fall back seamlessly to astronomical ephemeris approximations when browser GPS permissions are revoked or location APIs return empty results.
- [ ] **Insights Analytics Aggregation Performance**: Optimize client-side month/year prayer completion graphing in `/insights` for users with >365 recorded days.
- [ ] **Dynamic Island Sync Pill Refinements**: Fine-tune transition animations between "Unsaved Changes" and "Saved" on mobile screens.

---

## 3. Immediate Next Features

Prioritized backlog items scheduled for upcoming development cycles:

### A. Offline Qur’an Download Manager
*Enable complete, self-contained offline Qur'an recitation and study without requiring an active internet connection.*
- [ ] **Surah & Juz Offline Download Packages**: Download individual Surahs or the entire 30 Juz to browser `IndexedDB` or `CacheStorage`.
- [ ] **Offline Audio Pack Bundler**: Download high-quality MP3 audio files per Surah for selected Qāris (Mishary Alafasy, Husary, Minshawi) for flight and travel usage.
- [ ] **Storage Management & Quota Inspector**: Visible storage breakdown showing downloaded Surahs, megabytes consumed, and 1-click purge/cache deletion buttons in Settings.
- [ ] **Background Fetch Service Worker Integration**: Resumable downloads for multi-megabyte audio files that continue downloading even if the screen locks.

### B. Real Human Qāri' Studio Recitations for All Du‘ās & Adhkār
*Replace all placeholder synthetic sounds with authentic studio audio recordings.*
- [ ] **Complete *Ḥiṣn al-Muslim* Human Studio Voice Library**: Professional studio recordings for all 38+ morning, evening, after-prayer, and situational du'as.
- [ ] **Dual Reciter Profiles**: Studio recordings featuring both measured student pace (with clear tajwīd pauses for repetition) and standard melodic pacing.
- [ ] **Synchronized Word/Phrase Highlighting**: Dynamic karaoke-style text highlighting synchronized with audio playback as the Qāri' recites each phrase.
- [ ] **Audio Speed & Memorization Loops**: Playback speed controls (0.75×, 1×, 1.25×) and custom loop repetitions per du'a (3×, 7×, 10×).

### C. Enhanced Tajwīd Visualization & Learning
- [ ] **Color-Coded Tajwīd Rules**: Visual indicator engine on the Qur’an reader highlighting Ghunnah, Qalqalah, Idghām, Ikhfā’, and Madd.
- [ ] **Interactive Tajwīd Legend**: Tap any highlighted letter to view the underlying rule and audio pronunciation example.

### D. Community & Family Khatmah
- [ ] **Shared Ramadan Khatmah Rooms**: Create private link-based reading groups where family members sign up for individual Juz to complete the Qur’an collectively.
- [ ] **Live Progress Sync**: Real-time websocket or polling updates displaying group completion percentages.

---

## 4. Engineering Pipeline & Architecture (from `/pipeline`)

Technical specifications and architecture tracks for native platforms, backend scaling, and speech AI:

### 1. Native iOS & watchOS App (`SwiftUI 6`)
- **Category**: Mobile & Wearable Ecosystem
- **Tech Stack**: Swift 6, SwiftUI, WidgetKit, WatchConnectivity, Live Activities, CoreData, CloudKit
- **Status**: *In Architecture & UI Flow*
- **Key Deliverables**:
  - **WidgetKit Widgets**: Real-time lock-screen and home-screen countdown widgets showing time remaining until next Ṣalāh and Makrūh forbidden windows.
  - **Live Activities & Dynamic Island**: Persistent, glanceable Suḥūr and Ifṭār countdowns, and Sa‘at al-Istijābah Friday notification pulses.
  - **watchOS Companion**: Standalone Apple Watch app with Digital Crown haptic tasbīḥ counter enabling discreet adhkār without taking out the phone.
  - **Biometric Security**: FaceID authentication protecting private spiritual journal notes, Qadā recovery logs, and Zakāt asset records.

### 2. Native Android & Wear OS App (`Kotlin Compose`)
- **Category**: Mobile & Wearable Ecosystem
- **Tech Stack**: Kotlin, Jetpack Compose, `AlarmManager`, `WorkManager`, Wear OS Tiles, Health Connect
- **Status**: *In Architecture & UI Flow*
- **Key Deliverables**:
  - **Exact Alarm Adhan Engine**: Native `AlarmManager` high-priority wake engine that reliably triggers Fajr adhan notifications even under aggressive OEM battery killers (MIUI, OneUI, ColorOS) and Android Doze mode.
  - **Material You Dynamic Theming**: Palette extraction synchronizing app accent hues with Android device wallpaper.
  - **Wear OS Complication Tiles**: 1-tap quick tasbīḥ counter tile and glanceable next-prayer complications for smartwatches.
  - **BiometricPrompt Security**: Fingerprint authentication for sensitive spiritual journal data.

### 3. Native macOS Menu Bar Companion
- **Category**: Desktop Ecosystem
- **Tech Stack**: SwiftUI, AppKit Menu Bar Status Item, Native Audio Engine, CoreAudio
- **Status**: *Prototyping Phase*
- **Key Deliverables**:
  - **Menu Bar Status Item**: Minimalist prayer clock displaying countdown time directly next to the system menu bar clock.
  - **Global Hotkey (<kbd>⌥+Space</kbd>)**: Floating spotlight-style tasbīḥ and *Ḥiṣn al-Muslim* search overlay accessible from any desktop application or full-screen workspace.
  - **Control Center Media Integration**: Studio ambient Haramayn soundscapes controllable via native macOS media keys.
  - **Split-View Mushaf**: Floating lightweight study window with offline Qur'an and Tafsīr.

### 4. Dedicated Scalable Backend (`Go` / `Rust`)
- **Category**: Backend & Infrastructure
- **Tech Stack**: Go 1.23 / Rust, gRPC & HTTP/3, OpenAPI 3.1, TimescaleDB, Redis Cluster, Cloudflare R2
- **Status**: *RFC & Design Specification*
- **Key Deliverables**:
  - **Ultra-Fast API Gateway**: Sub-10ms response times for prayer times, astronomical coordinates, and user profile sync.
  - **TimescaleDB Analytics**: High-throughput time-series database storing aggregated spiritual habit trends without personal telemetry.
  - **Redis Cache Cluster**: Sub-millisecond prayer times caching using astronomical ephemeris calculation engines.
  - **Zero-Knowledge Encryption Architecture**: Client-side AES-256 encryption ensuring user prayer notes cannot be read by database administrators.

### 5. Whisper v3 GPU Speech Inference Pods
- **Category**: AI & Machine Learning
- **Tech Stack**: OpenAI Whisper v3 / Vosk, ONNX Runtime GPU, PyTorch, CUDA
- **Status**: *Model Benchmarking*
- **Key Deliverables**:
  - **Real-Time Recitation Alignment**: Sub-150ms speech-to-text alignment powering real-time Ayah fading ("Mist Mode" / Tadrij) during oral recitation.
  - **Tajwīd & Phoneme Hesitation Detection**: Acoustic analysis identifying missed Ghunnah or hesitation on challenging Arabic phonemes (e.g., ‘Ayn, Ḥā’, Ḍād).
  - **Zero Audio Retention Policy**: Ephemeral in-memory audio processing where voice frames are analyzed in RAM and discarded immediately without logging.

### 6. Zero-Knowledge Client-Side Encryption
- **Category**: Security & Sovereignty
- **Tech Stack**: Web Crypto API, AES-256-GCM, PBKDF2 (600,000 hash iterations), WebAuthn
- **Status**: *Security Review*
- **Key Deliverables**:
  - **End-to-End Cryptographic Envelope**: User spiritual notes, missed prayer balances, and Zakāt calculations are encrypted with the user's passphrase before reaching cloud storage.
  - **Blinded Cloud Storage**: Supabase and backend servers only store encrypted ciphertext blobs.
  - **Secure Multi-Device QR Pairing**: Secure key exchange between desktop and mobile devices via ephemeral QR codes without exposing master keys.

---

## 5. Roadmap Execution Timeline

```
┌────────────────────────────────────────────────────────────────────────┐
│ Phase 1 · Q1-Q2 2026: PWA Hardening & Audio Engine (Active)            │
├────────────────────────────────────────────────────────────────────────┤
│ • Offline Qur'an download manager (IndexedDB storage & audio packs)    │
│ • Real human Qāri' studio audio for all 38+ daily adhkār & du‘ās       │
│ • Zero-knowledge encrypted cloud sync alpha                            │
│ • Makrooh prayer windows & worldwide masjid locator refinements        │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│ Phase 2 · Q2-Q3 2026: AI Hifdh Coach & Native Prototypes               │
├────────────────────────────────────────────────────────────────────────┤
│ • Whisper speech recognition GPU cluster setup                         │
│ • Native iOS SwiftUI & Android Compose initial prototypes              │
│ • "Mist Mode" (Tadrij) interactive ayah recitation fading              │
│ • Closed beta testflight for community supporters                      │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│ Phase 3 · Q3-Q4 2026: Dedicated Backend & App Store Launches           │
├────────────────────────────────────────────────────────────────────────┤
│ • Go / Rust high-performance dedicated API gateway                     │
│ • Native iOS app release on Apple App Store (WidgetKit & Live Act.)    │
│ • Native Android app release on Google Play (Exact Alarms & Wear OS)   │
│ • Native macOS menu bar companion (.dmg & Mac App Store)               │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│ Phase 4 · 2026+: Global Ecosystem & Wearables                          │
├────────────────────────────────────────────────────────────────────────┤
│ • Standalone Apple Watch & Wear OS applications                        │
│ • Global 1-for-1 Student of Knowledge Waqf sponsorship distribution    │
│ • Verified community Qāri' audio packs & tafsīr modules                │
│ • Linux and Windows native desktop companion releases                  │
└────────────────────────────────────────────────────────────────────────┘
```

