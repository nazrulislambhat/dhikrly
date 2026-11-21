# Dhikrly Product & Engineering Roadmap (`TODO.md`)

*Living product specifications, prioritized task ranking, and long-term technical architecture for Dhikrly.*

---

## 1. Master Priority-Ranked TODO (What We Should Do Next)

Every feature is ranked based on **immediate user value**, **technical dependencies**, and **strategic milestones**:

| Rank | Priority | Feature / Work Item | Effort | Domain | Impact |
|:---:|:---:|:---|:---:|:---:|:---|
| **#1** | `COMPLETED` | **Offline Qur’an Full Download Package** | Done | Audio / Storage | Complete offline Surah text in IndexedDB & audio packs in CacheStorage for flights and zero-internet zones |
| **#2** | `P0` | **Real Qāri’ Studio Recitations for All Du‘ās** | Medium | Audio / Content | Elevates app authenticity, eliminating synthetic voices across *Ḥiṣn al-Muslim* |
| **#3** | `P0` | **Instant Sync Architecture (WebSockets & Local-First)** | High | Sync / Data | Instantaneous cross-device reconciliation (<50ms) using optimistic CRDT updates |
| **#4** | `P0` | **Simultaneous Multi-Device Tasbīḥ Counter Sync** | Low | Core Logic | Solves race conditions and count overrides when tapping on desktop and phone |
| **#5** | `P1` | **Dynamic Island & Sync Pill Refinements** | Low | UI / Polish | Smooth morph animations and feedback transitions on mobile screens |
| **#6** | `P1` | **Background Push Notification Worker Consistency** | Medium | PWA / Mobile | Guarantees reliable Azān and Adhkār reminders on desktop and Safari PWA |
| **#7** | `P1` | **Fine-Grained Geolocation Fallback** | Low | Math / Geolocation | Graceful offline ephemeris fallback when GPS coordinates are unavailable |
| **#8** | `P1` | **Dhikrly Pro Modal & Halal Subscription Engine** | Medium | Monetization | Frictionless upgrade flow, regional purchasing power (PPP), and offline vouchers |
| **#9** | `P1` | **Monetization Strategy & Waqf Sponsorship Model** | Strategy | Business | Sustainable halal revenue: 1-for-1 student Waqf pass, lifetime patron tier |
| **#10** | `P2` | **Native Android App (Kotlin Compose & Exact Alarms)** | High | Mobile Native | Doze-bypassing Adhan wake engine, Material You theming, and Wear OS tiles |
| **#11** | `P2` | **Native iOS App (SwiftUI, Dynamic Island & watchOS)** | High | Mobile Native | Lock-screen widgets, Live Activities for Iftar/Sahur, Apple Watch crown counter |
| **#12** | `P2` | **macOS Native Companion (AppKit Menu Bar Status Item)** | Medium | Desktop Native | Menu bar prayer clock, global hotkey (<kbd>⌥+Space</kbd>), floating study Mushaf |
| **#13** | `P2` | **Insights Analytics Aggregation Performance** | Low | Performance | Memoized indexing for user prayer logs exceeding 365+ recorded days |
| **#14** | `P2` | **Enhanced Tajwīd Visualization & Learning Engine** | Medium | Qur’an Reader | Color-coded phonetic rules (Ghunnah, Qalqalah, Idghām) with tap-to-learn audio |
| **#15** | `P2` | **Community & Family Khatmah Reading Rooms** | Medium | Real-Time Social | Collaborative Juz assignments with live group completion meters |
| **#16** | `P2` | **Social Media Growth Engine & Dynamic Share Cards** | Low | Marketing / Growth | Viral daily Ayah quote cards, milestone streak badges, automated OG images |
| **#17** | `P3` | **Dedicated Scalable Backend Blueprint (Go / Rust)** | High | Architecture | High-throughput gRPC microservices replacing edge serverless functions |
| **#18** | `P3` | **Database Backups & Disaster Recovery Strategy** | Medium | Infrastructure | Automated WAL archiving to Cloudflare R2 / S3 with zero-data-loss point-in-time recovery |
| **#19** | `P3` | **Event Streaming with Kafka / Redpanda ("Kafka & All")** | High | Infrastructure | Scalable message queue for push notification queues, audit logs, and Khatmah events |
| **#20** | `P3` | **Horizontal Scaling, CDN & Edge Caching Architecture** | High | Infrastructure | Read replicas, PgBouncer pooling, and multi-region Cloudflare edge caching |
| **#21** | `P3` | **Zero-Knowledge Client-Side Encryption** | High | Security | AES-256-GCM envelope encryption for private spiritual logs with QR device pairing |
| **#22** | `P3` | **Whisper v3 GPU Speech Inference Pods** | High | AI / Speech | Sub-150ms Arabic recitation alignment and real-time Ayah fading ("Mist Mode") |

