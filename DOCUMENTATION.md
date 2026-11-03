# Dhikrly (ذِكْرلي) — Complete Architecture, Feature Specifications & Workflow Documentation

> **Version:** 2.4.3  
> **Platform Support:** Web PWA, iOS (Safari PWA), Android (Chrome PWA), Native macOS Apple Silicon (`.dmg`)  
> **Repository:** [https://github.com/nazrulislambhat/dhikrly](https://github.com/nazrulislambhat/dhikrly)  
> **Live App:** [https://dhikrly.com](https://dhikrly.com)

---

## 📑 Table of Contents

1. [Executive Summary & Core Philosophy](#1-executive-summary--core-philosophy)
2. [System Architecture & Technology Stack](#2-system-architecture--technology-stack)
3. [Setup, Configuration & Local Development](#3-setup-configuration--local-development)
4. [Feature Deep-Dives: Specifications, Workflows & Rationale](#4-feature-deep-dives-specifications-workflows--rationale)
   - [4.1 Daily Adhkār & Khushū‘ Flow Suite](#41-daily-adhkār--khushū-flow-suite)
   - [4.2 Ṣalāh Times, Jurisprudence & Local Masjids](#42-ṣalāh-times-jurisprudence--local-masjids)
   - [4.3 Holy Qur’an Reader, Word-by-Word & Hifz Memorization](#43-holy-quran-reader-word-by-word--hifz-memorization)
   - [4.4 Qur’an Reading Tracker & Khatm Insights](#44-quran-reading-tracker--khatm-insights)
   - [4.5 Jumu'ah Mode (Friday Spiritual Companion)](#45-jumuah-mode-friday-spiritual-companion)
   - [4.6 Zakāt & Nisāb Threshold Calculator](#46-zakāt--nisāb-threshold-calculator)
   - [4.7 Smart Missed Prayer (Qadā) Tracker](#47-smart-missed-prayer-qadā-tracker)
   - [4.8 Liquid-Damped Qibla Compass](#48-liquid-damped-qibla-compass)
   - [4.9 Halal Barcode Scanner & E-Number Dictionary](#49-halal-barcode-scanner--e-number-dictionary)
   - [4.10 Ramadan & Fasting Hub](#410-ramadan--fasting-hub)
   - [4.11 Ambient Focus Soundscapes & Breathing Pacer](#411-ambient-focus-soundscapes--breathing-pacer)
   - [4.12 99 Names of Allāh, Tadabbur, Sunnah Habits & Fiqh Library](#412-99-names-of-allāh-tadabbur-sunnah-habits--fiqh-library)
   - [4.13 Personalization, Theming & Data Sovereignty](#413-personalization-theming--data-sovereignty)
   - [4.14 Cross-Device Cloud Synchronization Engine](#414-cross-device-cloud-synchronization-engine)
   - [4.15 Native Apple Silicon macOS Desktop Application](#415-native-apple-silicon-macos-desktop-application)
   - [4.16 PWA Service Worker & Web Push Notifications](#416-pwa-service-worker--web-push-notifications)
5. [Freemium SaaS Model & Monetization Architecture](#5-freemium-saas-model--monetization-architecture)
6. [CI/CD Pipeline & Automated macOS Builds](#6-cicd-pipeline--automated-macos-builds)
7. [Go-To-Market (GTM) & Launch Strategy](#7-go-to-market-gtm--launch-strategy)
8. [Future Roadmap & Long-Term Vision](#8-future-roadmap--long-term-vision)

---

## 1. Executive Summary & Core Philosophy

### 1.1 The Dhikrly Mission
Dhikrly is an open, modern, privacy-first Islamic lifestyle and mindfulness ecosystem designed to eliminate digital clutter, commercial advertisements, and invasive tracking from Muslim worship.

Unlike mainstream Islamic applications that monetize by selling geolocation records to data brokers or interrupting prayer with third-party video ads, Dhikrly is built on three foundational pillars:
1. **Sacred Distraction-Free Space:** Zero commercial advertisements, zero analytics pixels (no Facebook Pixel, no Google Analytics trackers), and zero behavioral data monetization.
2. **Local-First Data Sovereignty:** All computations (prayer times, missed prayer balances, Khatm logs, and audio bookmarks) execute strictly on the client device. Syncing to the cloud is opt-in, encrypted, and completely exportable at any time.
3. **Deep Spiritual Polish (Khushū‘):** Every interaction—from haptic bead feedback and liquid-damped compass needles to verse range looping and Jumu‘ah detection—is engineered for spiritual mindfulness.

### 1.2 The Freemium SaaS + Waqf Philosophy
Dhikrly implements a principled **Freemium SaaS + Student Waqf** model:
* **Core Worship is 100% Free Forever:** Obligatory and foundational worship tools (5 daily prayer times, full 114 Surahs Qur'an reader, authentic Adhkār, Qibla compass, and local history) will never be paywalled.
* **Pro Tier Powers Sustainable Infrastructure:** High-bandwidth features (encrypted multi-device cloud sync, high-bitrate studio audio soundscapes, deep annual soul analytics, and upcoming AI memorization coaching) are supported via Pro memberships.
* **1-for-1 Student Waqf:** Every annual or lifetime Pro subscription funds a free Pro account for a dedicated student of Islamic knowledge worldwide as a *Ṣadaqah Jāriyah*.

---

## 2. System Architecture & Technology Stack

```
┌────────────────────────────────────────────────────────────────────────┐
│                        Dhikrly Frontend Layer                          │
│        Next.js 16 (App Router) + React 19 + Tailwind CSS v4             │
│   Client Components (Interactive)  │  Server Components (SEO & Static) │
└──────────────────────────┬──────────────────────────┬──────────────────┘
                           │                          │
        ┌──────────────────┴───────────────┐ ┌────────┴──────────────────┐
        │        Local Device Layer        │ │        Cloud Sync Layer   │
        │  • LocalStorage (Fast State)     │ │  • Supabase (PostgreSQL)  │
        │  • Web Audio API (Chimes/Beads)  │ │  • Row-Level Security     │
        │  • DeviceOrientation (Compass)   │ │  • Sync Queue Engine      │
        │  • Service Worker (PWA Cache)    │ │  • Web Push (VAPID Cron)  │
        └──────────────────┬───────────────┘ └───────────────────────────┘
                           │
┌──────────────────────────┴─────────────────────────────────────────────┐
│                      Desktop Runtime (macOS)                           │
│  Electron 45 + In-Process Node Loop + Port 39482 + Metal GPU Accel    │
└────────────────────────────────────────────────────────────────────────┘
```

### 2.1 Core Technologies

| Layer | Technology | Version | Purpose |
|---|---|---|---|
| **Framework** | [Next.js](https://nextjs.org/) | `16.1.7` | App Router, Server-Side Rendering (SSR), Static Generation & Server Components |
| **UI Library** | [React](https://react.dev/) | `19.2.3` | High-performance reactive interface with concurrent hydration guards |
| **Desktop Runtime** | [Electron](https://www.electronjs.org/) | `45.0.0` | Native macOS Apple Silicon execution without external Node dependencies |
| **Packager** | [electron-builder](https://www.electron.build/) | `26.18.0` | DMG packaging, code signature scaffolding, and auto-update artifacts |
| **Styling** | [Tailwind CSS](https://tailwindcss.com/) | `4.2.1` | Modern PostCSS engine with dynamic CSS custom properties for theming |
| **Icons** | [Lucide React](https://lucide.dev/) | `1.54.0` | Clean, lightweight SVG iconography |
| **Astronomical Math**| [adhan](https://github.com/batoulapps/adhan-js) | `4.4.3` | Precise solar trigonometric calculations for prayer times |
| **Visual Charts** | [Recharts](https://recharts.org/) | `2.12.7` | SVG data visualization for Khatm and Ṣalāh habit streaks |
| **Backend & Auth** | [Supabase](https://supabase.com/) | `2.99.2` | PostgreSQL 15, Row Level Security (RLS), and OAuth PKCE |
| **Push Reminders** | [web-push](https://github.com/web-push-libs/web-push) | `3.6.7` | RFC 8291 Web Push notifications via VAPID keys |
| **Barcode Scan** | Native Web BarcodeDetector | Built-in | Client-side camera barcode detection with zero external bundle bloat |
| **Testing** | [Vitest](https://vitest.dev/) | `3.2.7` | Lightning-fast ESM unit and component test runner |

### 2.2 Storage Architecture & Keys
Dhikrly employs a **local-first storage architecture**:
* Every action updates `localStorage` synchronously so the interface feels instantaneous (<16ms).
* If authenticated, mutations are buffered into an append-only sync queue and synced to Supabase asynchronously with exponential backoff.

#### Canonical Storage Keys
* `adhkar_checked_v3`: Record of today's completed Adhkār keys (`{ [duaId]: boolean }`).
* `adhkar_streak_v3`: Current streak, best streak, and last completed date (`YYYY-MM-DD`).
* `salah_log_v1`: 400-day rolling record of daily prayer statuses (Fard, Sunnah, Tahajjud, Nafl).
* `salah_settings_v1`: Calculation authority, Asr Madhhab, GPS coordinates, and local masjid settings.
* `dhikrly_quran_tracker_v1`: Completed Surahs list (1..114) and detailed reading logs.
* `dhikrly_qada_tracker_v1`: Balances of missed Fard prayers (Fajr, Dhuhr, Asr, Maghrib, Isha, Witr).
* `dhikrly_user_profile_v1`: Display name, avatar URL, accent color, Niyyah aspiration, and Fiqh tradition.
* `dhikrly_pro_status_v1`: Active subscription tier, activation timestamps, and sponsor promo codes.
* `dhikrly_tasbeeh_lifetime_v1`: Lifetime bead counts, sessions completed, and daily bests.
* `dhikrly_daily_todos_v1`: Daily spiritual tasks and custom goals.

---

## 3. Setup, Configuration & Local Development

### 3.1 Prerequisites
* **Node.js:** `v20.x` or `v22.x` (LTS recommended)
* **Package Manager:** `npm` (included with Node)
* **Git:** `v2.40+`

### 3.2 Environment Variables
Copy `.env.local.example` to `.env.local`:
```bash
cp .env.local.example .env.local
```

| Variable | Required | Description |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Optional | Supabase project URL (`https://<project>.supabase.co`). When omitted, app runs 100% offline. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Optional | Supabase anonymous public API key. |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional | Server-only admin key used for account deletion (`/api/auth/delete-account`). |
| `NEXT_PUBLIC_SITE_URL` | Optional | Canonical web URL (`https://dhikrly.com` or `http://localhost:3000`). |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Optional | Public VAPID key for browser push notification registration. |
| `VAPID_PRIVATE_KEY` | Optional | Private VAPID key used by scheduled notification crons. |
| `VAPID_EMAIL` | Optional | Contact email associated with Web Push (`mailto:hello@dhikrly.com`). |
| `CRON_SECRET` | Optional | Bearer secret required to trigger `/api/cron/notifications`. |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Optional | Stripe Publishable Key (`pk_test_...` or `pk_live_...`) for client checkout redirect. |
| `STRIPE_SECRET_KEY` | Optional | Server-side Stripe Secret Key for Checkout Sessions & Customer Portal creation. |
| `STRIPE_WEBHOOK_SECRET` | Optional | Secret for validating `stripe-signature` on `/api/stripe/webhook`. |

### 3.3 Running Locally

```bash
# 1. Install dependencies
npm install

# 2. Start Next.js development server
npm run dev

# 3. Run full test suite (18 test files, 98 tests)
npm test

# 4. Strict TypeScript validation
npm run type-check

# 5. Production Web build test
npm run build
```

### 3.4 Native Desktop Development (macOS)
```bash
# Run Electron against the local Next.js instance
npm run electron:dev

# Build standalone Apple Silicon .dmg installer
npm run build:desktop
```
The resulting installer is output to `dist/Dhikrly-macOS.dmg`.

---

## 4. Feature Deep-Dives: Specifications, Workflows & Rationale

---

### 4.1 Daily Adhkār & Khushū‘ Flow Suite
* **Routes:** `/` (Home), `/adhkar` (Fortress of the Muslim)
* **Components:** [`components/DhikrFlowModal.tsx`](file:///Users/nazrul/code/dhikrly/components/DhikrFlowModal.tsx), [`components/DuaCard.tsx`](file:///Users/nazrul/code/dhikrly/components/DuaCard.tsx), [`components/TasbihCounter.tsx`](file:///Users/nazrul/code/dhikrly/components/TasbihCounter.tsx)

#### Specifications & Workflows
* **Curated authentic catalog:** Contains morning, evening, after-prayer, before-sleep, and wake-up adhkār derived from *Ḥiṣn al-Muslim* (Fortress of the Muslim).
* **Interactive Counter:** Each card tracks target repetitions (e.g. $3\times$, $33\times$, $100\times$). Tapping decrements remaining repetitions with simulated tactile clicks and optional wood/stone audio feedback.
* **Khushū‘ Flow Modal:** Fullscreen, distraction-free recitation sheet launched from the top bar or individual cards. Features:
  * Central circular progress disc with active counter.
  * **Batch Complete Key (`C`):** Allows instant completion of high-repetition adhkār ($100\times$, $1000\times$) for users who recite using physical misbahah beads.
  * Auto-advance mode that transitions to the next du'ā once the target count is satisfied.

#### Why It Works This Way
1. **Minimizing Cognitive Fatigue:** In standard apps, reciting $100\times$ requires tapping a smartphone screen 100 times, which distracts from the contemplation of the words. The `C` shortcut and batch complete button bridge the gap between physical tasbīḥ beads and digital tracking.
2. **Audio-Haptic Resonance:** Synthesized Web Audio clicks provide sensory confirmation without requiring high-volume audio, preserving privacy in public masjids.

---

### 4.2 Ṣalāh Times, Jurisprudence & Local Masjids
* **Routes:** `/salah`, `/masjids`
* **Components:** [`components/salah/PrayerTimesCard.tsx`](file:///Users/nazrul/code/dhikrly/components/salah/PrayerTimesCard.tsx), [`components/salah/LocalMasjidModal.tsx`](file:///Users/nazrul/code/dhikrly/components/salah/LocalMasjidModal.tsx), [`lib/masjidFilter.ts`](file:///Users/nazrul/code/dhikrly/lib/masjidFilter.ts)

#### Specifications & Workflows
* **Solar Astronomical Calculations:** Utilizes `adhan-js` to compute precise Fajr, Sunrise, Dhuhr, Asr, Maghrib, and Isha coordinates.
* **Jurisprudence (Madhhab) Precision:**
  * **Standard (Jamhūr):** Shāfi‘ī, Mālikī, and Ḥanbalī convention where ‘Asr begins when an object's shadow equals its height ($1\times$).
  * **Ḥanafī:** ‘Asr begins when an object's shadow equals twice its height ($2\times$).
* **Calculation Authorities:** Supports 10 international standards (Karachi, MWL, ISNA, Umm Al-Qura, Egyptian General Authority, Dubai, Qatar, Kuwait, Singapore, Tehran).
* **Makrooh (Prohibited) Prayer Times:** Calculates and visually highlights prohibited prayer windows:
  1. From sunrise until the sun has risen above the horizon (~15–20 minutes post-sunrise).
  2. *Zawal* (solar zenith / midday) immediately preceding Dhuhr.
  3. Between ‘Asr and Maghrib sunset.
* **Local Masjid Time Overrides:** Users can input their local mosque’s custom Iqāmah timings, which take precedence over generic astronomical calculations.
* **Save & Sync Nimaz Engine:** Dedicated 1-tap Save & Sync action across the date navigation header, tracker sidebar, and completion footer that writes to `salah_log_v1`, triggers non-destructive cloud synchronization (`useSalahSync`), and broadcasts `dhikrly:salah-logs-updated` to immediately refresh all graphs, punctuality heatmaps, and habit trends across `/insights` and the home page.
* **Masjid Locator (`/masjids`):** Searches OpenStreetMap Overpass and Nominatim APIs within a 5–50km radius. Uses `lib/masjidFilter.ts` to strictly filter out non-Muslim places of worship (temples, churches, gurdwaras, ruins) based on token analysis and explicit religious tags.

#### Why It Works This Way
1. **Fiqh Diversity:** A Muslim in the UK following the Ḥanafī school will pray ‘Asr significantly later than a Shāfi‘ī counterpart. Forcing one calculation standard causes missed prayers or friction with local communities.
2. **Protecting Prayer Validity:** Classical fiqh explicitly forbids voluntary prayers (*Nawāfil*) during the three Makrooh intervals. Dhikrly surfaces these windows in real time to prevent accidental invalid prayers.
3. **Strict Place-of-Worship Vetting:** Standard OpenStreetMap queries for `amenity=place_of_worship` return all religious shrines. `lib/masjidFilter.ts` eliminates false positives so users are never misdirected.

---

### 4.3 Holy Qur’an Reader, Word-by-Word & Hifz Memorization
* **Routes:** `/quran`
* **Components:** [`components/QuranLoopModal.tsx`](file:///Users/nazrul/code/dhikrly/components/QuranLoopModal.tsx), [`components/QuranWordModal.tsx`](file:///Users/nazrul/code/dhikrly/components/QuranWordModal.tsx)

#### Specifications & Workflows
* **114 Surahs:** Complete text available in both **Indo-Pak script** (preferred in South Asia) and **Uthmani script** (preferred in Arab world and worldwide), with English translations (Sahih International).
* **Word-by-Word (WBW) Translation:** Tapping any Arabic word triggers an analytical modal displaying:
  * Isolated Arabic word and vocalized transliteration.
  * Direct English meaning.
  * Root word etymology.
  * Isolated word pronunciation audio directly streamed from CDN.
* **Hifz Recite Mode (Active Recall):** Conceals upcoming verses behind a soft Gaussian blur. Reciters recite from memory and tap to reveal verses sequentially or use *"Reveal Next"* to test retention.
* **Repetition & Loop Engine:**
  * Repeat single Ayah $N$ times ($1\times, 3\times, 5\times, 10\times, \infty$).
  * Interval range looping (e.g. repeat Ayah 1 to 7 three times) for rhythmic memorization.
* **Background Audio Keep-Alive:** Implements a silent audio loop buffer in `lib/mediaSession.ts` to prevent iOS Safari and Android Chrome from killing media playback when the screen locks.

#### Why It Works This Way
1. **Cognitive Science of Memorization:** Passive reading does not reinforce synaptic memory. The Hifz veiling mode leverages active recall—the proven gold standard for Quranic Hifdh.
2. **Bypassing Mobile Browser Throttling:** Mobile browsers aggressively terminate background JavaScript audio timers after 30 seconds of lock screen inactivity. The `startBackgroundAudioKeepAlive` worker maintains a low-overhead audio session, ensuring uninterrupted recitation.

---

### 4.4 Qur’an Reading Tracker & Khatm Insights
* **Routes:** `/insights`
* **Storage:** [`lib/quranTracker.ts`](file:///Users/nazrul/code/dhikrly/lib/quranTracker.ts)

#### Specifications & Workflows
* **114-Surah Status Grid:** Interactive visual matrix showing read, unread, and completed Surahs with instant batch presets (*+ First 5 Surahs*, *+ Juz 30*).
* **Reading Logs:** Detailed reflection log capturing exact verses read (from Ayah $X$ to $Y$), timestamps, and personal reflections.
* **Khatm Completion Forecast:** Calculates percentage completion toward the total 6,236 Ayahs and projects an estimated completion date based on 7-day rolling velocity.

#### Why It Works This Way
* **Overcoming Khatm Procrastination:** Many Muslims begin reading the Qur'an during Ramadan and stop after Surah Al-Baqarah. Visual micro-milestones and Juz 30 completion badges encourage sustained year-round reading habits.

---

### 4.5 Jumu'ah Mode (Friday Spiritual Companion)
* **Components:** [`components/JumuahBanner.tsx`](file:///Users/nazrul/code/dhikrly/components/JumuahBanner.tsx)
* **Logic:** [`lib/jumuah.ts`](file:///Users/nazrul/code/dhikrly/lib/jumuah.ts)

#### Specifications & Workflows
* **Automatic Friday Detection:** Automatically activates from Thursday sunset (Maghrib) until Friday sunset (Maghrib) according to Islamic calendar date transitions.
* **8 Sunan Checklist:**
  1. *Ghusl* (Full ritual bath)
  2. *Siwāk / Miswak* (Oral purification)
  3. *Clean Garments & ‘Itr / Perfume*
  4. *Surah Al-Kahf* (One-tap launcher directly into the Qur'an reader)
  5. *Abundant Salawāt* (Interactive $100\times$ counter with milestone feedback)
  6. *Early Arrival at the Masjid*
  7. *Quiet Attentiveness during the Khutbah*
  8. *Du’ā during the Hour of Response*
* **Sa'at al-Istijābah Calculator:** Dynamically computes the accepted hour of supplication between ‘Asr and sunset (Maghrib) using local GPS coordinates.

#### Why It Works This Way
* Friday is the weekly celebration for Muslims (*Sayyid al-Ayyām*). Automating the checklist only on Fridays removes interface clutter during weekdays while ensuring high spiritual intentionality on the blessed day.

---

### 4.6 Zakāt & Nisāb Threshold Calculator
* **Routes:** `/zakat`
* **Standards:** AAOIFI & Classical Fiqh

#### Specifications & Workflows
* **Dual Nisāb Benchmarks:**
  * **Gold Nisāb:** $87.48\text{ grams}$ ($7.5\text{ tolas}$ of 24K gold).
  * **Silver Nisāb:** $612.36\text{ grams}$ ($52.5\text{ tolas}$ of pure silver).
* **Custom Commodity Spot Prices:** Users can enter local gold and silver gram prices in 10 global currencies (USD, GBP, EUR, SAR, AED, INR, PKR, BDT, MYR, CAD).
* **Asset Allocation Categories:**
  1. Cash on hand and liquid bank deposits.
  2. Precious metals (jewelry, bullion, gold/silver coins).
  3. Investment shares, mutual funds, and equity portfolios.
  4. Commercial trade inventory and liquid business stock.
* **Deductions:** Accounts for short-term due liabilities and living expenses to calculate exact net Zakatable wealth subject to $2.5\%$ liability.
* **Quranic Distribution Guide:** In-depth explanation of the 8 eligible recipient categories designated in Surah At-Tawbah (9:60).

#### Why It Works This Way
* Modern wealth is rarely held in physical livestock or grain. The multi-asset breakdown simplifies modern liquid wealth assessment while upholding classical Shariah jurisprudence.

---

### 4.7 Smart Missed Prayer (Qadā) Tracker
* **Routes:** `/qada`
* **Storage:** [`lib/qadaStorage.ts`](file:///Users/nazrul/code/dhikrly/lib/qadaStorage.ts)

#### Specifications & Workflows
* **6 Obligatory Prayer Counters:** Fajr, Dhuhr, Asr, Maghrib, Isha, and Witr (required in Ḥanafī fiqh).
* **Maturity-Based Estimation Wizard:** Calculates lifetime missed prayers based on birth date, estimated age of puberty (*Bulūgh*), and years/months of laxity.
* **Velocity & Repayment Projection:** Projects exact completion calendar dates based on daily repayment pacing (e.g. praying 1 Qadā alongside each of the 5 daily Fard prayers).

#### Why It Works This Way
* Confronting thousands of missed prayers often causes spiritual despair. Pacing formulas transform a seemingly insurmountable obstacle into an achievable daily routine.

---

### 4.8 Liquid-Damped Qibla Compass
* **Routes:** `/qibla`
* **Algorithm:** [`lib/qibla.ts`](file:///Users/nazrul/code/dhikrly/lib/qibla.ts)

#### Specifications & Workflows
* **Great Circle Bearing Calculation:** Computes the forward azimuth from the user's latitude/longitude ($\phi_1, \lambda_1$) to the Ka’bah ($\phi_2 = 21.4225^\circ\text{ N}, \lambda_2 = 39.8262^\circ\text{ E}$):
  $$\theta = \text{atan2}\left(\sin(\Delta\lambda)\cos(\phi_2), \cos(\phi_1)\sin(\phi_2) - \sin(\phi_1)\cos(\phi_2)\cos(\Delta\lambda)\right)$$
* **Exponential Moving Average (EMA) Liquid Damping:** Smooths raw sensor noise via:
  $$\text{Heading}_t = \text{Heading}_{t-1} + \alpha \cdot \text{ShortestAngle}(\text{Raw}_t - \text{Heading}_{t-1})$$
  with smoothing coefficient $\alpha = 0.15$.
* **Discontinuity Wrap Correction:** Corrects the $0^\circ \leftrightarrow 360^\circ$ wrap-around point to prevent the needle from spinning a full $360^\circ$ when crossing magnetic North.

#### Why It Works This Way
* Raw mobile magnetometers are notoriously noisy. Without mathematical damping and circular interpolation, compass needles jitter violently, eroding user trust in the prayer direction.

---

### 4.9 Halal Barcode Scanner & E-Number Dictionary
* **Routes:** `/halal`
* **Data:** [`lib/halalData.ts`](file:///Users/nazrul/code/dhikrly/lib/halalData.ts)

#### Specifications & Workflows
* **Web `BarcodeDetector` API:** Scans UPC, EAN-13, and Code-128 barcodes directly via the device camera without shipping megabytes of third-party scanning libraries.
* **OpenFoodFacts Integration:** Fetches ingredient breakdowns and identifies additives.
* **Classification Taxonomy:** Categorizes additives into:
  * **Halal:** Pure vegetable origin, synthetic, or permissible minerals.
  * **Mushbooh (Doubtful):** Dual-source additives (e.g. E471 mono- and diglycerides) requiring manufacturer verification.
  * **Haram:** Porcine derivatives (pork gelatin, lard), carmine/cochineal insect extract (E120), or non-dhabihah animal fats.
* **Searchable E-Number Catalog:** Comprehensive offline dictionary of 100+ European food additives with detailed dietary verdicts.

---

### 4.10 Ramadan & Fasting Hub
* **Routes:** `/ramadan`
* **Logic:** [`lib/ramadan.ts`](file:///Users/nazrul/code/dhikrly/lib/ramadan.ts)

#### Specifications & Workflows
* **Suhoor & Iftar Countdown:** Live millisecond countdown to Fajr (start of fast) and Maghrib (Iftar).
* **Tarawih Prayer Tracker:** Tracks nightly completion of 8 or 20 Rak‘ahs.
* **30-Day Ramadan Khatm Planner:** Divides the 30 Juz across 30 days with daily progress checkpoints.

---

### 4.11 Ambient Focus Soundscapes & Breathing Pacer
* **Routes:** `/ambient`
* **Engine:** [`lib/ambientAudio.ts`](file:///Users/nazrul/code/dhikrly/lib/ambientAudio.ts)

#### Specifications & Workflows
* **Web Audio Synthesis:** Generates organic, non-musical nature soundscapes:
  * Rainfall on a copper masjid dome.
  * Night breeze through date palms.
  * Makkah courtyard ambience.
* **Dhikr Breathing Pacer:** Visual rhythmic expansion/contraction circle pacing 4-second inhalation, 4-second hold, and 4-second exhalation for meditative tasbīḥ.

---

### 4.12 99 Names of Allāh, Tadabbur, Sunnah Habits & Fiqh Library
* **Routes:** `/names`, `/tadabbur`, `/sunnah`, `/books`, `/umrah`
* **Curated Content:**
  * **99 Names (Asmā’ al-Ḥusnā):** Arabic vocalization, English meanings, and individual audio pronunciations.
  * **Tadabbur (Situational Du'ā):** Specific supplications organized by emotional and life states (anxiety, grief, debt, illness, gratitude, travel).
  * **Sunnah Player:** Prophetic lifestyle habits with audio narration and authentic Hadith citations.
  * **Sunni Fiqh Library:** Curated introductory and intermediate textbooks across the 4 Madhhabs (Ḥanafī, Mālikī, Shāfi‘ī, Ḥanbalī) with publisher links.
  * **Umrah Companion:** Step-by-step ritual progression tracker from Ihram and Tawaf to Sa'i and Tahallul.

---

### 4.13 Personalization, Theming & Data Sovereignty
* **Routes:** `/settings`
* **Engine:** [`lib/theme.ts`](file:///Users/nazrul/code/dhikrly/lib/theme.ts)

#### Specifications & Workflows
* **6 Live Theme Accents:** Sacred Emerald, Sunset Amber, Oasis Teal, Sapphire Sky, Damask Rose, and Night Amethyst. Modifies CSS custom properties on the root `<html>` element instantly.
* **Profile Avatars:** Supports 8 Islamic motifs (Hilal, Qur'an, Tasbih, Ka'bah) or custom user photo uploads compressed to `<35KB` via an in-memory HTML5 Canvas pipeline.
* **1-Click JSON Backup & Restore:** Downloads a complete, unencrypted JSON backup of all user records. Restores cleanly on any device with zero data lock-in.
* **GDPR Account & Cloud Deletion:** Authenticated users can invoke [`/api/auth/delete-account`](file:///Users/nazrul/code/dhikrly/app/api/auth/delete-account/route.ts) to permanently cascade-delete all cloud rows and auth credentials.

---

### 4.14 Cross-Device Cloud Synchronization Engine
* **Hooks:** [`hooks/useSync.ts`](file:///Users/nazrul/code/dhikrly/hooks/useSync.ts), [`hooks/useSalahSync.ts`](file:///Users/nazrul/code/dhikrly/hooks/useSalahSync.ts)

#### Specifications & Workflows
* **PostgreSQL Schema:** Row-Level Security (RLS) ensures users can strictly read and write rows where `auth.uid() = user_id`.
* **Conflict-Free Granular Sync (`practice_entries`):** Rather than syncing a monolithic daily JSON blob that overwrites edits made on another device, Dhikrly diffs and syncs individual practice items:
  ```sql
  create table public.practice_entries (
    user_id     uuid not null references auth.users(id) on delete cascade,
    date        date not null,
    area        text not null check (area in ('adhkar', 'salah')),
    item_key    text not null,
    value       jsonb not null,
    updated_at  timestamptz not null default now(),
    constraint practice_entries_user_item_unique unique (user_id, date, area, item_key)
  );
  ```
* **Offline Queue Replay:** Mutations performed while offline are queued in `adhkar_sync_queue_v3` and automatically drained once connectivity returns.

---

### 4.15 Native Apple Silicon macOS Desktop Application
* **Runtime:** [`electron/main.js`](file:///Users/nazrul/code/dhikrly/electron/main.js)
* **Packaging:** [`electron-builder.json`](file:///Users/nazrul/code/dhikrly/electron-builder.json)

#### Specifications & Workflows
* **In-Process Server Execution:** Instead of spawning a child Node process that triggers a terminal Dock icon, the Next.js standalone server runs in-process on Electron's libuv loop in ~43ms.
* **Port Pinning:** Pinned to `127.0.0.1:39482` so local storage, session cookies, and cached audio survive application restarts.
* **Metal GPU Acceleration:** Enabled zero-copy GPU rasterization and ProMotion 120 FPS display optimization.
* **External Google OAuth Protocol Return (`dhikrly://`):** To avoid Google's embedded webview blocking, authentication opens the system browser (Safari/Chrome) and returns credentials via the registered `dhikrly://` protocol scheme.
* **Ad-Hoc Code Signing & Gatekeeper (`scripts/after-pack.js`):** Injects standalone Next.js bundles and applies `codesign --force --deep -s -` to preserve the cryptographic resource seal. On macOS 14/15, open-source users can clear browser quarantine via `xattr -cr /Applications/Dhikrly.app`.

---

### 4.16 PWA Service Worker & Web Push Notifications
* **Service Worker:** [`public/sw.js`](file:///Users/nazrul/code/dhikrly/public/sw.js)
* **Cron Route:** [`app/api/cron/notifications/route.ts`](file:///Users/nazrul/code/dhikrly/app/api/cron/notifications/route.ts)

#### Specifications & Workflows
* **Caching Strategy:**
  * Static core assets (`/`, `/manifest.json`, icon assets) use **Cache-First**.
  * Dynamic app navigation uses **Network-First** with offline cache fallback.
* **VAPID Web Push:** Users can subscribe to automated morning and evening Adhkār reminders. A serverless cron executes hourly, matching user timezones and local notification preferences.
* **iOS Safari Accommodation:** Displays step-by-step guidance reminding iPhone users that Web Push requires adding the app to the iOS Home Screen (iOS 16.4+).

---

## 5. Freemium SaaS Model & Monetization Architecture

* **Specification Component:** [`components/DhikrlyProModal.tsx`](file:///Users/nazrul/code/dhikrly/components/DhikrlyProModal.tsx)
* **Roadmap Page:** [`app/pro/page.tsx`](file:///Users/nazrul/code/dhikrly/app/pro/page.tsx)
* **Pricing Engine:** [`lib/pricing.ts`](file:///Users/nazrul/code/dhikrly/lib/pricing.ts)

### 5.1 Plan Structure

| Plan | India (INR) | Global (USD) | Terms |
|---|---|---|---|
| **Free Forever** | ₹0 | $0 | Core Adhkār, 5 Daily Ṣalāh, 114 Surahs Qur'an, Qibla, Zero Ads |
| **Annual Pro Pass** | ₹1,199 / yr | $24.99 / yr | Save 33%, Billed Annually, Instant Activation |
| **Monthly Pass** | ₹149 / mo | $2.99 / mo | Month-to-month flexibility, Cancel anytime |
| **Lifetime Waqf Pass** | ₹2,499 one-time | $49.99 one-time | Lifetime VIP Access + Sponsors 1 Full Student Account |

### 5.2 Pro Feature Matrix
* **Encrypted Multi-Device Sync:** Unlimited phones, tablets, and desktop computers kept in real-time sync.
* **Studio Ambient Soundscapes:** High-bitrate synthesized natural focus environments.
* **Spiritual Soul Analytics:** Annual reflections, consistency trends, and monthly punctuality scorecards.
* **Family & Halāqah Circles:** Shared Khatm completion goals with family members.
* **AI Hifdh Coach (Upcoming):** Interactive voice recitation listener flagging pronunciation and memory lapses.
* **1-for-1 Student Waqf:** Sponsoring a student of knowledge in need.

### 5.3 Stripe Payment Integration Architecture

Dhikrly uses **Stripe** exclusively as its payment gateway to support recurring subscriptions, autopay with 1-click self-serve cancellation, and one-time lifetime Waqf passes for both Indian patrons (in INR `₹`) and international patrons worldwide (in USD `$`).

#### Backend Endpoints
* **`POST /api/stripe/create-checkout-session`:**
  * Validates plan (`annual`, `monthly`, `lifetime`) and region (`IN`, `GLOBAL`).
  * Converts amounts to subunits (paise for INR: 119900, 14900, 249900; cents for USD: 2499, 299, 4999).
  * Automatically creates a Stripe Checkout Session with `mode: 'subscription'` for recurring annual/monthly plans and `mode: 'payment'` for one-time lifetime Waqf passes.
  * Injects line items with inline dynamic `price_data`, recurring intervals, and product descriptions without requiring pre-created Stripe price IDs.
  * Links user metadata (`userId`, `planId`, `region`) and sets return redirect URLs.
* **`GET /api/stripe/session-status`:**
  * Retrieves session status via `stripe.checkout.sessions.retrieve(sessionId)`.
  * Verifies payment status (`isPaid: session.payment_status === 'paid'`).
  * If authenticated in Supabase, upserts into the `user_subscriptions` table with `stripe_customer_id`, `stripe_subscription_id`, and `stripe_checkout_session_id`.
* **`POST /api/stripe/create-portal-session`:**
  * Creates a self-serve Stripe Customer Billing Portal session (`stripe.billingPortal.sessions.create`).
  * Allows users to update payment methods, download official invoices, or cancel recurring autopay in 1 click.
* **`POST /api/stripe/webhook`:**
  * Receives asynchronous events (`checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_succeeded`, `invoice.payment_failed`).
  * Cryptographically validates `stripe-signature` against `STRIPE_WEBHOOK_SECRET` via `stripe.webhooks.constructEvent`.
  * Syncs active/cancelled status in Supabase database.

#### Client Checkout Flow
* Handled seamlessly inside [`components/DhikrlyProModal.tsx`](file:///Users/nazrul/code/dhikrly/components/DhikrlyProModal.tsx).
* Directly redirects to official hosted Stripe Checkout without DOM script injection bloat.
* On return, verifies checkout session status and activates the Pro tier with a transparent breakdown of recurring autopay renewal dates and 1-click portal cancellation.

---

## 6. CI/CD Pipeline & Automated macOS Builds

* **Workflow File:** [`.github/workflows/release-desktop.yml`](file:///Users/nazrul/code/dhikrly/.github/workflows/release-desktop.yml)

### 6.1 Automated Trigger Conditions
The macOS build and release pipeline triggers automatically on:
1. **Pull Request Merges into `main`:** Any PR merged into the `main` branch.
2. **Git Tag Pushes:** Any tag matching `v*` (e.g. `v2.4.3`) or semantic version format (`2.4.3`).
3. **Manual Dispatch:** One-click trigger from the GitHub Actions dashboard.

### 6.2 Pipeline Execution Flow
```mermaid
flowchart LR
    A[PR Merged to main] --> B[GitHub Actions Runner macos-14]
    B --> C[Extract Version from package.json]
    C --> D[Install Dependencies npm ci]
    D --> E[Next.js Standalone Build]
    E --> F[Electron Builder arm64 DMG]
    F --> G[Upload to GitHub Releases as Latest]
```

1. **Environment:** Executes on GitHub's native Apple Silicon `macos-14` runner.
2. **Version Resolution:** Extracts `version` from `package.json` (e.g. `2.4.3` $\rightarrow$ tag `v2.4.3`).
3. **Packaging:** Runs `scripts/build-desktop.sh` to compile Next.js standalone and package with Electron Builder.
4. **Publishing:** Automatically uploads `Dhikrly-macOS.dmg`, `Dhikrly-2.4.3-arm64.dmg`, and `latest-mac.yml` to GitHub Releases, tagging the release and setting `make_latest: true`.
5. **Distribution:** The website endpoint `/downloads/Dhikrly-macOS.dmg` immediately redirects to this newest release.

---

## 7. Go-To-Market (GTM) & Launch Strategy

### 7.1 Phase 1: Closed Beta & Community Seeding (Completed)
* Fix storage key mismatches (`QADA_STORAGE_KEY` and Khatm logs).
* Add guided first-run onboarding (`components/OnboardingModal.tsx`).
* Connect live prayer times to home page Jumu'ah banner.
* Implement GDPR account deletion (`/api/auth/delete-account`).
* Launch Next.js error boundaries, dynamic sitemap, and robots.txt.

### 7.2 Phase 2: The "Friday Spike" Viral Launch
* **Hook:** Position Dhikrly as the premier Friday companion:
  * One-tap Surah Al-Kahf launcher.
  * $100\times$ Salawat interactive counter.
  * Dynamic *Sa'at al-Istijābah* calculation for your exact city.
* **Distribution Channels:**
  * **Hacker News (Show HN):** Showcase the local-first architecture, zero-telemetry privacy, and in-process Next.js Electron runtime.
  * **Product Hunt:** Launch Dhikrly with rich preview cards and native macOS DMG support.
  * **Reddit Communities:** r/islam, r/muslimtechnet, r/izlam.
  * **University MSAs & ISOCs:** Outreach to Muslim Student Associations across the US, UK, and Canada.

---

## 8. Future Roadmap & Long-Term Vision

```
┌────────────────────────────────────────────────────────────────────────┐
│                        Dhikrly Product Roadmap                         │
└────────────────────────────────────────────────────────────────────────┘

Q4 2026: Community & Launch Polish
├── Dynamic OpenGraph image generator for custom Khatm milestone sharing
├── Local masjid crowdsourcing portal (verified community iqamah times)
└── Integrated feedback and typo reporting drawer

Q1 2027: Shariah Wealth & Family Circles
├── AAOIFI Equity & Crypto Zakāt screener for stock portfolios
├── Family Khatm circles (shared Ramadan Quran completion tracker)
└── Offline Surah pre-caching manager via CacheStorage / IndexedDB

Q2 2027: AI Hifdh & Mobile Native Releases
├── AI Recitation Coach: On-device WebAssembly voice listening for memorization
├── Official App Store release for Apple iOS (TestFlight beta)
└── Official Google Play release for Android
```

---

*Authored with care for the global Muslim Ummah. May Allah accept this work as a perpetual charity (Ṣadaqah Jāriyah).*
