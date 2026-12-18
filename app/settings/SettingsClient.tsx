'use client';

import Link from 'next/link';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import AppShell from '@/components/AppShell';
import AuthModal from '@/components/AuthModal';
import NotificationSettings from '@/components/NotificationSettings';
import DhikrlyProModal from '@/components/DhikrlyProModal';
import QuranOfflineModal from '@/components/QuranOfflineModal';
import OfflineQuranManager from '@/components/offline/OfflineQuranManager';
import { Button, Tabs, TopBar } from '@/components/ui';
import { SetupPreview } from '@/components/settings/SetupPreview';
import { SettingsHead } from '@/components/settings/SettingsHead';
import { ACCENT_EVENT, ACCENTS, DEFAULT_ACCENT as DEFAULT_ACCENT_ID, getAccent, setAccent, type AccentId } from '@/lib/accent';
import { DhikrlyIcon, type DhikrlyIconName } from '@/components/icons/DhikrlyIcon';
import {
  formatBytes,
  offlineDownloadManager,
  type StorageInspectorSnapshot,
} from '@/lib/offline';
import { useAuth } from '@/hooks/useAuth';
import {
  DEFAULT_SALAH_SETTINGS,
  getSalahSettings,
  saveSalahSettings,
} from '@/lib/salahStorage';
import {
  load,
  NOTIFICATION_KEY,
  save,
  SETTINGS_KEY,
  STORAGE_KEY,
  STREAK_KEY,
  CUSTOM_DUAS_KEY,
} from '@/lib/storage';
import {
  DEFAULT_QURAN_SETTINGS,
  DEFAULT_RECITERS,
  isOfflineQuranEnabled,
  QURAN_BOOKMARK_KEY,
  QURAN_BOOKMARKS_KEY,
  QURAN_PROGRESS_KEY,
  QURAN_SETTINGS_KEY,
  type QuranSettings,
} from '@/lib/quran';
import { DEFAULT_ACCENT, type AccentColorKey } from '@/lib/theme';
import { supabase } from '@/lib/supabase';
import type { SalahSettings } from '@/types/salah';
import { QADA_STORAGE_KEY } from '@/lib/qadaStorage';
import { QURAN_TRACKER_STORAGE_KEY } from '@/lib/quranTracker';
import { DAILY_TODOS_STORAGE_KEY } from '@/components/DailyTodoWidget';
import { PRO_STORAGE_KEY } from '@/lib/proStorage';

export interface UserProfileSettings {
  displayName: string;
  avatarUrl?: string;
  avatarIcon?: string;
  avatarColor?: string;
  accentColor: AccentColorKey;
  niyyah: string;
  madhhab: 'Standard' | 'Hanafi' | 'Jafari';
  city: string;
  country: string;
  hijriOffset: number;
  dailyDhikrGoal: number;
  dailyQuranGoal: number;
  clockFormat: '12h' | '24h';
  quranReciter?: string;
  quranScript?: 'uthmani' | 'indopak';
  arabicFontSize?: number;
  quranTranslation?: string;
  hifzVeiling?: boolean;
  audioRepeatCount?: number;
  wordByWordEnabled?: boolean;
  autoScrollReader?: boolean;
  adhanTone?: string;
  prePrayerAlertMinutes?: number;
  makroohWarningEnabled?: boolean;
  tahajjudDivision?: 'last_third' | 'middle_night';
  hapticEnabled?: boolean;
  hapticIntensity?: 'soft' | 'crisp' | 'deep';
  fullScreenTap?: boolean;
  wakeLockEnabled?: boolean;
  autoAdvance?: boolean;
  beadSoundTone?: 'wood' | 'stone' | 'digital' | 'mute';
  fridayKahfReminder?: boolean;
  offlinePrivacyMode?: boolean;
}

const DEFAULT_PROFILE: UserProfileSettings = {
  displayName: '',
  avatarUrl: undefined,
  accentColor: DEFAULT_ACCENT,
  niyyah: '',
  madhhab: 'Standard',
  city: '',
  country: '',
  hijriOffset: 0,
  dailyDhikrGoal: 100,
  dailyQuranGoal: 20,
  clockFormat: '12h',
  quranReciter: 'ar.alafasy',
  quranScript: 'uthmani',
  arabicFontSize: 32,
  quranTranslation: 'en.sahih',
  hifzVeiling: false,
  audioRepeatCount: 1,
  wordByWordEnabled: true,
  autoScrollReader: true,
  adhanTone: 'makkah',
  prePrayerAlertMinutes: 0,
  makroohWarningEnabled: true,
  tahajjudDivision: 'last_third',
  hapticEnabled: true,
  hapticIntensity: 'crisp',
  fullScreenTap: false,
  wakeLockEnabled: false,
  autoAdvance: true,
  beadSoundTone: 'wood',
  fridayKahfReminder: true,
  offlinePrivacyMode: false,
};

const PROFILE_KEY = 'dhikrly_profile_settings_v1';
const subscribeNoop = () => () => {};

const RECITERS_LIST = [
  { id: 'ar.alafasy', name: 'Mishary Rashid Alafasy' },
  { id: 'ar.abdurrahmaansudais', name: 'Abdurrahmaan As-Sudais' },
  { id: 'ar.husary', name: 'Mahmoud Khalil Al-Husary' },
  { id: 'ar.minshawi', name: 'Muhammad Siddiq Al-Minshawi' },
  { id: 'ar.abdulbasitmurattal', name: 'Abdul Basit ‘Abdus-Samad' },
  { id: 'ar.mahermuaiqly', name: 'Maher Al Muaiqly' },
];

const CALC_METHODS: Array<{ id: SalahSettings['calcMethod']; label: string }> =
  [
    { id: 'MuslimWorldLeague', label: 'Muslim World League' },
    { id: 'Karachi', label: 'University of Karachi' },
    { id: 'UmmAlQura', label: 'Umm Al-Qura, Makkah' },
    { id: 'NorthAmerica', label: 'ISNA (North America)' },
    { id: 'Egyptian', label: 'Egyptian Authority' },
    { id: 'Dubai', label: 'Dubai / UAE Awqaf' },
    { id: 'Kuwait', label: 'Kuwait Awqaf' },
    { id: 'Qatar', label: 'Qatar Awqaf' },
    { id: 'Singapore', label: 'MUIS Singapore' },
    { id: 'Turkey', label: 'Diyanet Turkey' },
  ];

export type SettingsTab =
  | 'all'
  | 'prayer'
  | 'notifications'
  | 'appearance'
  | 'quran'
  | 'offline-quran'
  | 'data'
  | 'profile'
  | 'about'
  | 'theme'
  | 'sensory'
  | 'goals';

const OFFLINE_QURAN_ENABLED = isOfflineQuranEnabled();

