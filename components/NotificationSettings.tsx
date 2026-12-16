'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  CloseOutlineIcon,
  CheckOutlineIcon,
} from '@/components/parchinkari/Icons';
import { InlayFlower } from '@/components/parchinkari/Ornaments';
import { load, save, NOTIFICATION_KEY } from '@/lib/storage';
import { usePushSubscription } from '@/hooks/usePushSubscription';
import type { NotifSettings } from '@/types';

const DEFAULT_SETTINGS: NotifSettings = {
  morningEnabled: false,
  morningTime: '06:00',
  eveningEnabled: false,
  eveningTime: '18:00',
};

const PUSH_MIGRATION_SQL = `-- ── Dhikrly Push Subscriptions Migration ──
create extension if not exists "uuid-ossp";

create table if not exists public.push_subscriptions (
  id                uuid primary key default uuid_generate_v4(),
  user_id           uuid references auth.users(id) on delete cascade,
  device_id         text,
  subscription      jsonb not null,
  morning_enabled   boolean not null default false,
  morning_time      text not null default '06:00',
  evening_enabled   boolean not null default false,
  evening_time      text not null default '18:00',
  timezone          text not null default 'UTC',
  last_sent_morning date,
  last_sent_evening date,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index if not exists push_subs_user_id_idx   on public.push_subscriptions(user_id);
create index if not exists push_subs_device_id_idx on public.push_subscriptions(device_id);
create index if not exists push_subs_morning_idx   on public.push_subscriptions(morning_enabled, morning_time);
create index if not exists push_subs_evening_idx   on public.push_subscriptions(evening_enabled, evening_time);

alter table public.push_subscriptions enable row level security;

drop policy if exists "Service role manages push subs" on public.push_subscriptions;
create policy "Service role manages push subs"
  on public.push_subscriptions for all
  using (true)
  with check (true);
`;

/* ─────────────────────────────────────────────────────────────────────
   In-app fallback scheduler (fires when app is open)
   Used as a backup alongside server push.
───────────────────────────────────────────────────────────────────── */
let notifInterval: ReturnType<typeof setInterval> | null = null;

type ExtendedNotificationOptions = NotificationOptions & {
  vibrate?: number[];
};