---

## 2. In-Depth Technical Breakdown of Next Features

### Rank #1 · Offline Qur’an Full Download Package (`COMPLETED`)
*Enable completely self-contained offline Qur'an recitation and audio without active connectivity.*
- [x] **Surah, Juz (1–30), & All 114 Surahs Download Queue**: Resumable concurrency-limited queue (`concurrency: 3`) with pause, resume, cancel, retry with exponential backoff + jitter, size estimates before confirm, and schema-versioned `idb-keyval` persistence (`dhikrly_offline_quran_v2`) including automatic V1 → V2 migration and word-by-word metadata.
- [x] **Offline Audio Pack Bundler & Integrity Validation**: Download per-reciter MP3 packs (Mishary Alafasy, Husary, Minshawi, etc.) via Background Fetch (with chunked HTTP `Range` + `If-Range` resumable fallback for Safari/Firefox/Electron), MP3 header/size validation, iOS eviction detection, and CacheStorage (`dhikrly-quran-audio-v2`) storage.
- [x] **Storage Inspector & Quota Guardrails**: Settings > "Offline Qur'an" view and Qur'an modal featuring `navigator.storage.estimate()` parity, `navigator.storage.persist()` protection, per-Surah & per-reciter breakdown, cellular/`saveData` warnings, insufficient-space warnings, and 1-click single/reciter/all purge.
- [x] **Service Worker Offline Audio Routing & Electron Support**: Local `blob:` URL & SW audio cache-first routing with network fallback, Surah index downloaded badges, keyboard/screen-reader `aria-live` accessibility, and Electron `persistent-storage` compatibility verified by Vitest & Playwright E2E.

### Rank #2 · Real Qāri’ Studio Recitations for All Du‘ās & Adhkār (`P0`)
*Replace all placeholder synthetic audio with authentic human voice master recordings.*
- [ ] **Complete *Ḥiṣn al-Muslim* Human Studio Voice Library**: Professional studio recordings for all 38+ morning, evening, after-prayer, and situational du'as.
- [ ] **Dual Reciter Profiles**: Studio recordings featuring both measured student pace (with clear tajwīd pauses for repetition) and standard melodic pacing.
- [ ] **Synchronized Word/Phrase Highlighting**: Dynamic karaoke-style text highlighting synchronized with audio playback as the Qāri' recites each phrase.
- [ ] **Audio Speed & Memorization Loops**: Playback speed controls (0.75×, 1×, 1.25×) and custom loop repetitions per du'a (3×, 7×, 10×).

### Rank #3 · Instant Sync Architecture (WebSockets & Local-First) (`P0`)
*How to make sync instant across multiple windows and devices.*
- [ ] **Optimistic UI Mutations**: Update local state and `localStorage` instantly (0ms latency); queue background sync dispatch.
- [ ] **Supabase Realtime Broadcast Channels**: Establish persistent WebSocket broadcast channels (`dhikrly:user:<id>`) to mirror state updates across active browser tabs and devices in under 50ms.
- [ ] **Local-First Conflict-Free Replicated Data Types (CRDTs)**: Implement Last-Write-Wins (LWW) timestamped registers or state-based CRDTs for prayer marks and adhkār counts.
- [ ] **Background Sync & Exponential Backoff**: When connectivity drops, enqueue outgoing mutations in an `IndexedDB` sync queue and flush on reconnection with jittered exponential backoff.

### Rank #4 · Simultaneous Multi-Device Tasbīḥ Counter Sync (`P0`)
*Prevent race conditions and count resets during concurrent tapping.*
- [ ] **Delta-Based Counting**: Instead of sending absolute totals (`count: 45`), sync incremental deltas (`delta: +1`) with monotonic sequence numbers.
- [ ] **Cross-Tab `BroadcastChannel`**: Use browser `BroadcastChannel('dhikrly_tasbeeh')` to update other tabs on the same device instantly without hitting the network.
- [ ] **Idempotent Accumulation Engine**: Server and local database aggregate deltas using deduplication keys (`deviceId + actionId + timestamp`).

