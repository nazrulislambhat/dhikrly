'use client';

import { useState, useEffect } from 'react';
import {
  CheckOutlineIcon,
  CloseOutlineIcon,
  PlusOutlineIcon,
} from '@/components/parchinkari/Icons';
import { InlayFlower } from '@/components/parchinkari/Ornaments';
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

    queueMicrotask(() => {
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
    });
  }, [isOpen, currentSettings, allMasjids, initialActiveId, initialEditingId]);

  if (!isOpen) return null;

  const currentEditingMasjid =
    masjids.find((m) => m.id === editingId) ?? masjids[0] ?? null;

  const inputBg = 'pk-field__input text-xs';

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

  void dark;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="local-masjid-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-5"
    >
      <div className="pk-frame pk-frame--raised relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden bg-bg-raised text-ink shadow-overlay">
        {/* ── Modal Header ── */}
        <div className="flex items-start justify-between border-b border-line bg-bg px-5 py-4 sm:px-6 sm:py-5">
          <div className="flex items-center gap-3">
            <InlayFlower
              size={24}
              stroke="var(--lapis)"
              center="var(--jasper)"
              className="shrink-0"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="local-masjid-title" className="font-display text-lg font-medium text-ink sm:text-xl">
                  Local Masjid Timings &amp; Azaan Alerts
                </h2>
                <span className="pk-badge pk-badge--lapis">
                  Up to 5 Mosques
                </span>
              </div>
              <p className="mt-0.5 text-xs text-ink-3">
                Add up to 5 local mosques with custom Azaan &amp; Iqāmah timings. Syncs with your account.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="grid h-11 w-11 shrink-0 place-items-center border border-line text-ink-3 transition-colors hover:border-line-strong hover:text-ink"
          >
            <CloseOutlineIcon className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* ── 5-Masjid Tab Strip ── */}
        <div className="scrollbar-none flex items-center gap-1.5 overflow-x-auto border-b border-line px-5 py-2.5 sm:px-6">
          {masjids.map((m, idx) => {
            const isEditing = m.id === currentEditingMasjid?.id;
            const isActive = m.id === activeId;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setEditingId(m.id)}
                className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 border px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                  isEditing
                    ? 'border-carnelian bg-carnelian-wash text-carnelian'
                    : 'border-line bg-bg text-ink-2 hover:border-line-strong hover:text-ink'
                }`}
              >
                <span>{m.name.trim() || `Mosque #${idx + 1}`}</span>
                {m.label && (
                  <span className="border border-line px-1 font-mono text-[9px] text-ink-3">
                    {m.label}
                  </span>
                )}
                {isActive && (
                  <span className="h-1.5 w-1.5 rounded-full bg-malachite" title="Active mosque" />
                )}
              </button>
            );
          })}

          {masjids.length < MAX_LOCAL_MASJIDS && (
            <button
              type="button"
              onClick={handleAddMasjid}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-1 border border-dashed border-lapis px-3 text-xs font-medium whitespace-nowrap text-lapis hover:bg-lapis-wash"
            >
              <PlusOutlineIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Mosque ({masjids.length}/5)</span>
            </button>
          )}
        </div>

        {/* ── Scrollable Body for Currently Selected Mosque ── */}
        {currentEditingMasjid && (
          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:px-6">
            {/* Active Toggle & Label Chips */}
            <div
              className={`flex flex-wrap items-center justify-between gap-3 border p-3.5 ${
                currentEditingMasjid.id === activeId
                  ? 'border-malachite bg-malachite-wash'
                  : 'border-line bg-bg'
              }`}
            >
              <button
                type="button"
                onClick={() => setActiveId(currentEditingMasjid.id)}
                className={`min-h-[40px] border px-3 text-xs font-medium transition-colors ${
                  currentEditingMasjid.id === activeId
                    ? 'border-malachite bg-malachite text-on-accent'
                    : 'border-line bg-bg-raised text-ink hover:border-line-strong'
                }`}
              >
                {currentEditingMasjid.id === activeId
                  ? 'Active Mosque (Currently displaying)'
                  : 'Set as Active Mosque'}
              </button>

              {/* Quick Label Chips */}
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3">
                  Category:
                </span>
                {PRESET_LABELS.map((lbl) => (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => updateCurrentMasjid({ label: lbl })}
                    className={`min-h-[34px] border px-2.5 text-[11px] font-medium transition-colors ${
                      currentEditingMasjid.label === lbl
                        ? 'border-lapis bg-lapis text-on-accent'
                        : 'border-line bg-bg-raised text-ink-2 hover:border-line-strong'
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
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
                  Mosque / Masjid Name
                </label>
                <input
                  type="text"
                  value={currentEditingMasjid.name}
                  onChange={(e) => updateCurrentMasjid({ name: e.target.value })}
                  placeholder="e.g. Masjid Al-Noor / Central Mosque"
                  className={`w-full ${inputBg}`}
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
                  Schedule Notes (Optional)
                </label>
                <input
                  type="text"
                  value={currentEditingMasjid.notes || ''}
                  onChange={(e) => updateCurrentMasjid({ notes: e.target.value })}
                  placeholder="e.g. Jumu‘ah Khutbah at 1:15 PM"
                  className={`w-full ${inputBg}`}
                />
              </div>
            </div>

            {/* Smart Quick Actions Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border border-line bg-bg p-3">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
                Quick setup
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {calculatedTimes && (
                  <button
                    type="button"
                    onClick={handlePrefillCalculated}
                    className="pk-btn min-h-[38px] border-lapis bg-lapis-wash px-3 text-xs text-lapis"
                  >
                    Pre-fill Azaan from calculated times
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleToggleAllNotifications(!allNotificationsEnabled)}
                  className={`pk-btn min-h-[38px] px-3 text-xs ${
                    allNotificationsEnabled
                      ? 'border-carnelian bg-carnelian-wash text-carnelian'
                      : ''
                  }`}
                >
                  {allNotificationsEnabled ? 'Disable alerts' : 'Plan Azan alerts for all 5'}
                </button>
              </div>
            </div>

            {/* Browser Notification Status Banner */}
            <div
              className={`flex flex-wrap items-center justify-between gap-3 border px-4 py-3 text-xs ${
                permission === 'granted'
                  ? 'border-malachite/50 bg-malachite-wash text-ink'
                  : permission === 'denied'
                    ? 'border-carnelian bg-carnelian-wash text-carnelian'
                    : 'border-line-strong bg-bg text-ink-2'
              }`}
            >
              <span>
                {permission === 'granted'
                  ? 'Browser notifications are enabled. Azan alerts will fire on time.'
                  : permission === 'denied'
                    ? 'Notifications are blocked in your browser settings.'
                    : 'Enable browser notifications so you never miss local Azan alerts.'}
              </span>
              <div className="flex items-center gap-2">
                {permission !== 'granted' && permission !== 'denied' && (
                  <button
                    type="button"
                    onClick={handleRequestPermission}
                    className="pk-btn pk-btn--primary min-h-[38px] px-3 text-xs"
                  >
                    Enable Notifications
                  </button>
                )}
                {permission === 'granted' && (
                  <button
                    type="button"
                    onClick={handleTestNotification}
                    disabled={testing}
                    className="pk-btn min-h-[38px] px-3 text-xs"
                  >
                    {testing ? 'Testing…' : 'Test Azan Alert'}
                  </button>
                )}
              </div>
            </div>

            {testStatus && (
              <p className="text-center text-xs font-medium text-malachite">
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
                    className={`border bg-bg p-4 transition-colors ${
                      isFocused ? 'border-lapis' : 'border-line'
                    }`}
                  >
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2.5">
                      <div className="flex items-center gap-2">
                        <span className="font-display text-base font-medium text-ink">
                          {prayer === 'dhuhr' ? 'Dhuhr / Jumu‘ah' : PRAYER_LABELS[prayer].en}
                        </span>
                        <span className="font-arabic text-xs text-ink-3" dir="rtl" lang="ar">
                          {PRAYER_LABELS[prayer].ar}
                        </span>
                      </div>
                      {calcDate && (
                        <span
                          className="pk-badge font-mono"
                          title="Automatic astronomical calculation time"
                        >
                          Calc: {formatTime(calcDate, timezone)}
                        </span>
                      )}
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      {/* Azaan time input */}
                      <div>
                        <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
                          Azaan Time
                        </label>
                        <input
                          type="time"
                          value={timing.azanTime || ''}
                          onChange={(e) => updatePrayerTiming(prayer, { azanTime: e.target.value })}
                          className={`w-full ${inputBg}`}
                        />
                        {timing.azanTime && (
                          <p className="mt-1 font-mono text-[10px] text-lapis">
                            Display: {formatTimeString(timing.azanTime)}
                          </p>
                        )}
                      </div>

                      {/* Iqamah time input */}
                      <div>
                        <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
                          Iqāmah / Jamā‘ah Time
                        </label>
                        <input
                          type="time"
                          value={timing.iqamahTime || ''}
                          onChange={(e) => updatePrayerTiming(prayer, { iqamahTime: e.target.value })}
                          className={`w-full ${inputBg}`}
                        />
                        {timing.iqamahTime && (
                          <p className="mt-1 font-mono text-[10px] text-lapis">
                            Display: {formatTimeString(timing.iqamahTime)}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Azan Notification Planning Section */}
                    <div
                      className={`mt-3 flex flex-wrap items-center justify-between gap-2 border p-2.5 ${
                        timing.notifyAzan
                          ? 'border-lapis bg-lapis-wash'
                          : 'border-line bg-bg-raised'
                      }`}
                    >
                      <label className="flex cursor-pointer select-none items-center gap-2">
                        <input
                          type="checkbox"
                          checked={!!timing.notifyAzan}
                          onChange={(e) => updatePrayerTiming(prayer, { notifyAzan: e.target.checked })}
                          className="h-4 w-4 accent-[var(--lapis)]"
                        />
                        <span className="text-xs font-medium text-ink">
                          Plan Azan notification
                        </span>
                      </label>

                      {timing.notifyAzan && (
                        <div className="flex items-center gap-2 text-xs">
                          <span className="text-[11px] text-ink-3">Alert at:</span>
                          <select
                            value={timing.notifyOffsetMinutes ?? 0}
                            onChange={(e) =>
                              updatePrayerTiming(prayer, { notifyOffsetMinutes: parseInt(e.target.value, 10) })
                            }
                            className="pk-field__input min-h-[36px] text-xs"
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
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-bg px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            {masjids.length > 0 && (
              <button
                type="button"
                onClick={handleDeleteCurrentMasjid}
                className="min-h-[40px] whitespace-nowrap text-xs font-medium text-carnelian hover:underline"
              >
                Delete Mosque
              </button>
            )}
            <span className="flex items-center gap-1.5 whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3">
              <span className="h-1.5 w-1.5 rounded-full bg-malachite" aria-hidden="true" />
              <span>Synced with Account</span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="pk-btn min-h-[44px] whitespace-nowrap px-4 text-xs"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="pk-btn pk-btn--primary min-h-[44px] gap-1.5 whitespace-nowrap px-4 text-xs"
            >
              <CheckOutlineIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Save &amp; Sync</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
