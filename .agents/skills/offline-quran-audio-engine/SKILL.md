---
name: offline-quran-audio-engine
description: >-
  Guides development, debugging, and maintenance of Dhikrly's offline Qur'an audio and text engine.
  Use when modifying offline downloads, CacheStorage, IndexedDB storage management, or the Storage Inspector.
---

# Offline Qur'an Audio & Text Storage Engine

Dhikrly provides a completely self-contained offline Qur'an reading and recitation experience.

## Storage Architecture

Component | Storage Mechanism | Identifier / Key | Purpose
:--- | :--- | :--- | :---
**Surah Text & Metadata** | IndexedDB via `idb-keyval` | `dhikrly_text_v2_surah_<num>` | Full ayah text, translations, word-by-word data
**Audio Files** | CacheStorage API | `dhikrly-quran-audio-v2` | MP3 ayah audio blobs per reciter
**Audio Manifests** | IndexedDB via `idb-keyval` | `dhikrly_audio_v2_<surah>_<reciter>` | Ayah mapping, completion state, byte sizes
**Job Queue & State** | IndexedDB via `idb-keyval` | `dhikrly_offline_jobs_v2` | Resumable download queue state

## Key Source Files

- [`lib/offline/types.ts`](file:///Users/nazrul/code/dhikrly/lib/offline/types.ts): All data models, manifest interfaces, and queue types.
- [`lib/offline/storage.ts`](file:///Users/nazrul/code/dhikrly/lib/offline/storage.ts): IndexedDB & CacheStorage accessors, schema migrations (`migrateOfflineSchema`), and Storage Inspector calculator.
- [`lib/offline/downloadManager.ts`](file:///Users/nazrul/code/dhikrly/lib/offline/downloadManager.ts): Concurrency-limited download queue (`concurrency: 3`), pause/resume/cancel, and retry logic.
- [`public/sw.js`](file:///Users/nazrul/code/dhikrly/public/sw.js): Service worker intercepting Qur'an audio requests with cache-first routing.
- [`components/offline/OfflineQuranManager.tsx`](file:///Users/nazrul/code/dhikrly/components/offline/OfflineQuranManager.tsx): UI for downloading Surahs/Juz, reciter selection, and storage breakdown.

## Resumable Downloads & Network Guardrails

1. **Range Requests**: In browsers without Background Fetch (Safari, Firefox, Electron), downloads use chunked HTTP `Range` requests with `If-Range` headers.
2. **Cellular Warnings**: Check `navigator.connection` for `saveData` or slow connections (`2g`, `3g`, `cellular`) and warn the user before large downloads.
3. **Storage Quota**: Compare estimated download size against `navigator.storage.estimate()`. Always request `navigator.storage.persist()` to prevent browser eviction.
4. **Eviction Detection**: Call `verifyOfflineIntegrity()` to check that CacheStorage entries match IndexedDB manifests. If Safari evicted blobs, re-mark the pack as incomplete cleanly.

## Testing & Verification

- Unit tests: `npm test lib/offline/offline.test.ts`
- E2E tests: `CI=1 npx playwright test e2e/offline-quran.spec.ts`