### Rank #5 · Dynamic Island & Sync Pill Refinements (`P1`)
*Elevate sensory satisfaction during preference saves and cloud synchronization.*
- [ ] **Liquid Morph Animation**: Refine transition between "Unsaved Preferences" pill and "Saved" state with spring physics.
- [ ] **Real-Time Network Health Indicator**: Subtle gold pulsing status dot when saving offline, turning solid emerald upon cloud confirmation.
- [ ] **Haptic Confirmation**: Trigger light native haptic vibration (`navigator.vibrate(10)`) when cloud sync successfully seals.

### Rank #6 · Background Push Notification Worker Consistency (`P1`)
*Guarantee timely Azān and Adhkār reminders on desktop and Safari PWA.*
- [ ] **VAPID Key Auto-Refresh**: Validate and renew Web Push subscriptions periodically to prevent expired endpoint drops.
- [ ] **Safari Desktop PWA Push Compatibility**: Support APNs Web Push standard for macOS Sonoma / Ventura installed PWAs.
- [ ] **Service Worker Wake Alarms**: Schedule periodic sync checks (`PeriodicSyncManager`) to warm up notifications before prayer boundaries.

### Rank #7 · Fine-Grained Geolocation Fallback (`P1`)
*Graceful location resolution when permissions are denied or GPS is unavailable.*
- [ ] **IP-Based Geolocation Fallback**: Fall back to lightweight edge IP lookup (Cloudflare headers / `ipapi.co`) when browser GPS prompt is rejected.
- [ ] **Offline Astronomical Ephemeris Grid**: Store approximate latitude/longitude coordinates for top 500 global Islamic cities offline.
- [ ] **Saved City Profile Recovery**: Persist last known accurate coordinates with timestamp to calculate prayer math even during complete offline flight modes.

### Rank #8 · Dhikrly Pro Modal & Halal Subscription Engine (`P1`)
*Frictionless upgrade experience aligned with Islamic ethical principles.*
- [ ] **Redesigned Pro Modal**: Highlight Halal Khidmah covenant (zero user data monetization, zero ads, zero dark patterns).
- [ ] **Regional Purchasing Power Parity (PPP)**: Automatic localized pricing (e.g. ₹199/yr in India, $9.99/yr in US, £8.99/yr in UK).
- [ ] **Offline Voucher / Sponsorship Codes**: Support 1-click code redemption for students of knowledge, donors, and offline pilgrims.
- [ ] **Multi-Gateway Payment Integration**: Stripe Elements, Apple In-App Purchase, Google Play Billing, and LemonSqueezy.

### Rank #9 · Monetization Blueprint ("How to Monetize") (`P1`)
*Sustainable, ethically grounded monetization strategy for Dhikrly.*
- [ ] **1-for-1 Waqf Sponsorship Model**: Every paid subscription sponsors a full free lifetime license for a verified Madrasah student or scholar in developing regions.
- [ ] **Tiered Halal Offering**:
  - *Free Tier (Forever)*: Full Ṣalāh times, 114 Surahs Qur'an, full *Ḥiṣn al-Muslim* adhkār, tasbīḥ counter, Halal food scanner.
  - *Patron / Pro Tier*: Studio ambient Haramayn multi-track mixer, unlimited custom audio voice packs, cloud backup sync, family Khatmah rooms.
  - *Lifetime Pilgrim Pass*: One-time perpetual license with physical engraved NFC Tasbīḥ bead companion.
- [ ] **Institutional & Masjid White-Label Widgets**: Embeddable prayer timetable and digital screen displays for community mosques.

### Rank #10 · Native Android App (Kotlin Compose) (`P2`)
*Native Android performance engineered for deep reliability.*
- [ ] **Exact Alarm Adhan Engine**: Native `AlarmManager.setAlarmClock()` implementation that bypasses aggressive OEM battery saving and Android Doze.
- [ ] **Material You Dynamic Theming**: Dynamic color palette extraction harmonizing Dhikrly accents with system wallpaper.
- [ ] **Wear OS Tiles & Complications**: 1-tap quick tasbīḥ counter tile and next-prayer complications for Galaxy Watch and Pixel Watch.
- [ ] **BiometricPrompt**: Fingerprint security protecting personal spiritual notes.