export async function fireNotification(title: string, options: ExtendedNotificationOptions) {
  if (typeof window === 'undefined') return false;

  if (!('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  // 1. Try Service Worker showNotification (standard for Chrome, Android, PWAs, macOS)
  if ('serviceWorker' in navigator) {
    try {
      const reg = await navigator.serviceWorker.ready;
      if (reg && 'showNotification' in reg) {
        await reg.showNotification(title, options);
        return true;
      }
    } catch (e) {
      console.warn('[Notifications] Service worker showNotification failed:', e);
    }
  }

  // 2. Fallback to standard Notification constructor
  try {
    new Notification(title, options);
    return true;
  } catch (e) {
    console.warn('[Notifications] Notification constructor fallback failed:', e);
    return false;
  }
}

export async function checkAndFireInApp(settings: NotifSettings) {
  if (typeof window === 'undefined') return;
  if (!('Notification' in window) || Notification.permission !== 'granted') return;

  const now = new Date();
  const todayKey = now.toISOString().slice(0, 10);
  const firedKey = `dhikrly_notif_fired_${todayKey}`;
  const fired = load<Record<string, boolean>>(firedKey, {});
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const check = async (label: string, timeStr: string, enabled: boolean, prop: string) => {
    if (!enabled || fired[prop]) return;
    const [h, m] = timeStr.split(':').map(Number);
    const diff = nowMinutes - (h * 60 + m);
    // Fire if within 15 minutes of scheduled time
    if (diff >= 0 && diff < 15) {
      const shown = await fireNotification(
        label === 'Morning' ? 'Morning Adhkār & Du’ā 🌅' : 'Evening Adhkār & Du’ā 🌙',
        {
          body:
            label === 'Morning'
              ? 'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ · Time for your morning adhkār & duʿā'
              : 'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ · Time for your evening adhkār & duʿā',
          icon: '/assets/app-icons/pwa/icon-192.png',
          badge: '/assets/app-icons/pwa/icon-192.png',
          tag: `dhikrly-${prop}`,
          data: { url: label === 'Morning' ? '/?session=morning' : '/?session=evening' },
          vibrate: [120, 80, 120, 80, 240],
        },
      );
      if (shown) {
        fired[prop] = true;
        save(firedKey, fired);
      }
    }
  };

  await check('Morning', settings.morningTime, settings.morningEnabled, 'morning');
  await check('Evening', settings.eveningTime, settings.eveningEnabled, 'evening');
}

export function scheduleNotifications(settings?: NotifSettings): void {
  if (typeof window === 'undefined') return;
  const current = settings ?? load<NotifSettings>(NOTIFICATION_KEY, DEFAULT_SETTINGS);
  if (notifInterval) {
    clearInterval(notifInterval);
    notifInterval = null;
  }
  if (!current.morningEnabled && !current.eveningEnabled) return;
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  void checkAndFireInApp(current);
  notifInterval = setInterval(() => void checkAndFireInApp(current), 30_000);
}

/* ── Toggle switch sub-component ── */
function Toggle({
  enabled,
  onToggle,
}: {
  enabled: boolean;
  onToggle: () => void;
  color?: 'amber' | 'violet';
  dark: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      onClick={onToggle}
      className={`relative h-7 w-12 shrink-0 border transition-colors ${
        enabled
          ? 'border-lapis bg-lapis'
          : 'border-line-strong bg-bg-sunken'
      }`}
    >
      <span
        className={`absolute top-1 h-4.5 w-4.5 transition-all ${
          enabled ? 'right-1 bg-on-accent' : 'left-1 bg-ink-3'
        }`}
      />
    </button>
  );
}

/* ─────────────────────────────────────────────────────────────────────
   NotificationSettings component
───────────────────────────────────────────────────────────────────── */
interface NotificationSettingsProps {
  dark: boolean;
  userId: string | null;
  onClose: () => void;
}

export default function NotificationSettings({
  dark,
  userId,
  onClose,
}: NotificationSettingsProps) {
  const [settings, setSettings] = useState<NotifSettings>(
    () => load<NotifSettings>(NOTIFICATION_KEY, DEFAULT_SETTINGS),
  );
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [showSqlHelp, setShowSqlHelp] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);
  const [testSent, setTestSent] = useState(false);
  const { isSubscribed, isLoading, subscribe, unsubscribe } = usePushSubscription();

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      queueMicrotask(() => setPermission(Notification.permission));
    }
  }, []);

  const requestPermission = async () => {
    if (!('Notification' in window)) return;
    const result = await Notification.requestPermission();
    setPermission(result);
  };

  const handleTestNotification = async () => {
    if (permission !== 'granted') {
      await requestPermission();
    }
    const sent = await fireNotification('Dhikrly — Daily Remembrance 🌙', {
      body: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ · Bismillah! Your Dhikrly notifications are active, branded, and working smoothly.',
      icon: '/assets/app-icons/pwa/icon-192.png',
      badge: '/assets/app-icons/pwa/icon-192.png',
      tag: 'dhikrly-test',
      data: { url: '/' },
      vibrate: [120, 80, 120, 80, 240],
    });
    if (sent) {
      setTestSent(true);
      setTimeout(() => setTestSent(false), 3000);
    } else {
      setErrorMsg('Could not display test notification. Please check system permissions.');
    }
  };

  const copySqlToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(PUSH_MIGRATION_SQL);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 2500);
    } catch (e) {
      console.warn('Clipboard write failed:', e);
    }
  };

  const handleSave = useCallback(async () => {
    setStatus('saving');
    setErrorMsg('');
    setShowSqlHelp(false);

    // Always save locally and schedule in-browser / desktop
    save(NOTIFICATION_KEY, settings);
    scheduleNotifications(settings);

    const anyEnabled = settings.morningEnabled || settings.eveningEnabled;

    if (!anyEnabled) {
      // Disabling notifications
      try {
        await unsubscribe();
      } catch (err) {
        console.warn('Unsubscribe warning:', err);
      }
      setStatus('saved');
      setTimeout(() => setStatus('idle'), 2500);
      return;
    }

    if (permission !== 'granted') {
      setStatus('saved');
      setTimeout(() => setStatus('idle'), 2500);
      return;
    }

    try {
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const result = await subscribe(settings, userId, timezone);
      if (!result.ok) {
        setStatus('saved');
        if (result.error?.includes('push_subscriptions')) {
          setShowSqlHelp(true);
          setErrorMsg(
            'In-app reminders saved & active! For background push when the app is closed, run the SQL migration below in Supabase.',
          );
        } else {
          setErrorMsg(result.error ?? 'In-app reminders active. Cloud push had an issue.');
        }
        return;
      }
    } catch (error) {
      console.warn('Push registration warning:', error);
      setStatus('saved');
      setErrorMsg('In-app reminders active. Cloud push had an issue.');
      return;
    }

    setStatus('saved');
    setTimeout(() => setStatus('idle'), 2500);
  }, [settings, permission, userId, subscribe, unsubscribe]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="notif-settings-title"
        className="pk-frame pk-frame--raised max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto bg-bg-raised p-6 text-ink shadow-overlay"
      >
        {/* Header */}
        <div className="mb-5 flex items-start justify-between gap-4 border-b border-line pb-4">
          <div className="flex items-center gap-3">
            <InlayFlower size={26} stroke="var(--lapis)" center="var(--jasper)" />
            <div>
              <h2
                id="notif-settings-title"
                className="font-display text-lg font-medium text-ink"
              >
                Notification Reminders
              </h2>
              <p className="mt-0.5 text-[12px] text-ink-3">
                {isSubscribed
                  ? 'Background Web Push active — works when closed'
                  : 'Receive reminders even when Dhikrly is closed'}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close notification settings"
            onClick={onClose}
            className="grid h-11 w-11 shrink-0 place-items-center border border-line text-ink-3 transition-colors hover:border-line-strong hover:text-ink"
          >
            <CloseOutlineIcon className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Browser Permission banner */}
        <div
          className={`mb-5 border px-4 py-3 text-xs ${
            permission === 'granted'
              ? 'border-malachite/40 bg-malachite-wash text-ink'
              : permission === 'denied'
                ? 'border-carnelian/50 bg-bg-sunken text-carnelian'
                : 'border-line-strong bg-bg-sunken text-ink-2'
          }`}
        >
          {permission === 'granted' && (
            <span className="inline-flex items-center gap-2 font-medium">
              <CheckOutlineIcon className="h-4 w-4 text-malachite" aria-hidden="true" />
              Browser notification permission granted
            </span>
          )}
          {permission === 'denied' && (
            <span className="inline-flex items-center gap-2 font-medium">
              <CloseOutlineIcon className="h-4 w-4 text-carnelian" aria-hidden="true" />
              Notifications blocked — enable in browser or OS settings
            </span>
          )}
          {permission === 'default' && (
            <div className="flex items-center justify-between gap-3">
              <span>Allow notifications to receive daily reminders</span>
              <button
                type="button"
                onClick={requestPermission}
                className="pk-btn pk-btn--primary min-h-[44px] px-3.5 text-xs"
              >
                Allow
              </button>
            </div>
          )}
        </div>

        {/* Morning */}
        <div className="mb-4 border border-line bg-bg p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-ink">Morning Reminder</p>
              <p className="mt-0.5 text-[11px] text-ink-3">
                Morning Adhkār & Du’ā at dawn
              </p>
            </div>
            <Toggle
              enabled={settings.morningEnabled}
              onToggle={() =>
                setSettings((s) => ({ ...s, morningEnabled: !s.morningEnabled }))
              }
              color="amber"
              dark={dark}
            />
          </div>
          {settings.morningEnabled && (
            <div className="mt-3 border-t border-line pt-3">
              <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
                Scheduled Time
              </label>
              <input
                type="time"
                value={settings.morningTime}
                onChange={(e) => setSettings((s) => ({ ...s, morningTime: e.target.value }))}
                className="pk-field__input w-full text-sm font-medium"
              />
            </div>
          )}
        </div>

        {/* Evening */}
        <div className="mb-5 border border-line bg-bg p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-ink">Evening Reminder</p>
              <p className="mt-0.5 text-[11px] text-ink-3">
                Evening Adhkār & gratitude before night
              </p>
            </div>
            <Toggle
              enabled={settings.eveningEnabled}
              onToggle={() =>
                setSettings((s) => ({ ...s, eveningEnabled: !s.eveningEnabled }))
              }
              color="violet"
              dark={dark}
            />
          </div>
          {settings.eveningEnabled && (
            <div className="mt-3 border-t border-line pt-3">
              <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
                Scheduled Time
              </label>
              <input
                type="time"
                value={settings.eveningTime}
                onChange={(e) => setSettings((s) => ({ ...s, eveningTime: e.target.value }))}
                className="pk-field__input w-full text-sm font-medium"
              />
            </div>
          )}
        </div>

        {/* Notice/Warning/Error */}
        {errorMsg && (
          <div
            className={`mb-4 border px-3.5 py-3 text-xs leading-relaxed ${
              status === 'error'
                ? 'border-carnelian/50 bg-bg-sunken text-carnelian'
                : 'border-line-strong bg-bg-sunken text-ink-2'
            }`}
          >
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Supabase SQL Migration Helper Box */}
        {showSqlHelp && (
          <div className="mb-5 border border-line-strong bg-bg p-4 text-xs">
            <div className="mb-2 flex items-center justify-between gap-2">
              <strong className="text-ink">How to enable Background Push:</strong>
              <button
                type="button"
                onClick={copySqlToClipboard}
                className="pk-btn pk-btn--primary min-h-[36px] px-3 text-[11px]"
              >
                {copiedSql ? 'Copied SQL' : 'Copy SQL'}
              </button>
            </div>

            <ol className="list-inside list-decimal space-y-1 text-[11px] text-ink-3">
              <li>Open your Supabase Project Dashboard</li>
              <li>Click <strong>SQL Editor</strong> in the left sidebar</li>
              <li>Paste the SQL (or copy from button above) and click <strong>Run</strong></li>
              <li>Come back here and click <strong>Save & Schedule</strong></li>
            </ol>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={handleTestNotification}
            disabled={status === 'saving'}
            className={`pk-btn flex-1 min-h-[44px] ${
              testSent ? 'border-malachite text-malachite bg-malachite-wash' : ''
            }`}
          >
            {testSent ? 'Sent Test' : 'Send Test'}
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={permission === 'denied' || status === 'saving' || isLoading}
            className={`pk-btn flex-[2] min-h-[44px] disabled:cursor-not-allowed disabled:opacity-50 ${
              status === 'saved'
                ? 'border-malachite bg-malachite-wash text-ink'
                : 'pk-btn--primary'
            }`}
          >
            {status === 'saving' || isLoading
              ? 'Saving…'
              : status === 'saved'
                ? 'Saved & Scheduled'
                : 'Save & Schedule'}
          </button>
        </div>
      </div>
    </div>
  );
}
