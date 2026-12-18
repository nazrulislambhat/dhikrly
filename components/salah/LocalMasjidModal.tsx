'use client';

import { useState, useEffect } from 'react';
import {
  Bell,
  BellRing,
  Check,
  Clock3,
  Cloud,
  Crown,
  HelpCircle,
  Info,
  Landmark,
  Plus,
  RotateCcw,
  Zap,
  Star,
  Trash2,
  Volume2,
  X,
} from '@/components/icons/glyphs';
import type {
  PrayerName,
  LocalPrayerTiming,
  LocalMasjidSettings,
  LocalMasjidItem,
  PrayerTimesResult,
} from '@/types/salah';
import { PRAYERS, PRAYER_LABELS, MAX_LOCAL_MASJIDS } from '@/types/salah';
import { formatTime, formatTimeString } from '@/lib/prayerTimes';
import {
  getNotificationPermission,
  requestNotificationPermission,
  testAzanNotification,
} from '@/lib/azanNotificationService';

interface LocalMasjidModalProps {
  isOpen: boolean;
  onClose: () => void;
  dark: boolean;
  currentSettings?: LocalMasjidSettings | null;
  allMasjids?: LocalMasjidItem[];
  initialActiveId?: string | null;
  initialEditingId?: string | null;
  calculatedTimes?: PrayerTimesResult | null;
  timezone?: string;
  initialPrayerFocus?: PrayerName;
  onSave: (settings: LocalMasjidSettings | null) => void;
}

const PRESET_LABELS = ['Home', 'Work', 'Jumu‘ah', 'Campus', 'Travel', 'Local'];