const NAV_ICON: Record<string, DhikrlyIconName> = {
  all: 'settings',
  prayer: 'mat',
  notifications: 'bell',
  appearance: 'contrast',
  quran: 'book',
  'offline-quran': 'book',
  data: 'archive',
  profile: 'key',
  about: 'leaf',
};

const NAV_ITEMS: Array<{ id: SettingsTab; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'prayer', label: 'Prayer times' },
  { id: 'notifications', label: 'Notifications' },
  { id: 'appearance', label: 'Appearance' },
  { id: 'quran', label: 'Qur’an & Ḥifẓ' },
  ...(OFFLINE_QURAN_ENABLED
    ? [{ id: 'offline-quran' as const, label: 'Offline pack' }]
    : []),
  { id: 'data', label: 'Data' },
  { id: 'profile', label: 'Account' },
  { id: 'about', label: 'About Dhikrly' },
];

export interface SettingsClientProps {
  initialTab?: SettingsTab | 'theme' | 'sensory' | 'goals';
}

function normalizeInitialTab(
  tab?: SettingsClientProps['initialTab'],
): SettingsTab {
  if (!tab) return 'all';
  if (tab === 'theme' || tab === 'sensory') return 'appearance';
  if (tab === 'goals') return 'quran';
  return tab;
}