### Rank #11 · Native iOS & watchOS App (SwiftUI) (`P2`)
*Native Apple ecosystem integration with Swift 6 and SwiftUI.*
- [ ] **WidgetKit Widgets**: Lock-screen circular and rectangular prayer countdown widgets with Makrūh alert indicators.
- [ ] **Live Activities & Dynamic Island**: Real-time persistent countdowns for Suḥūr, Ifṭār, and Friday Sa‘at al-Istijābah.
- [ ] **watchOS Companion**: Digital Crown haptic tasbīḥ counter enabling discreet counting on the wrist.
- [ ] **FaceID Security**: Biometric lock for missed prayer (Qadā) balances and spiritual journal entries.

### Rank #12 · Native macOS Menu Bar Companion (AppKit) (`P2`)
*Lightweight desktop companion for focus and worship.*
- [ ] **AppKit Menu Bar Status Item**: Subtle prayer clock displaying minutes remaining until next Ṣalāh in the system menu bar.
- [ ] **Global Hotkey (<kbd>⌥+Space</kbd>)**: Floating spotlight overlay to instantly search du'as or count adhkār over any full-screen app.
- [ ] **Control Center Media Integration**: Control Haramayn ambient soundscapes with native media keys.
- [ ] **Floating Study Window**: Compact offline Mushaf and Tafsīr split-view for desk workers.

### Rank #13 · Insights Analytics Aggregation Performance (`P2`)
*High-speed client-side graphing for long-term spiritual records.*
- [ ] **Web Worker Data Aggregation**: Offload 365+ day historical streak calculations and chart datasets to a background Web Worker.
- [ ] **Incremental Month Cache**: Pre-compute monthly adherence summaries in `localStorage` to avoid re-parsing raw day logs on each visit.
- [ ] **Virtual Canvas Rendering**: Virtualize long list views and render charts with canvas for smooth 60 FPS scrolling.

### Rank #14 · Enhanced Tajwīd Visualization & Learning Engine (`P2`)
*Visual learning tool for proper Qur'an recitation.*
- [ ] **Color-Coded Tajwīd Rules**: Visual indicator engine on the Qur’an reader highlighting Ghunnah, Qalqalah, Idghām, Ikhfā’, and Madd.
- [ ] **Interactive Tajwīd Legend**: Tap any highlighted letter to view the underlying rule, linguistic explanation, and audio pronunciation snippet.
- [ ] **Beginner / Advanced Toggle**: Allow users to toggle between color-coded recitation mode and plain Uthmani script.

### Rank #15 · Community & Family Khatmah Reading Rooms (`P2`)
*Collective worship and group Qur'an completion.*
- [ ] **Khatmah Room Creation**: Create private invite links for family members or study circles during Ramadan.
- [ ] **Interactive 30 Juz Board**: Members claim individual Juz; real-time checkmarks update as members finish recitation.
- [ ] **Collective Du‘ā Celebration**: Automated notification and collective Du'a Khatm al-Qur'an when all 30 Juz are completed.

### Rank #16 · Social Media Growth Engine ("Social Media Dhikrly") (`P2`)
*Organic growth through beautiful Islamic typography and daily shares.*
- [ ] **Automated Daily Ayah Card Generator**: 1-click generation of beautifully formatted, typography-centric quotes optimized for Instagram Stories and WhatsApp Status.
- [ ] **Milestone Streak Badges**: Shareable graphic cards celebrating 7-day, 30-day, and 100-day Ṣalāh and Adhkār milestones (without guilt mechanics).
- [ ] **Dynamic OpenGraph Cards (`/api/og`)**: Next.js Edge `@vercel/og` generating dynamic metadata previews when users share Surahs, Du'as, or Ramadan countdowns.

### Rank #17 · Dedicated Scalable Backend Blueprint (Go / Rust) (`P3`)
*Planning the high-performance backend architecture.*
- [ ] **Service Architecture Blueprint**:
  - `gateway-service` (Go / gRPC + HTTP/3): Request routing, rate-limiting, and client auth.
  - `prayer-ephemeris-service` (Rust): Sub-millisecond astronomical prayer calculations with Redis cache.
  - `sync-service` (Go / WebSockets): Bi-directional live synchronization of prayer logs and tasbīḥ counts.