export default function LocalMasjidModal({
  isOpen,
  onClose,
  dark,
  currentSettings,
  allMasjids,
  initialActiveId,
  initialEditingId,
  calculatedTimes,
  timezone,
  initialPrayerFocus,
  onSave,
}: LocalMasjidModalProps) {
  const [masjids, setMasjids] = useState<LocalMasjidItem[]>([]);
  const [activeId, setActiveId] = useState<string>('');
  const [editingId, setEditingId] = useState<string>('');
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>('default');
  const [testStatus, setTestStatus] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);

  // Initialize form state when modal opens
  useEffect(() => {
    if (!isOpen) return;

    setPermission(getNotificationPermission());
    setTestStatus(null);

    // Prefer explicit allMasjids list
    const candidateList: LocalMasjidItem[] =
      allMasjids && allMasjids.length > 0
        ? [...allMasjids]
        : currentSettings?.masjids && currentSettings.masjids.length > 0
          ? [...currentSettings.masjids]
          : currentSettings?.masjidName
            ? [
                {
                  id: currentSettings.selectedId || `masjid_${Date.now()}`,
                  name: currentSettings.masjidName,
                  label: 'Home',
                  notes: currentSettings.notes,
                  timings: currentSettings.timings ? { ...currentSettings.timings } : {},
                  updatedAt: currentSettings.updatedAt || new Date().toISOString(),
                },
              ]
            : [];

    if (candidateList.length > 0) {
      // Ensure unique IDs across all loaded masjids so they don't collide
      const sanitized = candidateList.map((m, idx) => ({
        ...m,
        id: m.id && m.id !== 'masjid_default' ? m.id : `masjid_${Date.now()}_${idx}`,
      }));
      setMasjids(sanitized);

      const targetActive =
        initialActiveId || currentSettings?.selectedId || sanitized[0].id;
      const validActive = sanitized.some((m) => m.id === targetActive)
        ? targetActive
        : sanitized[0].id;
      setActiveId(validActive);

      const targetEditing = initialEditingId || validActive;
      const validEditing = sanitized.some((m) => m.id === targetEditing)
        ? targetEditing
        : sanitized[0].id;
      setEditingId(validEditing);
    } else {
      // Empty new draft
      const newId = `masjid_${Date.now()}`;
      const draft: LocalMasjidItem = {
        id: newId,
        name: '',
        label: 'Home',
        notes: '',
        timings: {},
        updatedAt: new Date().toISOString(),
      };
      setMasjids([draft]);
      setActiveId(newId);
      setEditingId(newId);
    }
  }, [isOpen, currentSettings, allMasjids, initialActiveId, initialEditingId]);

  if (!isOpen) return null;

  const currentEditingMasjid =
    masjids.find((m) => m.id === editingId) ?? masjids[0] ?? null;

  const bgModal = 'bg-alt text-ink border-line';
  const cardRow = 'bg-fill border-line';
  const inputBg =
    'bg-fill border-line text-ink focus:border-tint focus:ring-tint/20';

  const updateCurrentMasjid = (updates: Partial<LocalMasjidItem>) => {
    if (!currentEditingMasjid) return;
    setMasjids((prev) =>
      prev.map((m) =>
        m.id === currentEditingMasjid.id
          ? { ...m, ...updates, updatedAt: new Date().toISOString() }
          : m,
      ),
    );
  };

  const updatePrayerTiming = (prayer: PrayerName, updates: Partial<LocalPrayerTiming>) => {
    if (!currentEditingMasjid) return;
    const currentTimings = currentEditingMasjid.timings || {};
    const updatedPrayerTiming: LocalPrayerTiming = {
      ...(currentTimings[prayer] ?? {
        azanTime: '',
        iqamahTime: '',
        notifyAzan: false,
        notifyOffsetMinutes: 0,
      }),
      ...updates,
    };

    updateCurrentMasjid({
      timings: {
        ...currentTimings,
        [prayer]: updatedPrayerTiming,
      },
    });
  };

  /** Pre-fill Azan times from today's calculated times for current mosque */
  const handlePrefillCalculated = () => {
    if (!calculatedTimes || !currentEditingMasjid) return;
    const updated = { ...(currentEditingMasjid.timings || {}) };

    const toHHMM = (d: Date): string => {
      const hh = d.getHours().toString().padStart(2, '0');
      const mm = d.getMinutes().toString().padStart(2, '0');
      return `${hh}:${mm}`;
    };

    for (const p of PRAYERS) {
      const calcDate = calculatedTimes[p];
      if (calcDate) {
        const hhmm = toHHMM(calcDate);
        updated[p] = {
          ...(updated[p] ?? { notifyAzan: false, notifyOffsetMinutes: 0 }),
          azanTime: hhmm,
          iqamahTime: updated[p]?.iqamahTime ?? '',
        };
      }
    }
    updateCurrentMasjid({ timings: updated });
  };

  /** Toggle Azan notification for all prayers of current mosque */
  const handleToggleAllNotifications = async (enable: boolean) => {
    if (enable && permission !== 'granted') {
      const res = await requestNotificationPermission();
      setPermission(res);
      if (res !== 'granted') return;
    }

    if (!currentEditingMasjid) return;
    const updated = { ...(currentEditingMasjid.timings || {}) };
    for (const p of PRAYERS) {
      updated[p] = {
        ...(updated[p] ?? { azanTime: '', iqamahTime: '', notifyOffsetMinutes: 0 }),
        notifyAzan: enable,
      };
    }
    updateCurrentMasjid({ timings: updated });
  };

  const handleRequestPermission = async () => {
    const res = await requestNotificationPermission();
    setPermission(res);
  };

  const handleTestNotification = async () => {
    setTesting(true);
    setTestStatus(null);
    try {
      const result = await testAzanNotification(
        'fajr',
        currentEditingMasjid?.name || 'Local Masjid',
      );
      setTestStatus(result.message);
      setPermission(getNotificationPermission());
    } finally {
      setTesting(false);
    }
  };

  const handleAddMasjid = () => {
    if (masjids.length >= MAX_LOCAL_MASJIDS) return;
    const nextLabel = PRESET_LABELS[masjids.length] || 'Local';
    const newId = `masjid_${Date.now()}`;
    const newMasjid: LocalMasjidItem = {
      id: newId,
      name: '',
      label: nextLabel,
      notes: '',
      timings: {},
      updatedAt: new Date().toISOString(),
    };
    setMasjids((prev) => [...prev, newMasjid]);
    setEditingId(newId);
  };

  const handleDeleteCurrentMasjid = () => {
    if (!currentEditingMasjid) return;
    const remaining = masjids.filter((m) => m.id !== currentEditingMasjid.id);
    if (remaining.length === 0) {
      onSave(null);
      onClose();
      return;
    }
    setMasjids(remaining);
    const nextActive = activeId === currentEditingMasjid.id ? remaining[0].id : activeId;
    setActiveId(nextActive);
    setEditingId(remaining[0].id);

    // Immediately persist deletion so modal close or page refresh doesn't resurrect the mosque
    const validRemaining = remaining
      .filter((m) => m.name.trim().length > 0)
      .map((m, idx) => ({
        ...m,
        name: m.name.trim() || `Mosque #${idx + 1}`,
        notes: m.notes?.trim() || undefined,
        label: m.label?.trim() || undefined,
        updatedAt: m.updatedAt || new Date().toISOString(),
      }))
      .slice(0, MAX_LOCAL_MASJIDS);

    if (validRemaining.length === 0) {
      onSave(null);
      return;
    }

    const currentActive =
      validRemaining.find((m) => m.id === nextActive) ?? validRemaining[0];

    const newSettings: LocalMasjidSettings = {
      enabled: true,
      masjidName: currentActive.name,
      notes: currentActive.notes,
      timings: currentActive.timings || {},
      updatedAt: new Date().toISOString(),
      masjids: validRemaining,
      selectedId: currentActive.id,
    };

    onSave(newSettings);
  };

  const handleSave = async () => {
    // Check if any notification is requested but permission not granted
    const hasAnyNotif = masjids.some((m) =>
      Object.values(m.timings || {}).some((t) => t?.notifyAzan),
    );
    if (hasAnyNotif && permission !== 'granted') {
      const perm = await requestNotificationPermission();
      setPermission(perm);
    }

    // Filter valid masjids
    const validMasjids = masjids
      .map((m, idx) => ({
        ...m,
        name: m.name.trim() || `Mosque #${idx + 1}`,
        notes: m.notes?.trim() || undefined,
        label: m.label?.trim() || undefined,
        updatedAt: m.updatedAt || new Date().toISOString(),
      }))
      .slice(0, MAX_LOCAL_MASJIDS);

    if (validMasjids.length === 0) {
      onSave(null);
      onClose();
      return;
    }

    const currentActive =
      validMasjids.find((m) => m.id === activeId) ?? validMasjids[0];

    const newSettings: LocalMasjidSettings = {
      enabled: true,
      masjidName: currentActive.name,
      notes: currentActive.notes,
      timings: currentActive.timings || {},
      updatedAt: new Date().toISOString(),
      masjids: validMasjids,
      selectedId: currentActive.id,
    };

    onSave(newSettings);
    onClose();
  };

  const allNotificationsEnabled = currentEditingMasjid
    ? PRAYERS.every((p) => currentEditingMasjid.timings?.[p]?.notifyAzan)
    : false;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="local-masjid-title"
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4 sheet-scrim bg-[var(--scrim)]"
    >
      <div
        className={`relative flex max-h-[92vh] w-full max-w-2xl flex-col sheet-panel rounded-t-[24px] sm:rounded-[var(--radius-card)] border-0 shadow-dialog overflow-hidden ${bgModal}`}
      >
        {/* ── Modal Header ── */}
        <div className="flex items-start justify-between border-b px-5 py-4 sm:px-6 sm:py-5 border-inherit">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-[14px] bg-tint-soft text-tint">
              <Landmark className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 id="local-masjid-title" className="font-sans text-lg font-bold sm:text-xl">
                  Local Masjid Timings &amp; Azaan Alerts
                </h2>
                <span className="rounded-full bg-tint-soft px-2.5 py-0.5 text-[10px] font-bold text-tint">
                  Up to 5 Mosques
                </span>
              </div>
              <p className={`text-xs ${dark ? 'text-ink-3' : 'text-ink-2'}`}>
                Add up to 5 local mosques with custom Azaan & Iqāmah timings. All data syncs to Supabase with zero data loss.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className={`rounded-full p-2 transition ${
              dark ? 'hover:bg-white/10 text-ink-3 hover:text-ink-3' : 'hover:bg-alt text-ink-2'
            }`}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* ── 5-Masjid Tab Strip ── */}
        <div className="flex items-center gap-2 overflow-x-auto border-b px-5 py-2.5 sm:px-6 border-inherit scrollbar-none">
          {masjids.map((m, idx) => {
            const isEditing = m.id === currentEditingMasjid?.id;
            const isActive = m.id === activeId;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setEditingId(m.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
                  isEditing
                    ? dark
                      ? 'bg-tint/20 text-tint border border-tint/30'
                      : 'bg-tint-soft text-ink border border-line shadow-sm'
                    : dark
                      ? 'bg-white/[0.04] text-ink-3 hover:text-ink-3'
                      : 'bg-alt text-ink-2 hover:text-ink'
                }`}
              >
                <Landmark className="h-3.5 w-3.5 shrink-0" />
                <span>{m.name.trim() || `Mosque #${idx + 1}`}</span>
                {m.label && (
                  <span className="rounded bg-black/10 dark:bg-white/10 px-1 py-0.2 text-[9px] font-medium">
                    {m.label}
                  </span>
                )}
                {isActive && (
                  <span className="inline-flex items-center text-tint" title="Active mosque for daily tracker">
                    <Star className="h-3 w-3 fill-tint" />
                  </span>
                )}
              </button>
            );
          })}

          {masjids.length < MAX_LOCAL_MASJIDS && (
            <button
              type="button"
              onClick={handleAddMasjid}
              className={`inline-flex shrink-0 items-center gap-1 rounded-xl border border-dashed px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
                dark
                  ? 'border-tint/30 text-tint hover:bg-tint/10'
                  : 'border-line text-ink hover:bg-tint-soft'
              }`}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Mosque ({masjids.length}/5)</span>
            </button>
          )}
        </div>

        {/* ── Scrollable Body for Currently Selected Mosque ── */}
        {currentEditingMasjid && (
          <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6 space-y-4">
            {/* Active Toggle & Label Chips */}
            <div
              className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3.5 ${
                currentEditingMasjid.id === activeId
                  ? dark
                    ? 'border-tint/30 bg-tint/10'
                    : 'border-line bg-tint-soft'
                  : dark
                    ? 'border-white/10 bg-white/[0.02]'
                    : 'border-line bg-white'
              }`}
            >
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveId(currentEditingMasjid.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1 text-xs font-semibold transition ${
                    currentEditingMasjid.id === activeId
                      ? 'bg-tint text-on-tint shadow-sm'
                      : dark
                        ? 'bg-white/10 text-ink-3 hover:bg-white/20'
                        : 'bg-alt text-ink hover:bg-fill'
                  }`}
                >
                  <Star
                    className={`h-3.5 w-3.5 ${currentEditingMasjid.id === activeId ? 'fill-white' : ''}`}
                  />
                  <span>
                    {currentEditingMasjid.id === activeId
                      ? 'Active Mosque (Currently displaying)'
                      : 'Set as Active Mosque'}
                  </span>
                </button>
              </div>

              {/* Quick Label Chips */}
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-[11px] opacity-70">Category:</span>
                {PRESET_LABELS.map((lbl) => (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => updateCurrentMasjid({ label: lbl })}
                    className={`rounded-lg px-2 py-0.5 text-[11px] font-medium transition ${
                      currentEditingMasjid.label === lbl
                        ? 'bg-tint-soft text-on-tint dark:bg-tint dark:text-ink'
                        : dark
                          ? 'bg-white/5 text-ink-3 hover:bg-white/10'
                          : 'bg-alt text-ink-2 hover:bg-fill'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            {/* Mosque Name & Notes */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Mosque / Masjid Name
                </label>
                <input
                  type="text"
                  value={currentEditingMasjid.name}
                  onChange={(e) => updateCurrentMasjid({ name: e.target.value })}
                  placeholder="e.g. Masjid Al-Noor / Central Mosque"
                  className={`w-full rounded-xl border px-3 py-2 text-xs outline-none transition ${inputBg}`}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Schedule Notes (Optional)
                </label>
                <input
                  type="text"
                  value={currentEditingMasjid.notes || ''}
                  onChange={(e) => updateCurrentMasjid({ notes: e.target.value })}
                  placeholder="e.g. Jumu‘ah Khutbah at 1:15 PM"
                  className={`w-full rounded-xl border px-3 py-2 text-xs outline-none transition ${inputBg}`}
                />
              </div>
            </div>

            {/* Smart Quick Actions Bar */}
            <div
              className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border p-3 ${
                dark ? 'bg-white/[0.02] border-white/[0.06]' : 'bg-tint-soft/50 border-line'
              }`}
            >
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-tint dark:text-tint" />
                <span className="text-xs font-semibold">Quick setup:</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {calculatedTimes && (
                  <button
                    type="button"
                    onClick={handlePrefillCalculated}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                      dark
                        ? 'bg-tint/10 text-tint hover:bg-tint/20'
                        : 'bg-tint-soft text-ink hover:bg-tint-soft'
                    }`}
                  >
                    <Zap className="h-3.5 w-3.5" />
                    Pre-fill Azaan from calculated times
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleToggleAllNotifications(!allNotificationsEnabled)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                    allNotificationsEnabled
                      ? dark
                        ? 'bg-tint/20 text-tint'
                        : 'bg-tint-soft text-ink'
                      : dark
                        ? 'bg-white/10 text-ink-3 hover:bg-white/15'
                        : 'bg-white text-ink border border-line hover:bg-alt'
                  }`}
                >
                  <Bell className="h-3.5 w-3.5" />
                  {allNotificationsEnabled ? 'Disable alerts' : 'Plan Azan alerts for all 5'}
                </button>
              </div>
            </div>

            {/* Browser Notification Status Banner */}
            <div
              className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs ${
                permission === 'granted'
                  ? dark
                    ? 'border-tint/20 bg-tint/10 text-tint'
                    : 'border-line bg-tint-soft text-ink'
                  : permission === 'denied'
                    ? 'border-danger/20 bg-danger/10 text-danger'
                    : 'border-tint/20 bg-tint/10 text-tint'
              }`}
            >
              <div className="flex items-center gap-2">
                <BellRing className="h-4 w-4 shrink-0" />
                <span>
                  {permission === 'granted'
                    ? 'Browser notifications are enabled. Azan alerts will fire on time.'
                    : permission === 'denied'
                      ? 'Notifications are blocked in your browser settings.'
                      : 'Enable browser notifications so you never miss local Azan alerts.'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {permission !== 'granted' && permission !== 'denied' && (
                  <button
                    type="button"
                    onClick={handleRequestPermission}
                    className="rounded-lg bg-tint px-3 py-1 font-semibold text-on-tint shadow-sm transition hover:bg-tint-soft"
                  >
                    Enable Notifications
                  </button>
                )}
                {permission === 'granted' && (
                  <button
                    type="button"
                    onClick={handleTestNotification}
                    disabled={testing}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold transition ${
                      dark ? 'bg-white/10 hover:bg-white/20 text-white' : 'bg-white border text-ink hover:bg-alt'
                    }`}
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    {testing ? 'Testing…' : 'Test Azan Alert'}
                  </button>
                )}
              </div>
            </div>

            {testStatus && (
              <p className={`text-xs text-center font-medium ${dark ? 'text-tint' : 'text-tint'}`}>
                {testStatus}
              </p>
            )}

            {/* ── 5 Daily Prayer Timings & Azan Alerts ── */}
            <div className="space-y-3">
              {PRAYERS.map((prayer) => {
                const timing = currentEditingMasjid.timings?.[prayer] ?? {
                  azanTime: '',
                  iqamahTime: '',
                  notifyAzan: false,
                  notifyOffsetMinutes: 0,
                };
                const calcDate = calculatedTimes?.[prayer];
                const isFocused = initialPrayerFocus === prayer;

                return (
                  <div
                    key={prayer}
                    className={`rounded-2xl border p-4 transition-all ${cardRow} ${
                      isFocused ? 'ring-2 ring-tint/50' : ''
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5 mb-3 border-inherit">
                      <div className="flex items-center gap-2">
                        <span className="font-sans text-sm font-bold">
                          {prayer === 'dhuhr' ? 'Dhuhr / Jumu‘ah' : PRAYER_LABELS[prayer].en}
                        </span>
                        <span className="font-quran text-xs opacity-60" dir="rtl">
                          {PRAYER_LABELS[prayer].ar}
                        </span>
                      </div>
                      {calcDate && (
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                            dark ? 'bg-white/5 text-ink-3' : 'bg-alt text-ink-2'
                          }`}
                          title="Automatic astronomical calculation time"
                        >
                          <Clock3 className="h-3 w-3" />
                          Calc: {formatTime(calcDate, timezone)}
                        </span>
                      )}
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      {/* Azaan time input */}
                      <div>
                        <label className="block text-[11px] font-semibold text-ink-2 dark:text-ink-3 mb-1">
                          Azaan Time
                        </label>
                        <input
                          type="time"
                          value={timing.azanTime || ''}
                          onChange={(e) => updatePrayerTiming(prayer, { azanTime: e.target.value })}
                          className={`w-full rounded-xl border px-3 py-2 text-xs outline-none transition ${inputBg}`}
                        />
                        {timing.azanTime && (
                          <p className={`mt-0.5 text-[10px] font-medium ${dark ? 'text-tint' : 'text-tint'}`}>
                            Display: {formatTimeString(timing.azanTime)}
                          </p>
                        )}
                      </div>

                      {/* Iqamah time input */}
                      <div>
                        <label className="block text-[11px] font-semibold text-ink-2 dark:text-ink-3 mb-1">
                          Iqāmah / Jamā‘ah Time
                        </label>
                        <input
                          type="time"
                          value={timing.iqamahTime || ''}
                          onChange={(e) => updatePrayerTiming(prayer, { iqamahTime: e.target.value })}
                          className={`w-full rounded-xl border px-3 py-2 text-xs outline-none transition ${inputBg}`}
                        />
                        {timing.iqamahTime && (
                          <p className={`mt-0.5 text-[10px] font-medium ${dark ? 'text-tint' : 'text-tint'}`}>
                            Display: {formatTimeString(timing.iqamahTime)}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Azan Notification Planning Section */}
                    <div
                      className={`mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl p-2.5 border ${
                        timing.notifyAzan
                          ? dark
                            ? 'border-tint/30 bg-tint/10'
                            : 'border-line bg-tint-soft/70'
                          : dark
                            ? 'border-white/5 bg-white/[0.01]'
                            : 'border-line bg-white'
                      }`}
                    >
                      <label className="flex items-center gap-2 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={!!timing.notifyAzan}
                          onChange={(e) => updatePrayerTiming(prayer, { notifyAzan: e.target.checked })}
                          className="h-4 w-4 rounded text-tint focus:ring-tint"
                        />
                        <span className="text-xs font-semibold">
                          Plan Azan notification
                        </span>
                      </label>

                      {timing.notifyAzan && (
                        <div className="flex items-center gap-2 text-xs">
                          <span className="text-[11px] opacity-75">Alert at:</span>
                          <select
                            value={timing.notifyOffsetMinutes ?? 0}
                            onChange={(e) =>
                              updatePrayerTiming(prayer, { notifyOffsetMinutes: parseInt(e.target.value, 10) })
                            }
                            className={`rounded-lg border px-2 py-1 text-xs outline-none ${inputBg}`}
                          >
                            <option value="0">At Azan time</option>
                            <option value="5">5 min before Azan</option>
                            <option value="10">10 min before Azan</option>
                            <option value="15">15 min before Azan</option>
                          </select>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── Modal Footer ── */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t px-5 py-4 sm:px-6 border-inherit">
          <div className="flex items-center gap-3">
            {masjids.length > 0 && (
              <button
                type="button"
                onClick={handleDeleteCurrentMasjid}
                className="inline-flex items-center gap-1.5 text-xs text-danger hover:text-danger transition whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete Mosque</span>
              </button>
            )}
            <span className="text-[11px] text-ink-3 dark:text-ink-2 flex items-center gap-1 whitespace-nowrap">
              <Cloud className="h-3 w-3 text-tint shrink-0" />
              <span>Synced with Account</span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className={`rounded-[4px] border px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition cursor-pointer ${
                dark ? 'border-white/10 hover:bg-white/5 text-ink-3' : 'border-line hover:bg-alt text-ink'
              }`}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-full bg-tint px-4 py-2 text-xs font-bold text-on-tint transition hover:bg-tint whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Check className="h-4 w-4" />
              <span>Save &amp; Sync</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
