---
name: local-first-data-sync
description: >-
  Explains Dhikrly's local-first offline architecture, Supabase PostgreSQL synchronization, and conflict resolution.
  Use when touching data persistence, sync hooks, user authentication, or database schemas.
---

# Local-First Architecture & Supabase Synchronization

Dhikrly is built on a **local-first** foundation. Local storage is the immediate source of truth, enabling instantaneous 0ms UI updates and complete offline functionality.

## Core Rules

1. **Local Writes First**: Always update `localStorage` or `IndexedDB` immediately upon user interaction.
2. **Optimistic UI**: Never wait for a network response to reflect prayer completions, tasbīḥ counts, or bookmark updates.
3. **Background Sync**: Dispatch background sync requests with exponential backoff and jitter when online.
4. **Graceful Offline Degradation**: When offline, buffer outgoing mutations. Display subtle status indicators (e.g. "Saved locally") without alarming the user.

## Synchronization Pipeline

- **Sync Hook**: [`hooks/useSync.ts`](file:///Users/nazrul/code/dhikrly/hooks/useSync.ts) orchestrates bi-directional sync between local state and Supabase.
- **Checked State**: [`hooks/useChecked.ts`](file:///Users/nazrul/code/dhikrly/hooks/useChecked.ts) tracks daily du'ā checks with monotonic `localRevision` to resolve concurrent cross-device updates.
- **Supabase Client**: [`lib/supabase.ts`](file:///Users/nazrul/code/dhikrly/lib/supabase.ts) initializes the anonymous Supabase client using `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- **Security**: Never expose `SUPABASE_SERVICE_ROLE_KEY` to client bundles. Enforce Row Level Security (RLS) on all user tables with `auth.uid() = user_id`.

## Schema & Migrations

- SQL migrations reside in `supabase-migrations/`.
- Schema definitions must include RLS policies for `SELECT`, `INSERT`, `UPDATE`, and `DELETE` scoped strictly to `authenticated` users.