- [ ] **Database Architecture**: TimescaleDB for temporal prayer logs + PostgreSQL for core identity and permissions.
- [ ] **OpenAPI 3.1 & Proto Contracts**: Strongly typed schema contracts shared between Go backend, Swift iOS, and Kotlin Android clients.

### Rank #18 · Database Backups & Disaster Recovery Strategy (`P3`)
*Zero-data-loss protection for user spiritual history.*
- [ ] **Automated Continuous WAL Archiving**: Stream PostgreSQL Write-Ahead Logs (WAL) continuously to Cloudflare R2 / AWS S3 using `WAL-G`.
- [ ] **Daily Encrypted Snapshot Dumps**: Daily compressed `pg_dump` backups encrypted with GPG and stored across multi-region object storage.
- [ ] **Automated Recovery Drills**: Weekly automated staging environment restore tests verifying backup integrity and measuring RTO (<15 min) and RPO (<1 min).

### Rank #19 · Event Streaming with Kafka / Redpanda ("Kafka & All") (`P3`)
*High-throughput event infrastructure for notifications and telemetry.*
- [ ] **Redpanda / Kafka Event Cluster**: Ultra-low-latency event log running locally or in managed cloud for event processing.
- [ ] **Event Topics**:
  - `notifications.adhan.dispatch`: High-priority time-sensitive Azān delivery queue distributed across geographical partitions.
  - `user.habits.updated`: Aggregation stream for weekly summaries and streak recalculation.
  - `khatmah.progress.broadcast`: Real-time fanout topic for collective Khatmah reading rooms.
- [ ] **Consumer Groups**: Decouple notification dispatchers, analytics crunchers, and WebSocket broadcast workers.

### Rank #20 · Horizontal Scaling, CDN & Edge Caching Architecture (`P3`)
*Global low-latency delivery for millions of daily active users.*
- [ ] **PgBouncer Connection Pooling**: Manage thousands of concurrent mobile app connections with transaction-level pooling.
- [ ] **Read Replicas**: Distribute read-heavy queries (prayer times lookup, static content metadata) across geographical read replicas.
- [ ] **Cloudflare Edge Cache Rules**: Cache immutable Qur'an audio stems, Surah text packets, and vector assets at 300+ global edge nodes with 99.9% cache hit ratios.

### Rank #21 · Zero-Knowledge Client-Side Encryption (`P3`)
*Total privacy and security for personal prayers.*
- [ ] **End-to-End Cryptographic Envelope**: User spiritual notes, missed prayer balances, and Zakāt calculations are encrypted with the user's passphrase before reaching cloud storage.
- [ ] **Blinded Cloud Storage**: Supabase and backend servers only store encrypted ciphertext blobs.
- [ ] **Secure Multi-Device QR Pairing**: Secure key exchange between desktop and mobile devices via ephemeral QR codes without exposing master keys.

### Rank #22 · Whisper v3 GPU Speech Inference Pods (`P3`)
*AI-powered Qur'an memorization coach with zero data retention.*
- [ ] **Dedicated GPU Inference Cluster**: Host lightweight Whisper v3 / Vosk models with ONNX Runtime on NVIDIA L4 / T4 GPU instances.
- [ ] **Sub-150ms Recitation Alignment**: Real-time phonetic alignment for interactive Ayah fading ("Mist Mode" / Tadrij) during oral recitation.
- [ ] **Tajwīd Hesitation Detection**: Acoustic analysis identifying missed Ghunnah or hesitation on challenging Arabic phonemes.
- [ ] **Zero Voice Retention Guarantee**: Ephemeral in-memory audio processing where voice frames are analyzed in RAM and discarded immediately without logging.

---

## 3. Completed Features (Production Live)

The following capabilities are fully engineered, tested, and actively deployed in production:

### Ṣalāh & Astronomical Timings
- **Astronomical Prayer Calculation Engine**: Precision on-device prayer calculations (Fajr, Shurūq, Dhuhr, ‘Asr, Maghrib, ‘Ishā’) with automatic GPS geolocation, Madhhab selection (Hanafi / Shafi‘i/Standard), and major calculation methodologies (MWL, ISNA, Egypt, Makkah, Karachi).
- **Prohibited / Makrūh Prayer Time Alerts (`#FF3A20`)**: Real-time guards alerting users during voluntary prayer forbidden windows (Sunrise/Shurūq, Midday Zawāl, and Sunset/Ghurūb) with distinct alert vermilion UI indicators.
- **Local Masjid Iqāmah & Azān Tracker**: Support for up to 5 community mosques with custom Iqāmah schedules, Azān offsets, and upcoming prayer previews.
- **Slide-to-Finish Daily Prayer Log**: Interactive completion slider with undo safety, Qadā calculation, and offline persistence.
- **Pre-Prayer Warning Timers**: Customizable alerts 5, 10, or 15 minutes prior to Azān.