export default function SettingsClient({
  initialTab = 'all',
}: SettingsClientProps) {
  const mounted = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );
  const resolvedInitialTab = normalizeInitialTab(initialTab);

  const [activeTab, setActiveTab] = useState<SettingsTab>(resolvedInitialTab);
  const activeTabRef = useRef<SettingsTab>(resolvedInitialTab);

  const [themePref, setThemePref] = useState<'glaze' | 'night' | 'system'>(
    () => {
      const existing = load<{
        dark: boolean;
        themeMode?: 'glaze' | 'night' | 'system';
      }>(SETTINGS_KEY, {
        dark: false,
      });
      if (existing.themeMode) return existing.themeMode;
      return existing.dark ? 'night' : 'glaze';
    },
  );

  const [dark, setDark] = useState<boolean>(
    () => load<{ dark: boolean }>(SETTINGS_KEY, { dark: false }).dark,
  );
  const [sound, setSound] = useState<boolean>(
    () =>
      load<{ sound?: boolean }>(SETTINGS_KEY, { sound: true }).sound ?? true,
  );
  const [salahSettings, setSalahSettings] = useState<SalahSettings>(() =>
    getSalahSettings(),
  );
  const [quranSettings, setQuranSettings] = useState<QuranSettings>(() =>
    load<QuranSettings>(QURAN_SETTINGS_KEY, DEFAULT_QURAN_SETTINGS),
  );
  const [profile, setProfile] = useState<UserProfileSettings>(() =>
    load<UserProfileSettings>(PROFILE_KEY, DEFAULT_PROFILE),
  );

  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isLocating, setIsLocating] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isClearingCache, setIsClearingCache] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProModal, setShowProModal] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [offlineModalOpen, setOfflineModalOpen] = useState(false);
  const [offlineStorage, setOfflineStorage] =
    useState<StorageInspectorSnapshot | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  const { user, signOut } = useAuth();

  const effectiveProfile = useMemo(() => {
    if (!user?.user_metadata) return profile;
    const meta = user.user_metadata;
    const detectedAvatar =
      profile.avatarUrl ||
      (typeof meta.avatar_url === 'string' && meta.avatar_url
        ? meta.avatar_url
        : undefined) ||
      (typeof meta.picture === 'string' && meta.picture
        ? meta.picture
        : undefined);

    return {
      ...profile,
      displayName: profile.displayName || meta.full_name || meta.name || '',
      avatarUrl: detectedAvatar,
      niyyah: meta.niyyah || profile.niyyah,
      madhhab:
        (meta.madhhab as UserProfileSettings['madhhab']) || profile.madhhab,
      city: meta.city || profile.city,
      country: meta.country || profile.country,
      hijriOffset: meta.hijri_offset ?? profile.hijriOffset,
      dailyDhikrGoal: meta.daily_dhikr_goal ?? profile.dailyDhikrGoal,
      dailyQuranGoal: meta.daily_quran_goal ?? profile.dailyQuranGoal,
      clockFormat: (meta.clock_format as '12h' | '24h') || profile.clockFormat,
      quranReciter: meta.quran_reciter || profile.quranReciter,
      arabicFontSize: meta.arabic_font_size || profile.arabicFontSize,
    };
  }, [profile, user]);

  useEffect(() => {
    activeTabRef.current = activeTab;
    if (!OFFLINE_QURAN_ENABLED || activeTab === 'offline-quran') return;
    if (activeTab === 'all' || activeTab === 'data') {
      void offlineDownloadManager
        .getSnapshot({ authoritative: false })
        .then((snap) => {
          setOfflineStorage(snap.storage);
        });
    }
  }, [activeTab]);

  useEffect(() => {
    if (!OFFLINE_QURAN_ENABLED) return;
    return offlineDownloadManager.subscribe((snap) => {
      if (activeTabRef.current === 'offline-quran') return;
      setOfflineStorage(snap.storage);
    });
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.setAttribute(
      'data-theme',
      dark ? 'night' : 'glaze',
    );
    const existing = load<Record<string, unknown>>(SETTINGS_KEY, {});
    save(SETTINGS_KEY, { ...existing, dark, sound, themeMode: themePref });
  }, [dark, sound, themePref]);

  const applyThemePreference = (mode: 'glaze' | 'night' | 'system') => {
    setThemePref(mode);
    if (mode === 'system') {
      const prefersDark =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;
      setDark(prefersDark);
    } else {
      setDark(mode === 'night');
    }
  };

  const handleCloseOfflineModal = useCallback(() => {
    setOfflineModalOpen(false);
  }, []);

  const updateProfileField = <K extends keyof UserProfileSettings>(
    field: K,
    val: UserProfileSettings[K],
  ) => {
    setHasUnsavedChanges(true);
    setProfile((prev) => {
      const updated = { ...prev, [field]: val };
      save(PROFILE_KEY, updated);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('dhikrly:profile-updated'));
      }
      return updated;
    });

    if (field === 'madhhab') {
      const asr: 'Standard' | 'Hanafi' =
        val === 'Hanafi' ? 'Hanafi' : 'Standard';
      setSalahSettings((prev) => {
        const next: SalahSettings = { ...prev, asrMethod: asr };
        saveSalahSettings(next);
        return next;
      });
    }

    if (field === 'quranReciter' && typeof val === 'string') {
      setQuranSettings((prev) => {
        const next = { ...prev, reciter: val };
        save(QURAN_SETTINGS_KEY, next);
        return next;
      });
    }

    if (field === 'arabicFontSize' && typeof val === 'number') {
      setQuranSettings((prev) => {
        const next = { ...prev, arabicFontSize: val };
        save(QURAN_SETTINGS_KEY, next);
        return next;
      });
    }
  };

  const handleProfileSave = async () => {
    setIsSaving(true);
    setStatusMessage('');
    setErrorMessage('');
    try {
      save(PROFILE_KEY, effectiveProfile);
      saveSalahSettings(salahSettings);
      save(QURAN_SETTINGS_KEY, quranSettings);

      if (user) {
        const { error } = await supabase.auth.updateUser({
          data: {
            avatar_url: effectiveProfile.avatarUrl || null,
            full_name: effectiveProfile.displayName.trim(),
            accent_color: effectiveProfile.accentColor,
            niyyah: effectiveProfile.niyyah.trim(),
            madhhab: effectiveProfile.madhhab,
            city: effectiveProfile.city.trim(),
            country: effectiveProfile.country.trim(),
            hijri_offset: effectiveProfile.hijriOffset,
            daily_dhikr_goal: effectiveProfile.dailyDhikrGoal,
            daily_quran_goal: effectiveProfile.dailyQuranGoal,
            clock_format: effectiveProfile.clockFormat,
            quran_reciter: effectiveProfile.quranReciter,
            arabic_font_size: effectiveProfile.arabicFontSize,
            haptic_enabled: effectiveProfile.hapticEnabled,
          },
        });
        if (error) {
          setErrorMessage(error.message);
          return;
        }
      }

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('dhikrly:profile-updated'));
      }
      setHasUnsavedChanges(false);
      setStatusMessage('Settings saved across device and account.');
      setTimeout(() => setStatusMessage(''), 3000);
    } finally {
      setIsSaving(false);
    }
  };

  const handlePhotoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) {
      setErrorMessage('Select a PNG, JPG, or WebP image.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 256;
        let width = img.width;
        let height = img.height;
        if (width > height && width > maxDim) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else if (height > maxDim) {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          updateProfileField('avatarUrl', canvas.toDataURL('image/jpeg', 0.85));
          setStatusMessage('Profile photo updated.');
          setTimeout(() => setStatusMessage(''), 3000);
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleDetectLocation = () => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      setErrorMessage('Geolocation is not supported in this browser.');
      return;
    }
    setIsLocating(true);
    setErrorMessage('');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=10`,
          );
          if (res.ok) {
            const data = await res.json();
            const cityName =
              data.address?.city ||
              data.address?.town ||
              data.address?.municipality ||
              data.address?.county ||
              'Current location';
            const countryName = data.address?.country || '';
            updateProfileField('city', cityName);
            updateProfileField('country', countryName);
            setSalahSettings((prev) => {
              const updated: SalahSettings = {
                ...prev,
                location: {
                  lat: latitude,
                  lng: longitude,
                  city: cityName,
                  country: countryName,
                  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                },
              };
              saveSalahSettings(updated);
              return updated;
            });
            setStatusMessage(`Location set to ${cityName}, ${countryName}`);
            setTimeout(() => setStatusMessage(''), 3000);
          }
        } catch {
          updateProfileField(
            'city',
            `${latitude.toFixed(2)}°, ${longitude.toFixed(2)}°`,
          );
        } finally {
          setIsLocating(false);
        }
      },
      (err) => {
        setIsLocating(false);
        setErrorMessage(`Could not read location: ${err.message}`);
      },
      { timeout: 10000 },
    );
  };

  const initials = useMemo(() => {
    const name = effectiveProfile.displayName.trim();
    if (name) {
      const parts = name.split(/\s+/);
      if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
      return name.slice(0, 2).toUpperCase();
    }
    return 'N';
  }, [effectiveProfile.displayName]);

  const storageStats = useMemo(() => {
    if (!mounted) {
      return {
        totalDuas: 0,
        streakDays: 0,
        bookmarks: 0,
        salahLogs: 0,
        approxKb: 0,
      };
    }
    try {
      const adhkar = load<Record<string, unknown>>(STORAGE_KEY, {});
      const totalCheckedCount = Object.values(adhkar).filter(
        (v) => v === true,
      ).length;
      const streak = load<{ count?: number }>(STREAK_KEY, {});
      const bookmarks = load<unknown[]>(QURAN_BOOKMARKS_KEY, []);
      const salahLog = load<Record<string, unknown>>('salah_log_v1', {});
      let totalBytes = 0;
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k) totalBytes += (localStorage.getItem(k) || '').length * 2;
      }
      return {
        totalDuas: totalCheckedCount,
        streakDays: Number(streak?.count ?? 0),
        bookmarks: Array.isArray(bookmarks) ? bookmarks.length : 0,
        salahLogs: Object.keys(salahLog).length,
        approxKb: Math.max(1, Math.round(totalBytes / 1024)),
      };
    } catch {
      return {
        totalDuas: 0,
        streakDays: 0,
        bookmarks: 0,
        salahLogs: 0,
        approxKb: 0,
      };
    }
  }, [mounted]);

  const adjustedHijriDate = useMemo(() => {
    try {
      const d = new Date();
      d.setDate(d.getDate() + (effectiveProfile.hijriOffset || 0));
      return new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(d);
    } catch {
      return 'Unavailable';
    }
  }, [effectiveProfile.hijriOffset]);

  const handleExportData = () => {
    setIsExporting(true);
    try {
      const backup = {
        app: 'Dhikrly',
        version: '2.5.0',
        exportedAt: new Date().toISOString(),
        profile: effectiveProfile,
        adhkarChecked: load(STORAGE_KEY, null),
        streaks: load(STREAK_KEY, null),
        salahLogs: load('salah_log_v1', null),
        salahSettings: load('salah_settings_v1', null),
        customDuas: load(CUSTOM_DUAS_KEY, null),
        quranSettings: load(QURAN_SETTINGS_KEY, null),
        quranProgress: load(QURAN_PROGRESS_KEY, null),
        quranBookmark: load(QURAN_BOOKMARK_KEY, null),
        quranBookmarks: load(QURAN_BOOKMARKS_KEY, null),
        quranTracker: load(QURAN_TRACKER_STORAGE_KEY, null),
        qadaMissedPrayers:
          load(QADA_STORAGE_KEY, null) ?? load('dhikrly_qada_v1', null),
        zakatHistory: load('dhikrly_zakat_v1', null),
        dailyTodos: load(DAILY_TODOS_STORAGE_KEY, null),
        tasbeehLifetime: load('dhikrly_tasbeeh_lifetime_v1', null),
        proStatus: load(PRO_STORAGE_KEY, null),
        notifications: load(NOTIFICATION_KEY, null),
      };
      const blob = new Blob([JSON.stringify(backup, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `dhikrly-backup-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setStatusMessage('Data backup downloaded.');
      setTimeout(() => setStatusMessage(''), 3000);
    } catch {
      setErrorMessage('Could not export backup.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target?.result as string);
        if (!parsed || typeof parsed !== 'object')
          throw new Error('Invalid JSON file.');
        if (
          !parsed.app &&
          !parsed.profile &&
          !parsed.salahSettings &&
          !parsed.adhkarChecked
        ) {
          throw new Error('File is not a Dhikrly backup.');
        }
        if (!window.confirm('Replace local Dhikrly data with this backup?'))
          return;
        if (parsed.profile) {
          save(PROFILE_KEY, parsed.profile);
          setProfile(parsed.profile);
        }
        if (parsed.adhkarChecked) save(STORAGE_KEY, parsed.adhkarChecked);
        if (parsed.streaks) save(STREAK_KEY, parsed.streaks);
        if (parsed.salahLogs) save('salah_log_v1', parsed.salahLogs);
        if (parsed.salahSettings) {
          save('salah_settings_v1', parsed.salahSettings);
          setSalahSettings(parsed.salahSettings);
        }
        if (parsed.customDuas) save(CUSTOM_DUAS_KEY, parsed.customDuas);
        if (parsed.quranSettings) {
          save(QURAN_SETTINGS_KEY, parsed.quranSettings);
          setQuranSettings(parsed.quranSettings);
        }
        if (parsed.quranProgress)
          save(QURAN_PROGRESS_KEY, parsed.quranProgress);
        if (parsed.quranBookmarks)
          save(QURAN_BOOKMARKS_KEY, parsed.quranBookmarks);
        if (parsed.quranTracker)
          save(QURAN_TRACKER_STORAGE_KEY, parsed.quranTracker);
        if (parsed.qadaMissedPrayers) {
          save(QADA_STORAGE_KEY, parsed.qadaMissedPrayers);
          save('dhikrly_qada_v1', parsed.qadaMissedPrayers);
        }
        if (parsed.zakatHistory) save('dhikrly_zakat_v1', parsed.zakatHistory);
        if (parsed.dailyTodos) save(DAILY_TODOS_STORAGE_KEY, parsed.dailyTodos);
        if (parsed.tasbeehLifetime)
          save('dhikrly_tasbeeh_lifetime_v1', parsed.tasbeehLifetime);
        if (parsed.proStatus) save(PRO_STORAGE_KEY, parsed.proStatus);
        if (parsed.notifications) save(NOTIFICATION_KEY, parsed.notifications);
        setStatusMessage('Backup restored.');
        setTimeout(() => setStatusMessage(''), 4000);
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : 'Restore failed.');
      }
    };
    reader.readAsText(file);
    if (importInputRef.current) importInputRef.current.value = '';
  };

  const handleClearCache = () => {
    if (
      !window.confirm(
        'Clear cached app assets? Your saved settings and logs stay intact.',
      )
    )
      return;
    setIsClearingCache(true);
    try {
      if ('caches' in window) {
        void caches.keys().then((names) => {
          names.forEach((name) => {
            if (
              name !== 'dhikrly-quran-audio-v2' &&
              name !== 'dhikrly-quran-audio-v1'
            ) {
              void caches.delete(name);
            }
          });
        });
      }
      setStatusMessage('Temporary cache cleared.');
      setTimeout(() => setStatusMessage(''), 3000);
    } finally {
      setIsClearingCache(false);
    }
  };

  const handleDeleteAccount = async () => {
    setIsDeletingAccount(true);
    setErrorMessage('');
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error('Sign in again before deleting your account.');
      }
      const res = await fetch('/api/auth/delete-account', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not delete account');
      await signOut();
      setShowDeleteConfirm(false);
      setStatusMessage('Account and cloud records deleted.');
      setTimeout(() => window.location.reload(), 1200);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setIsDeletingAccount(false);
    }
  };

  const handleResetData = () => {
    if (
      !window.confirm(
        'Erase all local Dhikrly logs, preferences, and counters on this device?',
      )
    )
      return;
    const keys = [
      PROFILE_KEY,
      STORAGE_KEY,
      STREAK_KEY,
      'salah_log_v1',
      'salah_settings_v1',
      CUSTOM_DUAS_KEY,
      QURAN_PROGRESS_KEY,
      QURAN_BOOKMARKS_KEY,
      QURAN_SETTINGS_KEY,
      QURAN_TRACKER_STORAGE_KEY,
      QADA_STORAGE_KEY,
      'dhikrly_qada_v1',
      'dhikrly_zakat_v1',
      DAILY_TODOS_STORAGE_KEY,
      'dhikrly_tasbeeh_lifetime_v1',
      PRO_STORAGE_KEY,
      NOTIFICATION_KEY,
      SETTINGS_KEY,
      'dhikrly_onboarding_completed_v1',
    ];
    keys.forEach((k) => localStorage.removeItem(k));
    setProfile(DEFAULT_PROFILE);
    setSalahSettings(DEFAULT_SALAH_SETTINGS);
    setStatusMessage('Local data reset.');
    setTimeout(() => window.location.reload(), 900);
  };

  const [accent, setAccentState] = useState<AccentId>(() => getAccent());
  useEffect(() => {
    // The account's accent can arrive after sign-in; follow it.
    const follow = (e: Event) => setAccentState((e as CustomEvent<AccentId>).detail);
    window.addEventListener(ACCENT_EVENT, follow);
    return () => window.removeEventListener(ACCENT_EVENT, follow);
  }, []);
  const show = (tab: SettingsTab) => activeTab === 'all' || activeTab === tab;
  const locationDisplay = salahSettings.location?.city
    ? `${salahSettings.location.city}${salahSettings.location.country ? `, ${salahSettings.location.country}` : ''}`
    : effectiveProfile.city || 'Not set';

  return (
    <div className="min-h-dvh bg-bg text-ink">
      <AppShell
        active="settings"
        dark={dark}
        onToggleDark={() => applyThemePreference(dark ? 'glaze' : 'night')}
      >
        <main className="px-[var(--gutter)] pb-6 space-y-5">
          <TopBar
            title="Settings"
            subtitle={user ? `Signed in as ${user.email}` : 'Saved on this device'}
            action={
              <Button
                variant={hasUnsavedChanges ? 'primary' : 'quiet'}
                onClick={() => void handleProfileSave()}
                disabled={isSaving || !hasUnsavedChanges}
              >
                {isSaving ? 'Saving…' : hasUnsavedChanges ? 'Save changes' : 'Saved'}
              </Button>
            }
          />

          {statusMessage && (
            <div role="status" className="rounded-[14px] bg-tint-soft px-4 py-3 text-[14px] font-medium text-tint">
              <span>{statusMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div role="alert" className="rounded-[14px] bg-danger-soft px-4 py-3 text-[14px] font-medium text-danger">
              {errorMessage}
            </div>
          )}

          {(activeTab === 'all' || activeTab === 'prayer') && (
            <SetupPreview
              location={salahSettings.location}
              calcMethod={salahSettings.calcMethod}
              asrMethod={salahSettings.asrMethod}
              onChangeCity={handleDetectLocation}
              locating={isLocating}
            />
          )}

          {/* Sections: underline tabs on phones, a list with icons on desktop. */}
          <div className="-mx-[var(--gutter)] lg:hidden">
            <Tabs
              label="Settings sections"
              value={activeTab}
              onChange={(v) => setActiveTab(v as SettingsTab)}
              items={NAV_ITEMS.map((item) => ({ value: item.id, label: item.label }))}
            />
          </div>

          {/* Desktop 2-column Settings Layout (Left Rail + Grouped White Tiles) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left Settings Sidebar */}
            <aside
              className="hidden lg:block lg:col-span-3 space-y-1"
              aria-label="Settings sections"
            >
              {NAV_ITEMS.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={
                      item.id === 'offline-quran'
                        ? 'tab-offline-quran'
                        : undefined
                    }
                    onClick={() => setActiveTab(item.id)}
                    aria-current={active ? 'true' : undefined}
                    className={`flex w-full items-center gap-3 rounded-[12px] px-3 py-2.5 text-left text-[15px] font-medium cursor-pointer transition-colors ${
                      active
                        ? 'bg-tint-soft text-tint font-semibold'
                        : 'text-ink-2 hover:bg-alt hover:text-ink'
                    }`}
                  >
                    <DhikrlyIcon name={NAV_ICON[item.id] ?? 'settings'} size={20} />
                    {item.label}
                  </button>
                );
              })}
            </aside>

            {/* Right Tile Area */}
            <div
              className={`lg:col-span-9 ${
                activeTab === 'all'
                  ? 'grid grid-cols-1 md:grid-cols-2 gap-4 items-start'
                  : 'space-y-4'
              }`}
            >
              {/* Offline Qur'an Full Inspector (SSR direct support for ?tab=offline-quran) */}
              {OFFLINE_QURAN_ENABLED && activeTab === 'offline-quran' && (
                <section
                  className="z-tile p-5 sm:p-6 space-y-5"
                  aria-labelledby="offline-quran-settings-heading"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-line">
                    <div>
                      <h2
                        id="offline-quran-settings-heading"
                        className="text-[17px] font-bold text-ink"
                      >
                        Offline Qur’an &amp; Storage Inspector
                      </h2>
                      <p className="text-[13px] text-ink-2 mt-0.5">
                        Download sūrahs, juz’ (1–30), or all 114 sūrahs with
                        Arabic text and recitation audio.
                      </p>
                    </div>
                    <Link
                      href="/quran"
                      className="rounded-full border border-line bg-fill px-4 py-2 text-[12px] font-bold text-tint no-underline hover:bg-tint-soft"
                    >
                      Open reader
                    </Link>
                  </div>

                  <OfflineQuranManager
                    mode="embedded"
                    reciters={DEFAULT_RECITERS}
                    currentReciterId={
                      effectiveProfile.quranReciter ||
                      quranSettings.reciter ||
                      'ar.alafasy'
                    }
                    currentTranslationId={
                      effectiveProfile.quranTranslation ||
                      quranSettings.translation ||
                      'en.sahih'
                    }
                  />
                </section>
              )}

              {/* 1. Prayer times Tile */}
              {activeTab !== 'offline-quran' && show('prayer') && (
                <section
                  className="z-tile p-5 space-y-1"
                  aria-labelledby="prayer-heading"
                >
                  <SettingsHead
                    id="prayer-heading"
                    icon="mat"
                    title="Prayer times"
                    description="Where you are and how your times are worked out."
                    action={<Link href="/salah" className="no-underline">Timetable</Link>}
                  />

                  <div className="divide-y divide-line">
                    <div className="z-row py-3">
                      <span className="text-[14px] text-ink">Location</span>
                      <button
                        type="button"
                        onClick={handleDetectLocation}
                        disabled={isLocating}
                        className="text-[13px] font-medium text-ink-2 hover:text-tint cursor-pointer"
                      >
                        {isLocating ? 'Detecting…' : mounted ? locationDisplay : ''}
                      </button>
                    </div>

                    <div className="z-row py-3">
                      <label
                        htmlFor="calc-method"
                        className="text-[14px] text-ink shrink-0"
                      >
                        Calculation method
                      </label>
                      <select
                        id="calc-method"
                        value={salahSettings.calcMethod}
                        onChange={(e) => {
                          setHasUnsavedChanges(true);
                          setSalahSettings((curr) => {
                            const updated = {
                              ...curr,
                              calcMethod: e.target
                                .value as SalahSettings['calcMethod'],
                            };
                            saveSalahSettings(updated);
                            return updated;
                          });
                        }}
                        className="min-w-0 max-w-[55%] truncate bg-transparent text-right text-[13px] font-medium text-ink-2 outline-none cursor-pointer"
                      >
                        {CALC_METHODS.map((m) => (
                          <option
                            key={m.id}
                            value={m.id}
                            className="bg-alt text-ink"
                          >
                            {m.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="z-row py-3">
                      <span className="text-[14px] text-ink">‘Asr</span>
                      <div className="inline-flex rounded-[10px] bg-fill p-0.5 text-[12px]">
                        {(['Standard', 'Hanafi'] as const).map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => updateProfileField('madhhab', m)}
                            className={`rounded-[8px] px-2.5 py-1 font-medium cursor-pointer ${
                              salahSettings.asrMethod === m ||
                              effectiveProfile.madhhab === m
                                ? 'bg-tint text-on-tint'
                                : 'text-ink-2'
                            }`}
                          >
                            {m === 'Hanafi' ? 'Ḥanafī' : 'Standard'}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="z-row py-3">
                      <span className="text-[14px] text-ink">
                        Makrūh warning
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={
                          effectiveProfile.makroohWarningEnabled ?? true
                        }
                        onClick={() =>
                          updateProfileField(
                            'makroohWarningEnabled',
                            !(effectiveProfile.makroohWarningEnabled ?? true),
                          )
                        }
                        className="z-tog cursor-pointer"
                      />
                    </div>

                    <div className="z-row py-3">
                      <div>
                        <div className="text-[14px] text-ink">
                          Hijri adjustment
                        </div>
                        <div className="text-[11px] text-ink-3">
                          {adjustedHijriDate}
                        </div>
                      </div>
                      <div className="flex gap-1">
                        {[-1, 0, 1].map((offset) => (
                          <button
                            key={offset}
                            type="button"
                            onClick={() =>
                              updateProfileField('hijriOffset', offset)
                            }
                            className={`rounded-[8px] px-2 py-1 text-[12px] font-semibold cursor-pointer ${
                              effectiveProfile.hijriOffset === offset
                                ? 'bg-tint text-on-tint'
                                : 'bg-fill text-ink-2'
                            }`}
                          >
                            {offset === 0
                              ? 'Auto'
                              : offset > 0
                                ? `+${offset}d`
                                : `${offset}d`}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </section>
              )}

              {/* 2. Notifications Tile */}
              {activeTab !== 'offline-quran' && show('notifications') && (
                <section
                  className="z-tile p-5 space-y-1"
                  aria-labelledby="notifications-heading"
                >
                  <SettingsHead
                    id="notifications-heading"
                    icon="bell"
                    title="Reminders"
                    description="Which prayers and readings this device reminds you of."
                    action={
                      <button type="button" onClick={() => setShowNotifications(true)} className="cursor-pointer">
                        Choose
                      </button>
                    }
                  />

                  <div className="divide-y divide-line">
                    <div className="z-row py-3">
                      <span className="text-[14px] text-ink">
                        Push schedule
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowNotifications(true)}
                        className="text-[13px] font-medium text-ink-2 hover:text-tint cursor-pointer"
                      >
                        {loadReminderSummary()}
                      </button>
                    </div>

                    <div className="z-row py-3">
                      <label
                        htmlFor="pre-prayer-select"
                        className="text-[14px] text-ink"
                      >
                        Before each prayer
                      </label>
                      <select
                        id="pre-prayer-select"
                        value={effectiveProfile.prePrayerAlertMinutes || 0}
                        onChange={(e) =>
                          updateProfileField(
                            'prePrayerAlertMinutes',
                            Number(e.target.value),
                          )
                        }
                        className="bg-transparent text-right text-[13px] font-medium text-ink-2 outline-none cursor-pointer"
                      >
                        <option value={0} className="bg-alt text-ink">
                          At adhān
                        </option>
                        <option value={5} className="bg-alt text-ink">
                          5 min
                        </option>
                        <option value={10} className="bg-alt text-ink">
                          10 min
                        </option>
                        <option value={15} className="bg-alt text-ink">
                          15 min
                        </option>
                      </select>
                    </div>

                    <div className="z-row py-3">
                      <span className="text-[14px] text-ink">
                        Auto-advance adhkār
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={effectiveProfile.autoAdvance ?? true}
                        onClick={() =>
                          updateProfileField(
                            'autoAdvance',
                            !(effectiveProfile.autoAdvance ?? true),
                          )
                        }
                        className="z-tog cursor-pointer"
                      />
                    </div>

                    <div className="z-row py-3">
                      <span className="text-[14px] text-ink">
                        Jumu‘ah Kahf reminder
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={
                          effectiveProfile.fridayKahfReminder ?? true
                        }
                        onClick={() =>
                          updateProfileField(
                            'fridayKahfReminder',
                            !(effectiveProfile.fridayKahfReminder ?? true),
                          )
                        }
                        className="z-tog cursor-pointer"
                      />
                    </div>
                  </div>
                </section>
              )}

              {/* 3. Appearance & Sensory Tile */}
              {activeTab !== 'offline-quran' && show('appearance') && (
                <section
                  className="z-tile p-5 space-y-1"
                  aria-labelledby="appearance-heading"
                >
                  <SettingsHead
                    id="appearance-heading"
                    icon="contrast"
                    title="Look and feel"
                    description="Light or dark, your accent colour, the size of Arabic, and how taps feel."
                  />

                  <div className="divide-y divide-line">
                    <div className="py-3">
                      <p className="text-[15px] text-ink">Theme</p>
                      <div className="mt-3 grid grid-cols-3 gap-2.5" role="radiogroup" aria-label="Theme">
                        {(
                          [
                            ['glaze', 'Light'],
                            ['night', 'Dark'],
                            ['system', 'Match device'],
                          ] as const
                        ).map(([id, label]) => {
                          const on = mounted ? themePref === id : id === 'glaze';
                          return (
                            <button
                              key={id}
                              type="button"
                              role="radio"
                              aria-checked={on}
                              onClick={() => applyThemePreference(id)}
                              className="group cursor-pointer text-center"
                            >
                              <span
                                aria-hidden="true"
                                className={`relative block aspect-[4/5] overflow-hidden rounded-[14px] transition-shadow ${
                                  on ? 'shadow-[0_0_0_2.5px_var(--tint)]' : 'shadow-[0_0_0_1px_var(--line-2)]'
                                }`}
                              >
                                <ThemeThumb mode={id} />
                              </span>
                              <span className={`mt-1.5 block text-[13.5px] ${on ? 'font-semibold text-tint' : 'text-ink-2'}`}>
                                {label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="py-3">
                      <div className="flex items-baseline justify-between gap-3">
                        <p id="accent-label" className="text-[15px] text-ink">Accent colour</p>
                        <p className="text-[13.5px] text-ink-2">{mounted ? ACCENTS.find((a) => a.id === accent)?.label : ''}</p>
                      </div>
                      <p className="mt-0.5 text-[13.5px] text-ink-2">
                        Used for buttons, the next prayer and the page you are on. Signed in, it follows you to your other devices.
                      </p>
                      <div className="mt-3 grid grid-cols-8 gap-2" role="radiogroup" aria-labelledby="accent-label">
                        {ACCENTS.map((a) => {
                          const on = mounted ? accent === a.id : a.id === DEFAULT_ACCENT_ID;
                          return (
                            <button
                              key={a.id}
                              type="button"
                              role="radio"
                              aria-checked={on}
                              aria-label={a.id === DEFAULT_ACCENT_ID ? `${a.label} (default)` : a.label}
                              onClick={() => {
                                setAccentState(a.id);
                                setAccent(a.id);
                              }}
                              className="accent-swatch relative grid aspect-square min-h-[36px] cursor-pointer place-items-center rounded-[12px]"
                              style={{ background: mounted && dark ? a.dark : a.light }}
                            >
                              {on && (
                                <svg viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true">
                                  <path className="mark-tick" d="M3.5 8.4l3 3 6-6.6" stroke={mounted && dark ? '#0e1116' : '#ffffff'} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                              )}
                              {on && <span aria-hidden="true" className="absolute -inset-[4px] rounded-[15px] shadow-[0_0_0_2px_var(--tint)]" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div className="py-3">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-[15px] text-ink">Arabic text size</span>
                        <div className="z-seg text-[13px]" role="group" aria-label="Arabic text size">
                          {(
                            [
                              [28, 'S'],
                              [32, 'M'],
                              [38, 'L'],
                              [44, 'XL'],
                            ] as const
                          ).map(([size, label]) => (
                            <button
                              key={size}
                              type="button"
                              aria-pressed={(effectiveProfile.arabicFontSize || 32) === size}
                              aria-label={`${label === 'S' ? 'Small' : label === 'M' ? 'Medium' : label === 'L' ? 'Large' : 'Extra large'} Arabic`}
                              onClick={() => updateProfileField('arabicFontSize', size)}
                              className="cursor-pointer !px-3"
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </div>
                      <p
                        dir="rtl"
                        lang="ar"
                        className="mt-3 overflow-hidden rounded-[14px] bg-bg px-4 py-3 text-center font-quran leading-[1.9] text-ink transition-[font-size] duration-300"
                        style={{ fontSize: Math.round((effectiveProfile.arabicFontSize || 32) * 0.82) }}
                      >
                        بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
                      </p>
                    </div>

                    <div className="z-row py-3">
                      <span className="text-[14px] text-ink">
                        Tasbīḥ click sound
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={sound}
                        onClick={() => setSound((s) => !s)}
                        className="z-tog cursor-pointer"
                      />
                    </div>

                    <div className="z-row py-3">
                      <span className="text-[14px] text-ink">
                        Haptic vibration
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={effectiveProfile.hapticEnabled ?? true}
                        onClick={() =>
                          updateProfileField(
                            'hapticEnabled',
                            !(effectiveProfile.hapticEnabled ?? true),
                          )
                        }
                        className="z-tog cursor-pointer"
                      />
                    </div>

                  </div>
                </section>
              )}

              {/* 4. Data & Offline Tile */}
              {activeTab !== 'offline-quran' && show('data') && (
                <section
                  className="z-tile p-5 space-y-2"
                  aria-labelledby="data-heading"
                >
                  <SettingsHead
                    id="data-heading"
                    icon="archive"
                    title="Your data"
                    description="What is kept on this device, and a copy you can take with you."
                  />

                  <div className="divide-y divide-line">
                    {OFFLINE_QURAN_ENABLED && (
                      <div className="z-row py-3">
                        <span className="text-[14px] text-ink">
                          Offline pack
                        </span>
                        <button
                          type="button"
                          onClick={() => setActiveTab('offline-quran')}
                          className="text-[13px] font-medium text-tint hover:underline cursor-pointer"
                        >
                          {offlineStorage
                            ? `${formatBytes(offlineStorage.totalOfflineQuranBytes)} saved`
                            : 'Manage Qur’an pack'}
                        </button>
                      </div>
                    )}

                    <div className="z-row py-3">
                      <span className="text-[14px] text-ink">
                        Sync across devices
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={Boolean(user)}
                        onClick={() => setShowAuth(true)}
                        className="z-tog cursor-pointer"
                      />
                    </div>

                    <div className="z-row py-3">
                      <span className="text-[14px] text-ink">
                        Export my data
                      </span>
                      <button
                        type="button"
                        onClick={handleExportData}
                        disabled={isExporting}
                        className="text-[13px] font-semibold text-tint hover:underline cursor-pointer"
                      >
                        {isExporting
                          ? 'Exporting…'
                          : `JSON (${storageStats.approxKb} KB)`}
                      </button>
                    </div>

                    <div className="z-row py-3">
                      <span className="text-[14px] text-ink">
                        Restore backup
                      </span>
                      <button
                        type="button"
                        onClick={() => importInputRef.current?.click()}
                        className="text-[13px] font-medium text-ink-2 hover:text-tint cursor-pointer"
                      >
                        Import JSON
                      </button>
                      <input
                        ref={importInputRef}
                        type="file"
                        accept=".json"
                        onChange={handleImportBackup}
                        className="hidden"
                      />
                    </div>
                  </div>

                  <div className="pt-2 flex flex-wrap gap-3 text-[12px]">
                    <button
                      type="button"
                      onClick={handleClearCache}
                      disabled={isClearingCache}
                      className="text-ink-3 hover:text-ink cursor-pointer"
                    >
                      {isClearingCache ? 'Clearing…' : 'Clear temporary cache'}
                    </button>
                    <button
                      type="button"
                      onClick={handleResetData}
                      className="text-danger hover:underline cursor-pointer"
                    >
                      Reset local data
                    </button>
                  </div>
                </section>
              )}

              {/* 5. Qur'an & Hifz Tile */}
              {activeTab !== 'offline-quran' && show('quran') && (
                <section
                  className="z-tile p-5 space-y-2"
                  aria-labelledby="quran-heading"
                >
                  <SettingsHead
                    id="quran-heading"
                    icon="book"
                    title="Qur’an and ḥifẓ"
                    description="Translation, reciter and how the reader behaves."
                    action={<Link href="/quran" className="no-underline">Open</Link>}
                  />

                  <div className="divide-y divide-line">
                    <div className="z-row py-3">
                      <label
                        htmlFor="reciter-select"
                        className="text-[14px] text-ink"
                      >
                        Default reciter
                      </label>
                      <select
                        id="reciter-select"
                        value={effectiveProfile.quranReciter || 'ar.alafasy'}
                        onChange={(e) =>
                          updateProfileField('quranReciter', e.target.value)
                        }
                        className="min-w-0 max-w-[55%] truncate bg-transparent text-right text-[13px] font-medium text-ink-2 outline-none cursor-pointer"
                      >
                        {RECITERS_LIST.map((r) => (
                          <option
                            key={r.id}
                            value={r.id}
                            className="bg-alt text-ink"
                          >
                            {r.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="z-row py-3">
                      <span className="text-[14px] text-ink">
                        Ḥifẓ blur veiling
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={effectiveProfile.hifzVeiling ?? false}
                        onClick={() =>
                          updateProfileField(
                            'hifzVeiling',
                            !(effectiveProfile.hifzVeiling ?? false),
                          )
                        }
                        className="z-tog cursor-pointer"
                      />
                    </div>

                    <div className="z-row py-3">
                      <span className="text-[14px] text-ink">
                        Word-by-word meanings
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={
                          effectiveProfile.wordByWordEnabled ?? true
                        }
                        onClick={() =>
                          updateProfileField(
                            'wordByWordEnabled',
                            !(effectiveProfile.wordByWordEnabled ?? true),
                          )
                        }
                        className="z-tog cursor-pointer"
                      />
                    </div>

                    <div className="z-row py-3">
                      <label
                        htmlFor="quran-goal-select"
                        className="text-[14px] text-ink"
                      >
                        Daily Qur’an target
                      </label>
                      <select
                        id="quran-goal-select"
                        value={effectiveProfile.dailyQuranGoal}
                        onChange={(e) =>
                          updateProfileField(
                            'dailyQuranGoal',
                            Number(e.target.value),
                          )
                        }
                        className="bg-transparent text-right text-[13px] font-medium text-ink-2 outline-none cursor-pointer"
                      >
                        {[5, 10, 20, 50, 100].map((v) => (
                          <option
                            key={v}
                            value={v}
                            className="bg-alt text-ink"
                          >
                            {v} āyāt
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </section>
              )}

              {/* 6. Account & Profile Tile */}
              {activeTab !== 'offline-quran' && show('profile') && (
                <section
                  className="z-tile p-5 space-y-4"
                  aria-labelledby="identity-heading"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 rounded-[14px] bg-tint text-on-tint flex items-center justify-center font-bold text-[18px] overflow-hidden shrink-0">
                        {effectiveProfile.avatarUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={effectiveProfile.avatarUrl}
                            alt="Avatar"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          initials
                        )}
                      </div>
                      <div>
                        <h2
                          id="identity-heading"
                          className="text-[18px] font-bold tracking-[-0.015em] text-ink"
                        >
                          {effectiveProfile.displayName || 'Your account'}
                        </h2>
                        <p className="text-[12px] text-ink-3">
                          {user ? user.email : 'Local-only mode'}
                        </p>
                      </div>
                    </div>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoFileChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="rounded-full border border-line bg-fill px-3 py-1.5 text-[12px] font-semibold text-ink hover:bg-tint-soft cursor-pointer"
                    >
                      Photo
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    <input
                      type="text"
                      value={effectiveProfile.displayName}
                      onChange={(e) =>
                        updateProfileField('displayName', e.target.value)
                      }
                      placeholder="Display name"
                      aria-label="Display name"
                      className="w-full rounded-[12px] border border-line bg-fill px-3.5 py-2 text-[14px] text-ink outline-none focus:border-tint"
                    />
                    <input
                      type="text"
                      value={effectiveProfile.niyyah}
                      onChange={(e) =>
                        updateProfileField('niyyah', e.target.value)
                      }
                      placeholder="Your personal niyyah"
                      aria-label="Personal niyyah"
                      className="w-full rounded-[12px] border border-line bg-fill px-3.5 py-2 text-[13px] text-ink outline-none focus:border-tint"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-line">
                    {user ? (
                      <>
                        <button
                          type="button"
                          onClick={() => void signOut()}
                          className="rounded-full border border-line px-4 py-1.5 text-[12px] font-semibold text-ink cursor-pointer"
                        >
                          Sign out
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowDeleteConfirm(true)}
                          className="text-[12px] font-semibold text-danger hover:underline cursor-pointer"
                        >
                          Delete account
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setShowAuth(true)}
                        className="rounded-full bg-tint px-4 py-2 text-[13px] font-bold text-on-tint hover:bg-tint cursor-pointer"
                      >
                        Sign in to sync
                      </button>
                    )}
                  </div>
                </section>
              )}

              {/* 7. About Dhikrly Tile (shown on About tab or bottom of All) */}
              {activeTab !== 'offline-quran' &&
                (activeTab === 'about' || activeTab === 'all') && (
                  <section
                    className={`z-tile p-5 space-y-2 ${activeTab === 'all' ? 'md:col-span-2' : ''}`}
                    aria-labelledby="about-dhikrly-heading"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0 basis-full sm:basis-0 sm:flex-1">
                        <SettingsHead
                          id="about-dhikrly-heading"
                          icon="leaf"
                          title="About Dhikrly"
                          description="Free, private and without ads. Kept running by people who give."
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowProModal(true)}
                        className="z-pill z-pill-primary cursor-pointer"
                      >
                        We work on donations
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-3 border-t border-line text-[13px]">
                      <Link href="/download" className="z-chip no-underline">
                        Install app
                      </Link>
                      <Link href="/about" className="z-chip no-underline">
                        About
                      </Link>
                      <Link href="/tech" className="z-chip no-underline">
                        Under the hood
                      </Link>
                      <Link href="/privacy" className="z-chip no-underline">
                        Privacy
                      </Link>
                      <Link href="/contact" className="z-chip no-underline">
                        Contact
                      </Link>
                    </div>
                  </section>
                )}
            </div>
          </div>
        </main>
      </AppShell>

      {showDeleteConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-account-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55"
        >
          <div className="w-full max-w-md rounded-[22px] border border-line bg-alt p-6 shadow-dialog text-ink space-y-4">
            <h3
              id="delete-account-title"
              className="font-sans text-lg font-bold text-danger"
            >
              Delete account and cloud data
            </h3>
            <p className="text-[13px] text-ink-2 leading-relaxed">
              Permanently delete your account (<strong>{user?.email}</strong>)
              and all synced records. This cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isDeletingAccount}
                onClick={() => setShowDeleteConfirm(false)}
                className="rounded-full border border-line px-4 py-2 text-[13px] font-semibold text-ink cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeletingAccount}
                onClick={handleDeleteAccount}
                className="rounded-full bg-danger px-4 py-2 text-[13px] font-bold text-on-tint cursor-pointer disabled:opacity-50"
              >
                {isDeletingAccount ? 'Deleting…' : 'Delete permanently'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showAuth && <AuthModal dark={dark} onClose={() => setShowAuth(false)} />}
      {showNotifications && (
        <NotificationSettings
          dark={dark}
          userId={user?.id ?? null}
          onClose={() => setShowNotifications(false)}
        />
      )}
      {showProModal && (
        <DhikrlyProModal dark={dark} onClose={() => setShowProModal(false)} />
      )}
      {OFFLINE_QURAN_ENABLED && (
        <QuranOfflineModal
          isOpen={offlineModalOpen}
          onClose={handleCloseOfflineModal}
          currentReciterId={
            effectiveProfile.quranReciter ||
            quranSettings.reciter ||
            'ar.alafasy'
          }
          currentTranslationId={
            effectiveProfile.quranTranslation ||
            quranSettings.translation ||
            'en.sahih'
          }
          reciters={DEFAULT_RECITERS}
        />
      )}
    </div>
  );
}

function loadReminderSummary() {
  const settings = load(NOTIFICATION_KEY, {
    morningEnabled: false,
    eveningEnabled: false,
  });
  if (settings.morningEnabled && settings.eveningEnabled)
    return 'Morning & evening active';
  if (settings.morningEnabled) return 'Morning active';
  if (settings.eveningEnabled) return 'Evening active';
  return 'Reminders off';
}

/** A tiny drawing of a screen in each theme, for the theme picker. */
function ThemeThumb({ mode }: { mode: 'glaze' | 'night' | 'system' }) {
  const light = { bg: '#ffffff', card: '#f4f5f8', ink: '#121a2b', line: '#e6e8ee', tint: '#2b3fd6' };
  const dark = { bg: '#0e1116', card: '#171b22', ink: '#eef0f5', line: '#252a33', tint: '#8291ff' };
  const screen = (c: typeof light) => (
    <span className="absolute inset-0 flex flex-col gap-[7%] p-[12%]" style={{ background: c.bg }}>
      <span className="block h-[7%] w-[55%] rounded-full" style={{ background: c.ink }} />
      <span className="block flex-[0_0_32%] rounded-[8px] p-[9%]" style={{ background: c.card }}>
        <span className="block h-[34%] w-[60%] rounded-full" style={{ background: c.tint }} />
      </span>
      {[0, 1, 2].map((i) => (
        <span key={i} className="block h-[5%] w-full rounded-full" style={{ background: c.line }} />
      ))}
    </span>
  );
  if (mode === 'system') {
    return (
      <>
        {screen(light)}
        <span className="absolute inset-0" style={{ clipPath: 'polygon(100% 0, 100% 100%, 0 100%)' }}>
          {screen(dark)}
        </span>
      </>
    );
  }
  return screen(mode === 'night' ? dark : light);
}
