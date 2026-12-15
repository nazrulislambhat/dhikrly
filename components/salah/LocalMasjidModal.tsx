'use client';

import { useState, useEffect } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Layout, LayoutContent, LayoutFooter } from '@astryxdesign/core/Layout';
import { List, ListItem } from '@astryxdesign/core/List';
import { Selector } from '@astryxdesign/core/Selector';
import { Switch } from '@astryxdesign/core/Switch';
import { Tab, TabList } from '@astryxdesign/core/TabList';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { TimeInput, type ISOTimeString } from '@astryxdesign/core/TimeInput';
import { VStack } from '@astryxdesign/core/VStack';
import SanctuaryIcon from '@/components/SanctuaryIcon';
import type {
  PrayerName,
  LocalPrayerTiming,
  LocalMasjidSettings,
  LocalMasjidItem,
  PrayerTimesResult,
} from '@/types/salah';
import { PRAYERS, PRAYER_LABELS, MAX_LOCAL_MASJIDS } from '@/types/salah';
import { formatTime } from '@/lib/prayerTimes';
import {
  getNotificationPermission,
  requestNotificationPermission,
  testAzanNotification,
} from '@/lib/azanNotificationService';

interface LocalMasjidModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Kept for callers; colours come from the theme. */
  dark?: boolean;
  currentSettings?: LocalMasjidSettings | null;
  allMasjids?: LocalMasjidItem[];
  initialActiveId?: string | null;
  initialEditingId?: string | null;
  calculatedTimes?: PrayerTimesResult | null;
  timezone?: string;
  initialPrayerFocus?: PrayerName;
  onSave: (settings: LocalMasjidSettings | null) => void;
}

const PRESET_LABELS = ['Home', 'Work', 'Jumuʿah', 'Campus', 'Travel', 'Local'];

const OFFSET_OPTIONS = [
  { value: '0', label: 'At adhān' },
  { value: '5', label: '5 min before' },
  { value: '10', label: '10 min before' },
  { value: '15', label: '15 min before' },
];