### Authentic Adhkār & Du‘ās
- **10,000 Istighfār Sanctuary & Virtues**: Dedicated high-repetition Istighfār sanctuary featuring a tactile 33-bead Tasbeeh dial button with step multipliers (+1, +10, +33, +100), quick-increment grid (+1 to +1,000), multi-level undo, 4 authentic Prophetic formulas (Astaghfirullāh, Wa atūbu ilayh, Rabbi-ghfir lī, Sayyid al-Istighfār), 5 milestone reflections (1k, 2.5k, 5k, 7.5k, 10k), scriptural virtues drawer from Qur'an (Surah Nūḥ 71:10-12, Al-Anfāl 8:33, Hūd 11:52) and Sunnah, fullscreen focus mode modal, seamless cross-device Supabase account sync, and a dedicated 10,000 Istighfār tab on the Spiritual Insights page with KPI cards, interactive counter, milestone roadmap, and daily history logs.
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
- **Offline Qur’an Full Download Package**: Complete local-first V2 engine storing Surah text, translations, transliteration, and word-by-word metadata in `IndexedDB` (`dhikrly_offline_quran_v2` via `idb-keyval` with V1 migration) and audio in CacheStorage (`dhikrly-quran-audio-v2`). Supports individual Surahs, Juz (1–30), Jumu'ah presets, and full 114-Surah reciter packs with concurrency-limited resumable queues (pause/resume/cancel, exponential backoff + jitter, Service Worker Background Fetch + chunked HTTP `Range` fallback), live `navigator.storage.estimate()` / `.persist()` Storage Inspector, cellular & low-space warnings, single/reciter/all purge, and Electron desktop support behind `NEXT_PUBLIC_FF_OFFLINE_QURAN`.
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

## 4. Roadmap Execution Timeline

```
┌────────────────────────────────────────────────────────────────────────┐
│ Phase 1 · Q1-Q2 2026: Audio Engine, Offline & Instant Sync (Active)    │
├────────────────────────────────────────────────────────────────────────┤
│ • Offline Qur'an download manager (IndexedDB storage & audio packs)    │
│ • Real human Qāri' studio audio for all 38+ daily adhkār & du‘ās       │
│ • Instant WebSocket & BroadcastChannel multi-device tasbīḥ sync        │
│ • Dhikrly Pro modal, regional PPP pricing & Waqf 1-for-1 pass         │
│ • Makrooh prayer windows & worldwide masjid locator refinements        │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│ Phase 2 · Q2-Q3 2026: Native Prototypes, Tajwīd & Community Khatmah    │
├────────────────────────────────────────────────────────────────────────┤
│ • Native iOS SwiftUI & Android Compose initial prototypes              │
│ • macOS AppKit menu bar companion status item & global hotkey          │
│ • Enhanced Tajwīd color-coded visualizer & tap-to-learn audio          │
│ • Community & family Khatmah collaborative reading rooms               │
│ • Automated daily Ayah card generator for social media growth          │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│ Phase 3 · Q3-Q4 2026: Dedicated Backend, App Store Launches & Infra    │
├────────────────────────────────────────────────────────────────────────┤
│ • Go / Rust high-performance dedicated API gateway                     │
│ • Redpanda / Kafka event streaming pipeline for Azān notifications     │
│ • Automated database WAL archiving & disaster recovery testing         │
│ • Native iOS app release on Apple App Store (WidgetKit & Live Act.)    │
│ • Native Android app release on Google Play (Exact Alarms & Wear OS)   │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│ Phase 4 · 2026+: Global Scaling, Whisper AI & Zero-Knowledge Security  │
├────────────────────────────────────────────────────────────────────────┤
│ • Whisper v3 GPU speech inference pods for live Ayah fading (Mist Mode)│
│ • Zero-knowledge client-side AES-256 encryption with QR key exchange   │
│ • Standalone Apple Watch & Wear OS applications                        │
│ • Multi-region read replicas and global Cloudflare edge caching        │
└────────────────────────────────────────────────────────────────────────┘
```
