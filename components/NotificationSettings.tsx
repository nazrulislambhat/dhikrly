'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  BellRing,
  Check,
  Copy,
  Moon,
  Zap,
  Sun,
  X,
  AlertCircle,
} from 'lucide-react';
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
          icon: '/app-icons/pwa/icon-192.png',
          badge: '/app-icons/pwa/icon-192.png',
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
  label,
}: {
  enabled: boolean;
  onToggle: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      aria-label={label}
      onClick={onToggle}
      className="z-tog"
    />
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
  dark: _dark,
  userId,
  onClose,
}: NotificationSettingsProps) {
  const [settings, setSettings] = useState<NotifSettings>(
    () => load<NotifSettings>(NOTIFICATION_KEY, DEFAULT_SETTINGS),
  );
  const [permission, setPermission] = useState<NotificationPermission>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'default',
  );
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [showSqlHelp, setShowSqlHelp] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);
  const [testSent, setTestSent] = useState(false);
  const { isSubscribed, isLoading, subscribe, unsubscribe } = usePushSubscription();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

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
      icon: '/app-icons/pwa/icon-192.png',
      badge: '/app-icons/pwa/icon-192.png',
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

  const overlay = 'bg-[var(--cobalt-deep)]/45';
  const panel = 'bg-tile border-hairline text-ink shadow-dialog';
  const input =
    'bg-page border-hairline text-ink focus:border-cobalt';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Notification Reminders"
      className={`fixed inset-0 z-[100] flex items-center justify-center p-4 ${overlay}`}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className={`max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-[22px] border p-6 ${panel}`}
      >
        {/* Header */}
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-[12px] bg-cobalt text-white">
              <BellRing className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-ink">
                Notification Reminders
              </h2>
              <p className="text-[11px] text-ink-2">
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
            className="grid h-8 w-8 place-items-center rounded-full bg-page text-ink-2 hover:text-ink cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Browser Permission banner */}
        <div
          className={`mb-4 rounded-[14px] border px-4 py-3 text-xs ${
            permission === 'granted'
              ? 'border-mint/40 bg-mint-soft text-ink'
              : permission === 'denied'
                ? 'border-garnet/40 bg-garnet-soft text-garnet'
                : 'border-saffron/45 bg-saffron-soft text-ink'
          }`}
        >
          {permission === 'granted' && (
            <span className="inline-flex items-center gap-2 font-medium">
              <Check className="h-4 w-4 text-mint" aria-hidden="true" /> Browser notification permission granted
            </span>
          )}
          {permission === 'denied' && (
            <span className="inline-flex items-center gap-2 font-medium">
              <X className="h-4 w-4" aria-hidden="true" /> Notifications blocked — enable in browser/OS settings
            </span>
          )}
          {permission === 'default' && (
            <div className="flex items-center justify-between gap-3">
              <span>Allow notifications to receive daily reminders</span>
              <button
                type="button"
                onClick={requestPermission}
                className="rounded-full bg-cobalt px-3.5 py-1.5 text-xs font-bold text-white hover:bg-cobalt-deep cursor-pointer"
              >
                Allow
              </button>
            </div>
          )}
        </div>

        {/* Morning */}
        <div className="mb-3 rounded-[16px] border border-hairline bg-page p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="grid h-8 w-8 place-items-center rounded-[10px] bg-saffron-soft text-on-saffron">
                <Sun className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-bold text-ink">Morning Reminder</p>
                <p className="text-[11px] text-ink-2">
                  Morning Adhkār &amp; Du‘ā’ at dawn
                </p>
              </div>
            </div>
            <Toggle
              enabled={settings.morningEnabled}
              label="Toggle morning reminder"
              onToggle={() =>
                setSettings((s) => ({ ...s, morningEnabled: !s.morningEnabled }))
              }
            />
          </div>
          {settings.morningEnabled && (
            <div className="mt-3 pt-3 border-t border-hairline">
              <label className="text-[10px] font-bold uppercase tracking-wider text-ink-2 block mb-1">
                Scheduled Time
              </label>
              <input
                type="time"
                value={settings.morningTime}
                onChange={(e) => setSettings((s) => ({ ...s, morningTime: e.target.value }))}
                className={`w-full rounded-[12px] border px-3 py-2 text-xs font-semibold outline-none ${input}`}
              />
            </div>
          )}
        </div>

        {/* Evening */}
        <div className="mb-5 rounded-[16px] border border-hairline bg-page p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="grid h-8 w-8 place-items-center rounded-[10px] bg-cobalt-soft text-cobalt">
                <Moon className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-bold text-ink">Evening Reminder</p>
                <p className="text-[11px] text-ink-2">
                  Evening Adhkār &amp; gratitude before night
                </p>
              </div>
            </div>
            <Toggle
              enabled={settings.eveningEnabled}
              label="Toggle evening reminder"
              onToggle={() =>
                setSettings((s) => ({ ...s, eveningEnabled: !s.eveningEnabled }))
              }
            />
          </div>
          {settings.eveningEnabled && (
            <div className="mt-3 pt-3 border-t border-hairline">
              <label className="text-[10px] font-bold uppercase tracking-wider text-ink-2 block mb-1">
                Scheduled Time
              </label>
              <input
                type="time"
                value={settings.eveningTime}
                onChange={(e) => setSettings((s) => ({ ...s, eveningTime: e.target.value }))}
                className={`w-full rounded-[12px] border px-3 py-2 text-xs font-semibold outline-none ${input}`}
              />
            </div>
          )}
        </div>

        {/* Notice/Warning/Error */}
        {errorMsg && (
          <div
            className={`mb-4 rounded-[14px] border px-3.5 py-3 text-xs leading-relaxed ${
              status === 'error'
                ? 'border-garnet/40 bg-garnet-soft text-garnet'
                : 'border-saffron/45 bg-saffron-soft text-ink'
            }`}
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-cobalt" />
              <span>{errorMsg}</span>
            </div>
          </div>
        )}

        {/* Supabase SQL Migration Helper Box */}
        {showSqlHelp && (
          <div className="mb-5 rounded-[16px] border border-cobalt/30 bg-cobalt-soft p-4 text-xs">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-cobalt" />
                <strong className="text-ink">How to enable Background Push:</strong>
              </div>
              <button
                type="button"
                onClick={copySqlToClipboard}
                className="inline-flex items-center gap-1 rounded-full bg-cobalt px-3 py-1 text-[11px] font-bold text-white hover:bg-cobalt-deep cursor-pointer"
              >
                {copiedSql ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                <span>{copiedSql ? 'Copied SQL!' : 'Copy SQL'}</span>
              </button>
            </div>

            <ol className="list-decimal list-inside space-y-1 text-[11px] text-ink-2">
              <li>Open your Supabase Project Dashboard</li>
              <li>Click <strong>SQL Editor</strong> in the left sidebar</li>
              <li>Paste the SQL (or copy from button above) and click <strong>Run</strong></li>
              <li>Come back here and click <strong>Save &amp; Schedule</strong></li>
            </ol>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={handleTestNotification}
            disabled={status === 'saving'}
            className={`flex-1 rounded-full py-2.5 text-xs font-bold border transition-colors cursor-pointer ${
              testSent
                ? 'border-mint/50 bg-mint-soft text-ink'
                : 'border-hairline bg-page text-ink hover:bg-cobalt-soft'
            }`}
          >
            {testSent ? 'Sent Test!' : 'Send Test'}
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={permission === 'denied' || status === 'saving' || isLoading}
            className={`flex-[2] rounded-full py-2.5 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              status === 'saved'
                ? 'bg-cobalt-soft text-cobalt border border-cobalt/35'
                : 'bg-cobalt text-white hover:bg-cobalt-deep'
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