export default function LocalMasjidModal({
  isOpen,
  onClose,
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
        name: m.name.trim() || `Masjid ${idx + 1}`,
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
        name: m.name.trim() || `Masjid ${idx + 1}`,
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

  const permissionBanner =
    permission === 'granted'
      ? { status: 'success' as const, title: 'Notifications are on. Reminders arrive at the times you set.' }
      : permission === 'denied'
        ? { status: 'warning' as const, title: 'Notifications are blocked. Allow them in your browser settings to get reminders.' }
        : permission === 'unsupported'
          ? { status: 'warning' as const, title: 'This browser can’t show notifications.' }
          : { status: 'info' as const, title: 'Allow notifications to get adhān reminders.' };

  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      purpose="form"
      width={640}
      maxHeight="90dvh"
    >
      <Layout
        header={
          <DialogHeader
            title="Your masjids"
            subtitle={`Adhān and iqāmah times for up to ${MAX_LOCAL_MASJIDS} masjids, with reminders`}
            onOpenChange={() => onClose()}
          />
        }
        content={
          <LayoutContent>
            <VStack gap={5}>
              <HStack gap={2} vAlign="center">
                <VStack className="min-w-0 flex-1">
                  <TabList
                    role="tablist"
                    value={currentEditingMasjid?.id ?? ''}
                    onChange={setEditingId}
                    hasDivider
                  >
                    {masjids.map((m, idx) => (
                      <Tab key={m.id} value={m.id} label={m.name.trim() || `Masjid ${idx + 1}`} />
                    ))}
                  </TabList>
                </VStack>
                {masjids.length < MAX_LOCAL_MASJIDS && (
                  <Button
                    label="Add masjid"
                    variant="ghost"
                    size="sm"
                    icon={<SanctuaryIcon glyph="plus" size={16} />}
                    onClick={handleAddMasjid}
                  />
                )}
              </HStack>

              {currentEditingMasjid && (
                <>
                  <Grid columns={1} gap={3} className="sm:grid-cols-2">
                    <TextInput
                      label="Name"
                      placeholder="Masjid al-Noor"
                      value={currentEditingMasjid.name}
                      onChange={(value) => updateCurrentMasjid({ name: value })}
                    />
                    <Selector
                      label="Label"
                      options={
                        currentEditingMasjid.label && !PRESET_LABELS.includes(currentEditingMasjid.label)
                          ? [currentEditingMasjid.label, ...PRESET_LABELS]
                          : PRESET_LABELS
                      }
                      value={currentEditingMasjid.label}
                      onChange={(value) => updateCurrentMasjid({ label: value })}
                    />
                    <TextInput
                      label="Notes"
                      isOptional
                      placeholder="Jumuʿah khuṭbah at 1:15 PM"
                      value={currentEditingMasjid.notes || ''}
                      onChange={(value) => updateCurrentMasjid({ notes: value })}
                    />
                    <Switch
                      label="Primary masjid"
                      description="Its times show on each prayer and drive reminders"
                      value={currentEditingMasjid.id === activeId}
                      isDisabled={currentEditingMasjid.id === activeId}
                      disabledMessage="Make another masjid primary to change this"
                      onChange={(checked) => {
                        if (checked) setActiveId(currentEditingMasjid.id);
                      }}
                    />
                  </Grid>

                  <Banner
                    status={permissionBanner.status}
                    title={permissionBanner.title}
                    collapsible={false}
                    endContent={
                      permission === 'default' ? (
                        <Button label="Allow" variant="secondary" size="sm" onClick={handleRequestPermission} />
                      ) : permission === 'granted' ? (
                        <Button
                          label="Send a test"
                          variant="secondary"
                          size="sm"
                          isLoading={testing}
                          onClick={handleTestNotification}
                        />
                      ) : undefined
                    }
                  />
                  {testStatus && (
                    <Text type="supporting" color="secondary" role="status">
                      {testStatus}
                    </Text>
                  )}

                  <HStack gap={2} wrap="wrap">
                    {calculatedTimes && (
                      <Button
                        label="Fill adhān with calculated times"
                        variant="secondary"
                        size="sm"
                        onClick={handlePrefillCalculated}
                      />
                    )}
                    <Button
                      label={allNotificationsEnabled ? 'Turn off all reminders' : 'Remind me for all five'}
                      variant="secondary"
                      size="sm"
                      onClick={() => handleToggleAllNotifications(!allNotificationsEnabled)}
                    />
                  </HStack>

                  <List hasDividers edge="flush">
                    {PRAYERS.map((prayer) => {
                      const timing = currentEditingMasjid.timings?.[prayer] ?? {};
                      const calcDate = calculatedTimes?.[prayer];
                      const name = prayer === 'dhuhr' ? 'Dhuhr and Jumuʿah' : PRAYER_LABELS[prayer].en;
                      return (
                        <ListItem
                          key={prayer}
                          isSelected={initialPrayerFocus === prayer}
                          align="start"
                          label={
                            <VStack gap={3} className="py-2">
                              <HStack gap={2} vAlign="center" hAlign="between" wrap="wrap">
                                <HStack gap={2} vAlign="center">
                                  <Heading level={3} className="text-base">
                                    {name}
                                  </Heading>
                                  <Text color="secondary" className="font-[family-name:var(--dhikrly-font-arabic)]">
                                    <span lang="ar" dir="rtl">
                                      {PRAYER_LABELS[prayer].ar}
                                    </span>
                                  </Text>
                                </HStack>
                                {calcDate && (
                                  <Text type="supporting" color="secondary" hasTabularNumbers>
                                    Calculated {formatTime(calcDate, timezone)}
                                  </Text>
                                )}
                              </HStack>
                              <Grid columns={2} gap={3}>
                                <TimeInput
                                  label="Adhān"
                                  value={(timing.azanTime || undefined) as ISOTimeString | undefined}
                                  hasClear
                                  onChange={(value) => updatePrayerTiming(prayer, { azanTime: value ?? '' })}
                                />
                                <TimeInput
                                  label="Iqāmah"
                                  value={(timing.iqamahTime || undefined) as ISOTimeString | undefined}
                                  hasClear
                                  onChange={(value) => updatePrayerTiming(prayer, { iqamahTime: value ?? '' })}
                                />
                              </Grid>
                              <HStack gap={3} vAlign="center" wrap="wrap">
                                <Switch
                                  label="Adhān reminder"
                                  value={Boolean(timing.notifyAzan)}
                                  onChange={(checked) => updatePrayerTiming(prayer, { notifyAzan: checked })}
                                />
                                {timing.notifyAzan && (
                                  <Selector
                                    label={`${name} reminder time`}
                                    isLabelHidden
                                    size="sm"
                                    options={OFFSET_OPTIONS}
                                    value={String(timing.notifyOffsetMinutes ?? 0)}
                                    onChange={(value) =>
                                      updatePrayerTiming(prayer, { notifyOffsetMinutes: Number(value ?? 0) })
                                    }
                                  />
                                )}
                              </HStack>
                            </VStack>
                          }
                        />
                      );
                    })}
                  </List>
                </>
              )}
            </VStack>
          </LayoutContent>
        }
        footer={
          <LayoutFooter hasDivider>
            <HStack gap={2} hAlign="between" vAlign="center" className="w-full">
              {masjids.length > 0 ? (
                <Button label="Delete masjid" variant="destructive" size="sm" onClick={handleDeleteCurrentMasjid} />
              ) : (
                <span />
              )}
              <HStack gap={2}>
                <Button label="Cancel" variant="secondary" onClick={onClose} />
                <Button label="Save" variant="primary" onClick={handleSave} />
              </HStack>
            </HStack>
          </LayoutFooter>
        }
      />
    </Dialog>
  );
}
