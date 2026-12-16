'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BellRing,
  BookOpen,
  Calendar,
  Camera,
  Check,
  Clock3,
  Download,
  HardDrive,
  Heart,
  Link as LinkIcon,
  MapPin,
  Palette,
  RefreshCw,
  ShieldCheck,
  Sliders,
  Smartphone,
  Trash2,
  Upload,
  UserRound,
  Volume2,
} from 'lucide-react';
import { InlayFlower } from '@/components/parchinkari/Ornaments';
import { VineDivider } from '@/components/parchinkari/VineDivider';
import {
  CheckOutlineIcon,
  CloseOutlineIcon,
  MoonOutlineIcon,
  SunOutlineIcon,
} from '@/components/parchinkari/Icons';
import AppShell from '@/components/AppShell';
import AuthModal from '@/components/AuthModal';
import NotificationSettings from '@/components/NotificationSettings';
import DhikrlyProModal from '@/components/DhikrlyProModal';
import QuranOfflineModal from '@/components/QuranOfflineModal';
import OfflineQuranManager from '@/components/offline/OfflineQuranManager';
import {
  formatBytes,
  offlineDownloadManager,
  type StorageInspectorSnapshot,
} from '@/lib/offline';
import { useAuth } from '@/hooks/useAuth';
import { DEFAULT_SALAH_SETTINGS, getSalahSettings, saveSalahSettings } from '@/lib/salahStorage';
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
import {
  DEFAULT_ACCENT,
  type AccentColorKey,
} from '@/lib/theme';
import { supabase } from '@/lib/supabase';
import type { SalahSettings } from '@/types/salah';
import { getVoiceGender, setVoiceGender, type VoiceGender } from '@/lib/duaAudio';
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
  // Quran reader & recitation features
  quranReciter?: string;
  quranScript?: 'uthmani' | 'indopak';
  arabicFontSize?: number;
  quranTranslation?: string;
  hifzVeiling?: boolean;
  audioRepeatCount?: number;
  wordByWordEnabled?: boolean;
  autoScrollReader?: boolean;
  // Prayer & Adhan features
  adhanTone?: string;
  prePrayerAlertMinutes?: number;
  makroohWarningEnabled?: boolean;
  tahajjudDivision?: 'last_third' | 'middle_night';
  // Dhikr & Sensory features
  hapticEnabled?: boolean;
  hapticIntensity?: 'soft' | 'crisp' | 'deep';
  fullScreenTap?: boolean;
  wakeLockEnabled?: boolean;
  autoAdvance?: boolean;
  beadSoundTone?: 'wood' | 'stone' | 'digital' | 'mute';
  // Notifications & Privacy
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

const NIYYAH_SUGGESTIONS = [
  'Seeking consistency in my 5 daily prayers on time.',
  'Reciting and reflecting upon the Holy Qur’an every single day.',
  'Reviving authentic morning and evening adhkār.',
  'Nourishing my heart with continuous gratitude, dhikr and repentance.',
];

const DHIKR_GOAL_OPTIONS = [33, 100, 300, 500, 1000, 2500];
const QURAN_GOAL_OPTIONS = [5, 10, 20, 50, 100];

const RECITERS_LIST = [
  {
    id: 'ar.alafasy',
    name: 'Mishary Rashid Alafasy',
    origin: 'Kuwait',
    style: 'Melodic & Clear',
  },
  {
    id: 'ar.abdurrahmaansudais',
    name: 'Abdurrahmaan As-Sudais',
    origin: 'Makkah Al-Mukarramah',
    style: 'Swift & Reverent',
  },
  {
    id: 'ar.husary',
    name: 'Mahmoud Khalil Al-Husary',
    origin: 'Egypt',
    style: 'Strict Tajwīd Murattal',
  },
  {
    id: 'ar.minshawi',
    name: 'Muhammad Siddiq Al-Minshawi',
    origin: 'Egypt',
    style: 'Soulful & Classical',
  },
  {
    id: 'ar.abdulbasitmurattal',
    name: 'Abdul Basit ‘Abdus-Samad',
    origin: 'Egypt',
    style: 'Majestic & Resonant',
  },
  {
    id: 'ar.mahermuaiqly',
    name: 'Maher Al Muaiqly',
    origin: 'Madinah Al-Munawwarah',
    style: 'Emotional & Moving',
  },
];

const ARABIC_FONT_SIZES = [
  { label: 'Standard', size: 28 },
  { label: 'Balanced', size: 32 },
  { label: 'Large', size: 38 },
  { label: 'Magnified', size: 44 },
];

export type SettingsTab =
  | 'all'
  | 'theme'
  | 'profile'
  | 'quran'
  | 'offline-quran'
  | 'prayer'
  | 'sensory'
  | 'goals'
  | 'data';

const OFFLINE_QURAN_ENABLED = isOfflineQuranEnabled();

const TABS: { id: SettingsTab; label: string; icon: typeof UserRound }[] = [
  { id: 'all', label: 'All Settings', icon: Sliders },
  { id: 'theme', label: 'Surface & Theme', icon: Palette },
  { id: 'profile', label: 'Identity & Photo', icon: UserRound },
  { id: 'quran', label: 'Qur’an & Hifz', icon: BookOpen },
  ...(OFFLINE_QURAN_ENABLED
    ? [{ id: 'offline-quran' as const, label: 'Offline Qur’an', icon: HardDrive }]
    : []),
  { id: 'prayer', label: 'Prayer & Adhān', icon: Clock3 },
  { id: 'sensory', label: 'Dhikr & Sensory', icon: Volume2 },
  { id: 'goals', label: 'Worship Goals', icon: Heart },
  { id: 'data', label: 'Data & Storage', icon: Download },
];

export interface SettingsClientProps {
  initialTab?: SettingsTab;
}

export default function SettingsClient({ initialTab = 'all' }: SettingsClientProps) {
  const [mounted, setMounted] = useState(false);
  const isLoaded = useRef(false);

  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab);
  const activeTabRef = useRef<SettingsTab>(initialTab);
  const [dark, setDark] = useState<boolean>(false);
  const [sound, setSound] = useState<boolean>(true);
  const [, setVoiceGenderState] = useState<VoiceGender>('male');
  const [salahSettings, setSalahSettings] = useState<SalahSettings>(DEFAULT_SALAH_SETTINGS);
  const [quranSettings, setQuranSettings] = useState<QuranSettings>(DEFAULT_QURAN_SETTINGS);
  const [profile, setProfile] = useState<UserProfileSettings>(DEFAULT_PROFILE);

  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isLocating, setIsLocating] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isClearingCache, setIsClearingCache] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProModal, setShowProModal] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [customUrlInput, setCustomUrlInput] = useState('');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [offlineModalOpen, setOfflineModalOpen] = useState(false);
  const [offlineStorage, setOfflineStorage] = useState<StorageInspectorSnapshot | null>(null);

  useEffect(() => {
    activeTabRef.current = activeTab;
    if (!OFFLINE_QURAN_ENABLED || activeTab === 'offline-quran') return;
    if (activeTab === 'all' || activeTab === 'data') {
      void offlineDownloadManager.getSnapshot({ authoritative: false }).then((snap) => {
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

  const handleCloseOfflineModal = useCallback(() => {
    setOfflineModalOpen(false);
  }, []);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  const { user, loading, signOut } = useAuth();

  // Load initial settings on mount
  useEffect(() => {
    const existing = load<{ dark: boolean; sound?: boolean; haptic?: boolean }>(SETTINGS_KEY, {
      dark: false,
      sound: true,
      haptic: true,
    });
    const savedQuran = load<QuranSettings>(QURAN_SETTINGS_KEY, DEFAULT_QURAN_SETTINGS);
    const savedProfile = load<UserProfileSettings>(PROFILE_KEY, DEFAULT_PROFILE);

    let urlTab: SettingsTab | null = null;
    try {
      const tabParam = new URLSearchParams(window.location.search).get('tab');
      if (tabParam && TABS.some((t) => t.id === tabParam)) {
        urlTab = tabParam as SettingsTab;
      }
    } catch {
      // ignore query param error
    }

    document.documentElement.classList.toggle('dark', existing.dark);
    document.documentElement.dataset.theme = existing.dark ? 'onyx' : 'marble';

    queueMicrotask(() => {
      setMounted(true);
      if (urlTab) {
        setActiveTab((curr) => (curr === urlTab ? curr : urlTab));
      }
      setDark(existing.dark);
      setSound(existing.sound ?? true);
      setVoiceGenderState(getVoiceGender());
      setSalahSettings(getSalahSettings());
      setQuranSettings(savedQuran);
      setProfile(savedProfile);
      isLoaded.current = true;
    });
  }, []);

  // Update theme & sound in storage
  useEffect(() => {
    if (!isLoaded.current) return;
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.dataset.theme = dark ? 'onyx' : 'marble';
    const existing = load<{ dark: boolean; sound?: boolean; haptic?: boolean }>(SETTINGS_KEY, {
      dark,
      sound: true,
      haptic: true,
    });
    save(SETTINGS_KEY, { ...existing, dark, sound });
  }, [dark, sound]);

  // Sync with user metadata from Supabase
  useEffect(() => {
    if (user?.user_metadata) {
      const meta = user.user_metadata;
      queueMicrotask(() => {
        setProfile((prev) => {
          const detectedAvatar =
            prev.avatarUrl ||
            (typeof meta.avatar_url === 'string' && meta.avatar_url ? meta.avatar_url : undefined) ||
            (typeof meta.picture === 'string' && meta.picture ? meta.picture : undefined);

          return {
            ...prev,
            displayName: prev.displayName || meta.full_name || meta.name || '',
            avatarUrl: detectedAvatar,
            accentColor: (meta.accent_color as AccentColorKey) || prev.accentColor || DEFAULT_ACCENT,
            niyyah: meta.niyyah || prev.niyyah,
            madhhab: meta.madhhab || prev.madhhab,
            city: meta.city || prev.city,
            country: meta.country || prev.country,
            hijriOffset: meta.hijri_offset ?? prev.hijriOffset,
            dailyDhikrGoal: meta.daily_dhikr_goal ?? prev.dailyDhikrGoal,
            dailyQuranGoal: meta.daily_quran_goal ?? prev.dailyQuranGoal,
            clockFormat: meta.clock_format || prev.clockFormat,
            quranReciter: meta.quran_reciter || prev.quranReciter,
            arabicFontSize: meta.arabic_font_size || prev.arabicFontSize,
          };
        });
      });
    }
  }, [user]);

  // Keyboard shortcut: Cmd+S / Ctrl+S to save
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void handleProfileSave();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [profile, salahSettings, quranSettings, user]);

  const updateProfileField = <K extends keyof UserProfileSettings>(
    field: K,
    val: UserProfileSettings[K]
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

    // Auto-sync Madhhab to Asr calculation
    if (field === 'madhhab') {
      const asr: 'Standard' | 'Hanafi' = val === 'Hanafi' ? 'Hanafi' : 'Standard';
      setSalahSettings((prev) => {
        const next: SalahSettings = { ...prev, asrMethod: asr };
        saveSalahSettings(next);
        return next;
      });
    }

    // Auto-sync reciter and font size to Quran settings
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

  const handleAccentChange = (accent: AccentColorKey) => {
    updateProfileField('accentColor', accent);
  };

  const handleProfileSave = async () => {
    setIsSaving(true);
    setStatusMessage('');
    setErrorMessage('');
    try {
      save(PROFILE_KEY, profile);
      saveSalahSettings(salahSettings);
      save(QURAN_SETTINGS_KEY, quranSettings);

      if (user) {
        const { error } = await supabase.auth.updateUser({
          data: {
            avatar_url: profile.avatarUrl || null,
            full_name: profile.displayName.trim(),
            accent_color: profile.accentColor,
            niyyah: profile.niyyah.trim(),
            madhhab: profile.madhhab,
            city: profile.city.trim(),
            country: profile.country.trim(),
            hijri_offset: profile.hijriOffset,
            daily_dhikr_goal: profile.dailyDhikrGoal,
            daily_quran_goal: profile.dailyQuranGoal,
            clock_format: profile.clockFormat,
            quran_reciter: profile.quranReciter,
            arabic_font_size: profile.arabicFontSize,
            haptic_enabled: profile.hapticEnabled,
          },
        });

        if (error) {
          setErrorMessage(error.message);
          return;
        }
      }

      // Notify other components (e.g. UserMenu)
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('dhikrly:profile-updated'));
      }

      setHasUnsavedChanges(false);
      setStatusMessage('All settings saved successfully across device and cloud!');
      setTimeout(() => setStatusMessage(''), 3500);
    } finally {
      setIsSaving(false);
    }
  };

  // Upload Photo handler with instant client-side canvas compression to ~256x256 WebP/JPEG (<35KB)
  const handlePhotoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMessage('Please select a valid image file (PNG, JPG, or WebP).');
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

        if (width > height) {
          if (width > maxDim) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          }
        } else {
          if (height > maxDim) {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
          updateProfileField('avatarUrl', dataUrl);
          setStatusMessage('Profile photo updated successfully!');
          setTimeout(() => setStatusMessage(''), 3000);
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  // Apply photo URL
  const handleApplyUrl = () => {
    if (!customUrlInput.trim()) return;
    updateProfileField('avatarUrl', customUrlInput.trim());
    setCustomUrlInput('');
    setShowUrlInput(false);
    setStatusMessage('Custom photo URL applied!');
    setTimeout(() => setStatusMessage(''), 3000);
  };

  // Restore OAuth photo from Google
  const handleRestoreOAuthPhoto = () => {
    const oauthUrl =
      (typeof user?.user_metadata?.avatar_url === 'string' && user.user_metadata.avatar_url) ||
      (typeof user?.user_metadata?.picture === 'string' && user.user_metadata.picture) ||
      null;

    if (oauthUrl) {
      updateProfileField('avatarUrl', oauthUrl);
      setStatusMessage('Restored profile photo from account provider!');
      setTimeout(() => setStatusMessage(''), 3000);
    } else {
      setErrorMessage('No provider avatar photo found in your signed-in account.');
      setTimeout(() => setErrorMessage(''), 3500);
    }
  };

  // Remove Photo
  const handleRemovePhoto = () => {
    updateProfileField('avatarUrl', undefined);
    setStatusMessage('Profile photo removed. Monogram initials active.');
    setTimeout(() => setStatusMessage(''), 3000);
  };

  // Location Auto-detection via Nominatim OpenStreetMap
  const handleDetectLocation = () => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      setErrorMessage('Geolocation is not supported by your browser.');
      return;
    }

    setIsLocating(true);
    setErrorMessage('');

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=10`
          );
          if (res.ok) {
            const data = await res.json();
            const cityName =
              data.address?.city ||
              data.address?.town ||
              data.address?.municipality ||
              data.address?.county ||
              'Current Location';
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

            setStatusMessage(`Location updated to ${cityName}, ${countryName}`);
            setTimeout(() => setStatusMessage(''), 3000);
          }
        } catch {
          updateProfileField('city', `${latitude.toFixed(2)}°, ${longitude.toFixed(2)}°`);
        } finally {
          setIsLocating(false);
        }
      },
      (err) => {
        setIsLocating(false);
        setErrorMessage(`Could not retrieve location: ${err.message}`);
      },
      { timeout: 10000 }
    );
  };

  // Compute initials for clean modern monogram
  const initials = useMemo(() => {
    if (profile.displayName.trim()) {
      const parts = profile.displayName.trim().split(/\s+/);
      if (parts.length >= 2) {
        return (parts[0][0] + parts[1][0]).toUpperCase();
      }
      return parts[0].slice(0, 2).toUpperCase();
    }
    if (user?.email) {
      return user.email.slice(0, 2).toUpperCase();
    }
    return 'DH';
  }, [profile.displayName, user?.email]);

  // Storage Diagnostics & Statistics
  const storageStats = useMemo(() => {
    if (!mounted || typeof window === 'undefined') {
      return { totalDuas: 0, streakDays: 0, bookmarks: 0, salahLogs: 0, approxKb: 0 };
    }
    try {
      const checked = load<Record<string, Record<string, boolean>>>(STORAGE_KEY, {});
      const totalCheckedCount = Object.values(checked).reduce(
        (acc, day) => acc + Object.keys(day).length,
        0
      );
      const streaks = load<Record<string, unknown>>(STREAK_KEY, {});
      const streakDays = Object.keys(streaks).length;
      const bookmarks = load<unknown[]>(QURAN_BOOKMARKS_KEY, []);
      const salahLogs = Object.keys(load<Record<string, unknown>>('salah_log_v1', {})).length;

      let totalBytes = 0;
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k) {
          totalBytes += (localStorage.getItem(k) || '').length * 2;
        }
      }
      return {
        totalDuas: totalCheckedCount,
        streakDays,
        bookmarks: Array.isArray(bookmarks) ? bookmarks.length : 0,
        salahLogs,
        approxKb: Math.max(1, Math.round(totalBytes / 1024)),
      };
    } catch {
      return { totalDuas: 0, streakDays: 0, bookmarks: 0, salahLogs: 0, approxKb: 0 };
    }
  }, [mounted, profile]);

  // Calculate formatted Hijri date preview with day offset
  const adjustedHijriDate = useMemo(() => {
    try {
      const d = new Date();
      d.setDate(d.getDate() + (profile.hijriOffset || 0));
      return new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(d);
    } catch {
      return 'Calculation unavailable';
    }
  }, [profile.hijriOffset]);

  // Export full JSON backup
  const handleExportData = () => {
    setIsExporting(true);
    try {
      const backup = {
        app: 'Dhikrly',
        version: '2.4.5',
        exportedAt: new Date().toISOString(),
        profile,
        adhkarChecked: load(STORAGE_KEY, null),
        streaks: load(STREAK_KEY, null),
        salahLogs: load('salah_log_v1', null),
        salahSettings: load('salah_settings_v1', null),
        customDuas: load(CUSTOM_DUAS_KEY, null),
        quranSettings: load(QURAN_SETTINGS_KEY, null),
        quranProgress: load(QURAN_PROGRESS_KEY, null),
        quranBookmarks: load(QURAN_BOOKMARKS_KEY, null),
        quranTracker: load(QURAN_TRACKER_STORAGE_KEY, null),
        qadaMissedPrayers: load(QADA_STORAGE_KEY, null) ?? load('dhikrly_qada_v1', null),
        zakatHistory: load('dhikrly_zakat_v1', null),
        dailyTodos: load(DAILY_TODOS_STORAGE_KEY, null),
        tasbeehLifetime: load('dhikrly_tasbeeh_lifetime_v1', null),
        proStatus: load(PRO_STORAGE_KEY, null),
        notifications: load(NOTIFICATION_KEY, null),
      };

      const jsonStr = JSON.stringify(backup, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `dhikrly-backup-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);

      setStatusMessage('Complete spiritual data backup generated and downloaded!');
      setTimeout(() => setStatusMessage(''), 3000);
    } catch {
      setErrorMessage('Could not generate data backup.');
    } finally {
      setIsExporting(false);
    }
  };

  // Import and Restore Backup (JSON)
  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const content = ev.target?.result as string;
        const parsed = JSON.parse(content);

        if (!parsed || typeof parsed !== 'object') {
          throw new Error('Invalid JSON file format.');
        }

        if (!parsed.app && !parsed.profile && !parsed.salahSettings && !parsed.adhkarChecked) {
          throw new Error('This file does not appear to be an authentic Dhikrly backup.');
        }

        const confirmRestore = window.confirm(
          'Restore spiritual data from backup? Existing local data will be replaced with the contents of this backup.'
        );

        if (!confirmRestore) return;

        if (parsed.profile) {
          save(PROFILE_KEY, parsed.profile);
          setProfile(parsed.profile);
          if (parsed.profile.accentColor) {
            handleAccentChange(parsed.profile.accentColor);
          }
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
        if (parsed.quranProgress) save(QURAN_PROGRESS_KEY, parsed.quranProgress);
        if (parsed.quranBookmarks) save(QURAN_BOOKMARKS_KEY, parsed.quranBookmarks);
        if (parsed.quranTracker) save(QURAN_TRACKER_STORAGE_KEY, parsed.quranTracker);
        if (parsed.qadaMissedPrayers) {
          save(QADA_STORAGE_KEY, parsed.qadaMissedPrayers);
          save('dhikrly_qada_v1', parsed.qadaMissedPrayers);
        }
        if (parsed.zakatHistory) save('dhikrly_zakat_v1', parsed.zakatHistory);
        if (parsed.dailyTodos) save(DAILY_TODOS_STORAGE_KEY, parsed.dailyTodos);
        if (parsed.tasbeehLifetime) save('dhikrly_tasbeeh_lifetime_v1', parsed.tasbeehLifetime);
        if (parsed.proStatus) save(PRO_STORAGE_KEY, parsed.proStatus);
        if (parsed.notifications) save(NOTIFICATION_KEY, parsed.notifications);

        setStatusMessage('Spiritual data backup successfully restored! All records active.');
        setTimeout(() => setStatusMessage(''), 4500);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Invalid backup file';
        setErrorMessage(`Failed to restore backup: ${msg}`);
      }
    };
    reader.readAsText(file);
    if (importInputRef.current) importInputRef.current.value = '';
  };

  // Clear cache
  const handleClearCache = () => {
    if (
      !window.confirm(
        'Clear cached app assets and offline data? Your saved bookmarks, streaks and settings are completely preserved.'
      )
    ) {
      return;
    }
    setIsClearingCache(true);
    try {
      if ('caches' in window) {
        caches.keys().then((names) => {
          names.forEach((name) => {
            if (name !== 'dhikrly-quran-audio-v2' && name !== 'dhikrly-quran-audio-v1') {
              caches.delete(name);
            }
          });
        });
      }
      setStatusMessage('Cache cleared successfully!');
      setTimeout(() => setStatusMessage(''), 3000);
    } catch {
      setErrorMessage('Failed to clear cache.');
    } finally {
      setIsClearingCache(false);
    }
  };

  // Delete User Account and Cloud Data (GDPR & App Store compliance)
  const handleDeleteAccount = async () => {
    setIsDeletingAccount(true);
    setErrorMessage('');
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error('No active session found. Please sign in again before deleting.');
      }
      const res = await fetch('/api/auth/delete-account', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Failed to delete account on server');
      }
      await signOut();
      setShowDeleteConfirm(false);
      setStatusMessage('Your account and all synced cloud records have been permanently deleted.');
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not delete account.');
    } finally {
      setIsDeletingAccount(false);
    }
  };

  // Safe Factory Reset
  const handleResetData = () => {
    if (
      !window.confirm(
        'WARNING: Are you sure you wish to reset all local Dhikrly data on this device? This will erase local history, checked adhkār, streaks, and preferences.'
      )
    ) {
      return;
    }
    if (
      !window.confirm(
        'FINAL CONFIRMATION: This action cannot be reversed unless you have a JSON backup file. Proceed?'
      )
    ) {
      return;
    }

    try {
      const keysToClear = [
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
      keysToClear.forEach((k) => localStorage.removeItem(k));
      setProfile(DEFAULT_PROFILE);
      setSalahSettings(DEFAULT_SALAH_SETTINGS);
      setStatusMessage('All local data cleared. Refreshing in a moment…');
      setTimeout(() => {
        window.location.reload();
      }, 1200);
    } catch {
      setErrorMessage('Failed to reset data.');
    }
  };

  const cardClass = 'pk-frame p-5 sm:p-7';
  const fieldClass = 'pk-field__input min-h-11 w-full text-sm text-ink';

  const hasPhoto = Boolean(profile.avatarUrl);

  const shouldShowSection = (tab: SettingsTab) => activeTab === 'all' || activeTab === tab;

  return (
    <div className="min-h-dvh text-ink">
      <AppShell active="settings" dark={dark} onToggleDark={() => setDark((value) => !value)}>
        <div className="mx-auto w-[min(calc(100%-2rem),68rem)] py-6 sm:py-8 space-y-6">
          {/* Header Title */}
          <header className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-line">
            <div>
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3 mb-2">
                <InlayFlower tone="carnelian" size={14} />
                <span>Preferences &amp; Calibration</span>
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
                Profile &amp; Settings
              </h1>
              <p className="mt-1.5 text-sm text-ink-2 max-w-2xl">
                Surface theme, identity, Qur’an reader scale, prayer calculation, haptics, and offline storage.
              </p>
            </div>

            {/* Quick Dark Mode & Save Action */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void handleProfileSave()}
                disabled={isSaving}
                className={`hidden sm:inline-flex pk-btn ${
                  hasUnsavedChanges ? 'pk-btn--primary' : 'pk-btn--outline'
                }`}
                title="Save preferences"
              >
                {isSaving ? (
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CheckOutlineIcon className="h-3.5 w-3.5" />
                )}
                <span>{isSaving ? 'Saving…' : hasUnsavedChanges ? 'Save Changes' : 'Saved'}</span>
              </button>

              <button
                type="button"
                onClick={() => setDark((v) => !v)}
                className="pk-btn pk-btn--outline"
                title="Toggle Marble / Onyx theme"
              >
                {dark ? <MoonOutlineIcon className="h-4 w-4" /> : <SunOutlineIcon className="h-4 w-4" />}
                <span>{dark ? 'Onyx (Dark)' : 'Marble (Light)'}</span>
              </button>
            </div>
          </header>

          {/* Alert Status Banners */}
          {statusMessage && (
            <div className="flex items-center gap-3 border border-lapis bg-bg-raised px-4 py-3 text-xs font-medium text-ink">
              <CheckOutlineIcon className="h-4 w-4 shrink-0 text-malachite" />
              <span>{statusMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div className="flex items-center gap-3 border border-carnelian bg-bg-raised px-4 py-3 text-xs font-medium text-carnelian">
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Account & Profile Hero Banner */}
          <section className={`${cardClass} overflow-hidden relative`} aria-labelledby="profile-title">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-center gap-4 sm:gap-6">
                {/* Avatar Display (Real Photo or Monogram Initials) */}
                <div className="relative shrink-0">
                  <div className="h-20 w-20 sm:h-24 sm:w-24 overflow-hidden border border-line-strong bg-bg-sunken flex items-center justify-center">
                    {hasPhoto ? (
                      <img
                        src={profile.avatarUrl}
                        alt="Profile photo"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                          const fallback = e.currentTarget.parentElement?.querySelector(
                            '.avatar-initials-fallback'
                          ) as HTMLElement | null;
                          if (fallback) fallback.style.display = 'flex';
                        }}
                      />
                    ) : null}
                    <div
                      className={`avatar-initials-fallback h-full w-full items-center justify-center font-display text-2xl sm:text-3xl font-semibold text-lapis ${
                        hasPhoto ? 'hidden' : 'flex'
                      }`}
                    >
                      {initials}
                    </div>
                  </div>

                  {/* Photo quick edit badge */}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    title="Change profile photo"
                    className="absolute -bottom-1 -right-1 grid h-8 w-8 place-items-center bg-lapis text-bg-raised border border-bg cursor-pointer hover:bg-lapis/90 transition-colors"
                  >
                    <Camera className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Profile Identity Details */}
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="pk-badge pk-badge--lapis">
                      <ShieldCheck className="h-3 w-3" />
                      {user ? 'Cloud Synced' : 'Local Only'}
                    </span>
                    <span className="pk-badge">
                      {dark ? 'Onyx Surface' : 'Marble Surface'}
                    </span>
                  </div>

                  <h2 id="profile-title" className="font-display text-2xl font-semibold text-ink truncate">
                    {profile.displayName || (loading ? 'Loading…' : user?.email ?? 'Pilgrim of Dhikrly')}
                  </h2>

                  <p className="font-display italic text-sm text-ink-2 line-clamp-1">
                    {profile.niyyah
                      ? `“${profile.niyyah}”`
                      : user?.email || 'Your spiritual records are preserved privately on this device.'}
                  </p>

                  <div className="flex items-center gap-2 pt-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3">
                    <MapPin className="h-3 w-3" />
                    <span>
                      {profile.city && profile.country
                        ? `${profile.city}, ${profile.country}`
                        : profile.city || profile.country || 'Location uncalibrated'}
                    </span>
                    <span>·</span>
                    <span>{profile.madhhab} Tradition</span>
                  </div>
                </div>
              </div>

              {/* Account Sign In / Sign Out & Delete Button */}
              <div className="flex flex-wrap items-center gap-2 self-start md:self-center">
                {user ? (
                  <>
                    <button
                      type="button"
                      onClick={() => void signOut()}
                      className="pk-btn pk-btn--outline"
                    >
                      Sign out
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowDeleteConfirm(true)}
                      className="pk-btn pk-btn--outline text-carnelian border-carnelian"
                      title="Permanently delete your account and all synced data"
                    >
                      Delete Account
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowAuth(true)}
                    className="pk-btn pk-btn--primary"
                  >
                    Sign In / Sync Cloud
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowProModal(true)}
                  className="pk-btn pk-btn--outline"
                >
                  Support &amp; Donations
                </button>
              </div>
            </div>
          </section>

          {/* Category Tabs Navigation */}
          <nav className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-line scrollbar-none" aria-label="Settings Categories">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex min-h-11 items-center gap-2 px-3.5 py-2 text-xs font-medium border transition-colors shrink-0 cursor-pointer ${
                    isActive
                      ? 'border-carnelian bg-carnelian text-bg-raised'
                      : 'border-line bg-bg-raised text-ink-2 hover:border-line-strong hover:text-ink'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Main Settings Sections */}
          <div className="space-y-6">
            {/* Section: Parchinkari Surface & Inlay Theme */}
            {shouldShowSection('theme') && (
              <section className={cardClass} aria-labelledby="accent-heading">
                <div className="flex items-center gap-3 pb-4 border-b border-line">
                  <span className="grid h-10 w-10 shrink-0 place-items-center border border-line bg-bg-sunken text-lapis">
                    <Palette className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 id="accent-heading" className="font-display text-lg font-semibold text-ink">
                      Parchinkari Stone &amp; Surface Theme
                    </h2>
                    <p className="text-xs text-ink-2">
                      Switch between sunlit Makrana Marble (light) and carved Onyx (dark) stone surfaces.
                    </p>
                  </div>
                </div>

                <div className="mt-5 space-y-5">
                  <div>
                    <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3 mb-2.5">
                      Stone Surface
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setDark(false)}
                        className={`flex items-center justify-between gap-3 border p-4 text-left transition-colors cursor-pointer min-h-14 ${
                          !dark
                            ? 'border-lapis bg-bg-sunken'
                            : 'border-line bg-bg-raised hover:border-line-strong'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="grid h-8 w-8 place-items-center border border-[#d6d3cb] bg-[#f4f4f1] text-[#222220]">
                            <SunOutlineIcon className="h-4 w-4" />
                          </span>
                          <div>
                            <div className="text-sm font-medium text-ink">Marble (Daylight)</div>
                            <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3">
                              #f4f4f1 ground · hairline borders
                            </div>
                          </div>
                        </div>
                        {!dark && <CheckOutlineIcon className="h-4 w-4 text-lapis" />}
                      </button>

                      <button
                        type="button"
                        onClick={() => setDark(true)}
                        className={`flex items-center justify-between gap-3 border p-4 text-left transition-colors cursor-pointer min-h-14 ${
                          dark
                            ? 'border-lapis bg-bg-sunken'
                            : 'border-line bg-bg-raised hover:border-line-strong'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="grid h-8 w-8 place-items-center border border-[#3a3833] bg-[#1d1c1a] text-[#edece6]">
                            <MoonOutlineIcon className="h-4 w-4" />
                          </span>
                          <div>
                            <div className="text-sm font-medium text-ink">Onyx (Night Watch)</div>
                            <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3">
                              #1d1c1a ground · warm stone ink
                            </div>
                          </div>
                        </div>
                        {dark && <CheckOutlineIcon className="h-4 w-4 text-lapis" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3 mb-2.5">
                      Mineral Inlay Palette
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {[
                        { name: 'Lapis Lazuli', role: 'Primary Action', swatch: 'bg-lapis' },
                        { name: 'Carnelian', role: 'Active & Current', swatch: 'bg-carnelian' },
                        { name: 'Malachite', role: 'Prayed & Complete', swatch: 'bg-malachite' },
                        { name: 'Jasper', role: 'Floral Core', swatch: 'bg-jasper' },
                      ].map((stone) => (
                        <div key={stone.name} className="border border-line bg-bg-sunken p-3 flex items-center gap-2.5">
                          <span className={`h-4 w-4 shrink-0 ${stone.swatch}`} />
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-ink truncate">{stone.name}</div>
                            <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-3 truncate">
                              {stone.role}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="border border-line bg-bg-sunken p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1.5 shrink-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src="/assets/wallpapers/marble/desktop/dhikrly-parchinkari-marble-desktop-1080p-1920x1080.png"
                          alt="Makrana Marble wallpaper"
                          className="h-10 w-16 object-cover border border-line"
                        />
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src="/assets/wallpapers/onyx/desktop/dhikrly-parchinkari-onyx-desktop-1080p-1920x1080.png"
                          alt="Carved Onyx wallpaper"
                          className="h-10 w-16 object-cover border border-line"
                        />
                      </div>
                      <div>
                        <div className="text-sm font-medium text-ink">Parchinkari Stone &amp; Verse Wallpapers</div>
                        <div className="text-xs text-ink-2">
                          Download Marble, Onyx, and Ar-Ra‘d 13:28 wallpapers for desktop, phone, and tablet.
                        </div>
                      </div>
                    </div>
                    <Link
                      href="/download#wallpapers"
                      className="pk-btn pk-btn--outline !min-h-[40px] !py-2 !px-4 text-xs shrink-0 no-underline inline-flex items-center gap-1.5"
                    >
                      <span>Browse Wallpapers</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </section>
            )}

            {/* Section: Profile Picture & Identity */}
            {shouldShowSection('profile') && (
              <section className={cardClass} aria-labelledby="identity-heading">
                <div className="flex items-center gap-3 pb-4 border-b border-line">
                  <span className="grid h-10 w-10 shrink-0 place-items-center border border-line bg-bg-sunken text-lapis">
                    <UserRound className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 id="identity-heading" className="font-display text-lg font-semibold text-ink">
                      Profile Picture &amp; Persona
                    </h2>
                    <p className="text-xs text-ink-2">
                      Set your profile photo, display name, intention, and home city.
                    </p>
                  </div>
                </div>

                <div className="mt-5 space-y-6">
                  {/* Photo Management Controls */}
                  <div className="border border-line bg-bg-sunken p-4 sm:p-5 space-y-4">
                    <label className="block font-mono text-[10px] text-ink-3 uppercase tracking-[0.14em]">
                      User Profile Photo
                    </label>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="h-14 w-14 overflow-hidden border border-line bg-bg-raised flex items-center justify-center shrink-0">
                          {hasPhoto ? (
                            <img
                              src={profile.avatarUrl}
                              alt="Avatar"
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span className="font-display text-lg font-semibold text-lapis">{initials}</span>
                          )}
                        </div>
                        <div>
                          <p className="text-xs font-medium text-ink">
                            {hasPhoto ? 'Custom Photo Active' : 'Monogram Initials Active'}
                          </p>
                          <p className="text-[11px] text-ink-3">
                            {hasPhoto
                              ? 'Saved locally & synced to your account avatar.'
                              : 'Select an image or use your signed-in provider picture.'}
                          </p>
                        </div>
                      </div>

                      {/* Photo Actions */}
                      <div className="flex flex-wrap items-center gap-2">
                        {/* Hidden file input */}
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
                          className="pk-btn pk-btn--primary"
                        >
                          <Upload className="h-3.5 w-3.5" />
                          <span>Upload Photo</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setShowUrlInput((v) => !v)}
                          className="pk-btn pk-btn--outline"
                        >
                          <LinkIcon className="h-3.5 w-3.5" />
                          <span>Photo URL</span>
                        </button>

                        {user && (
                          <button
                            type="button"
                            onClick={handleRestoreOAuthPhoto}
                            className="pk-btn pk-btn--outline"
                            title="Fetch picture from Google or OAuth provider"
                          >
                            <RefreshCw className="h-3.5 w-3.5 text-lapis" />
                            <span>Fetch Account Photo</span>
                          </button>
                        )}

                        {hasPhoto && (
                          <button
                            type="button"
                            onClick={handleRemovePhoto}
                            className="pk-btn pk-btn--outline text-carnelian"
                            title="Revert to monogram initials"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Remove</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Inline Image URL Input Modal / Collapse */}
                    {showUrlInput && (
                      <div className="pt-2 flex flex-col sm:flex-row gap-2">
                        <input
                          type="url"
                          value={customUrlInput}
                          onChange={(e) => setCustomUrlInput(e.target.value)}
                          placeholder="https://example.com/avatar.jpg"
                          className={`${fieldClass} grow`}
                        />
                        <button
                          type="button"
                          onClick={handleApplyUrl}
                          className="pk-btn pk-btn--primary shrink-0"
                        >
                          Apply URL
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Display Name */}
                  <div className="space-y-1.5">
                    <label className="block font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3" htmlFor="profile-name">
                      Display Name
                    </label>
                    <input
                      id="profile-name"
                      className={fieldClass}
                      value={profile.displayName}
                      onChange={(e) => updateProfileField('displayName', e.target.value)}
                      maxLength={60}
                      placeholder="e.g. Abdullah, Fatima, Pilgrim"
                    />
                  </div>

                  {/* Niyyah (Spiritual Intention / Bio) */}
                  <div className="space-y-1.5">
                    <label className="block font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3" htmlFor="profile-niyyah">
                      My Niyyah &amp; Spiritual Aspiration
                    </label>
                    <textarea
                      id="profile-niyyah"
                      rows={2}
                      className={`${fieldClass} py-2 resize-none`}
                      value={profile.niyyah}
                      onChange={(e) => updateProfileField('niyyah', e.target.value)}
                      maxLength={180}
                      placeholder="What is your guiding intention?"
                    />
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {NIYYAH_SUGGESTIONS.map((suggestion) => (
                        <button
                          key={suggestion}
                          type="button"
                          onClick={() => updateProfileField('niyyah', suggestion)}
                          className="min-h-11 border border-line bg-bg-sunken px-3 py-1 text-[11px] text-ink-2 hover:text-ink hover:border-line-strong transition-colors cursor-pointer text-left"
                        >
                          + “{suggestion.slice(0, 38)}…”
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Madhhab & Fiqh Tradition */}
                  <div className="space-y-1.5">
                    <label className="block font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3" htmlFor="profile-madhhab">
                      Jurisprudence Tradition (Madhhab)
                    </label>
                    <select
                      id="profile-madhhab"
                      className={`${fieldClass} cursor-pointer`}
                      value={profile.madhhab}
                      onChange={(e) =>
                        updateProfileField('madhhab', e.target.value as UserProfileSettings['madhhab'])
                      }
                    >
                      <option className="bg-bg-raised text-ink" value="Standard">
                        Standard (Shāfi‘ī, Mālikī, Ḥanbalī) — 1× shadow ‘Asr
                      </option>
                      <option className="bg-bg-raised text-ink" value="Hanafi">
                        Ḥanafī — 2× shadow ‘Asr
                      </option>
                      <option className="bg-bg-raised text-ink" value="Jafari">
                        Ja‘farī
                      </option>
                    </select>
                    <div className="flex items-center justify-between pt-0.5">
                      <span className="text-[11px] text-ink-3">Auto-syncs ‘Asr prayer shadow calculation</span>
                      <Link
                        href="/books"
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-lapis hover:underline"
                      >
                        <span>View recommended books</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>

                  {/* Home City & Country (GPS Auto-detect) */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3" htmlFor="profile-city">
                        Home City &amp; Country
                      </label>
                      <button
                        type="button"
                        onClick={handleDetectLocation}
                        disabled={isLocating}
                        className="inline-flex min-h-11 items-center gap-1 text-xs font-medium text-lapis hover:underline disabled:opacity-50 cursor-pointer"
                      >
                        <MapPin className="h-3.5 w-3.5" />
                        <span>{isLocating ? 'Detecting via GPS…' : 'Auto-detect GPS'}</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        id="profile-city"
                        className={fieldClass}
                        value={profile.city}
                        onChange={(e) => updateProfileField('city', e.target.value)}
                        placeholder="City (e.g. London, Istanbul, Medina)"
                      />
                      <input
                        id="profile-country"
                        className={fieldClass}
                        value={profile.country}
                        onChange={(e) => updateProfileField('country', e.target.value)}
                        placeholder="Country (e.g. UK, Turkey, Saudi Arabia)"
                      />
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* Section: Qur’an & Hifz Memorization Suite (Feature 2) */}
            {shouldShowSection('quran') && (
              <section className={cardClass} aria-labelledby="quran-heading">
                <div className="flex items-center justify-between pb-4 border-b border-line">
                  <div className="flex items-center gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center border border-line bg-bg-sunken text-lapis">
                      <BookOpen className="h-5 w-5" />
                    </span>
                    <div>
                      <h2 id="quran-heading" className="font-display text-lg font-semibold text-ink">
                        Qur’an Recitation &amp; Hifz Suite
                      </h2>
                      <p className="text-xs text-ink-2">
                        Default reciter, memorization veiling, repeat loops, and word-by-word analysis.
                      </p>
                    </div>
                  </div>
                  <Link
                    href="/quran"
                    className="inline-flex items-center gap-1 text-xs font-medium text-lapis hover:underline cursor-pointer"
                  >
                    <span>Open Reader</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                <div className="mt-5 space-y-6">
                  {/* Reciter Selector */}
                  <div className="space-y-2">
                    <label className="block font-mono text-[10px] text-ink-3 uppercase tracking-[0.14em]">
                      Default Holy Qur’an Reciter (Qari)
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {RECITERS_LIST.map((qari) => {
                        const isSelected = (profile.quranReciter || 'ar.alafasy') === qari.id;
                        return (
                          <button
                            key={qari.id}
                            type="button"
                            onClick={() => updateProfileField('quranReciter', qari.id)}
                            className={`flex flex-col items-start p-3 border text-left transition-colors cursor-pointer min-h-14 ${
                              isSelected
                                ? 'border-lapis bg-bg-sunken'
                                : 'border-line bg-bg-raised hover:border-line-strong'
                            }`}
                          >
                            <div className="flex items-center justify-between w-full">
                              <span className="text-xs font-medium text-ink">{qari.name}</span>
                              {isSelected && <Check className="h-3.5 w-3.5 text-lapis" />}
                            </div>
                            <span className="font-mono text-[10px] text-lapis uppercase tracking-[0.08em]">
                              {qari.origin}
                            </span>
                            <span className="text-[11px] text-ink-3 mt-0.5">{qari.style}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Arabic Font Size Picker with Live Preview */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="font-mono text-[10px] text-ink-3 uppercase tracking-[0.14em]">
                        Arabic Reading Font Scale
                      </label>
                      <span className="font-mono text-xs font-medium text-lapis">
                        {profile.arabicFontSize || 32}px
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {ARABIC_FONT_SIZES.map((item) => {
                        const isSelected = (profile.arabicFontSize || 32) === item.size;
                        return (
                          <button
                            key={item.size}
                            type="button"
                            onClick={() => updateProfileField('arabicFontSize', item.size)}
                            className={`min-h-11 border py-2.5 text-xs font-medium transition-colors text-center cursor-pointer ${
                              isSelected
                                ? 'border-lapis bg-lapis text-bg-raised'
                                : 'border-line bg-bg-raised text-ink-2 hover:border-line-strong hover:text-ink'
                            }`}
                          >
                            {item.label} ({item.size}px)
                          </button>
                        );
                      })}
                    </div>

                    {/* Live Arabic Typography Card */}
                    <div className="border border-line bg-bg-sunken p-5 text-center space-y-2">
                      <div className="flex justify-center">
                        <VineDivider variant="card" />
                      </div>
                      <p
                        className="font-arabic text-ink leading-relaxed"
                        dir="rtl"
                        lang="ar"
                        style={{ fontSize: `${profile.arabicFontSize || 32}px` }}
                      >
                        بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ
                      </p>
                      <p className="font-display italic text-sm text-ink-2">
                        In the name of Allah, the Entirely Merciful, the Especially Merciful.
                      </p>
                    </div>
                  </div>

                  {/* Hifz & Study Preferences */}
                  <div className="divide-y divide-line border-t border-line pt-2 space-y-2">
                    {/* Hifz Veiling */}
                    <label
                      className="flex min-h-14 cursor-pointer items-center justify-between gap-4 py-2"
                      htmlFor="hifz-toggle"
                    >
                      <div className="space-y-0.5">
                        <strong className="text-xs font-medium text-ink block">
                          Hifz Memorization Recall (Blur Veiling)
                        </strong>
                        <span className="text-[11px] text-ink-3">
                          Blurs upcoming ayahs in the reader until tapped, testing your memory.
                        </span>
                      </div>
                      <input
                        id="hifz-toggle"
                        type="checkbox"
                        role="switch"
                        checked={profile.hifzVeiling ?? false}
                        onChange={(e) => updateProfileField('hifzVeiling', e.target.checked)}
                        className="cursor-pointer accent-lapis h-4 w-4"
                      />
                    </label>

                    {/* Word by word */}
                    <label
                      className="flex min-h-14 cursor-pointer items-center justify-between gap-4 py-2 pt-3"
                      htmlFor="wbw-toggle"
                    >
                      <div className="space-y-0.5">
                        <strong className="text-xs font-medium text-ink block">
                          Word-by-Word Translation Analysis
                        </strong>
                        <span className="text-[11px] text-ink-3">
                          Display breakdown of individual words and root grammar upon tapping.
                        </span>
                      </div>
                      <input
                        id="wbw-toggle"
                        type="checkbox"
                        role="switch"
                        checked={profile.wordByWordEnabled ?? true}
                        onChange={(e) => updateProfileField('wordByWordEnabled', e.target.checked)}
                        className="cursor-pointer accent-lapis h-4 w-4"
                      />
                    </label>

                    {/* Audio Repeat Count */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3">
                      <div className="space-y-0.5">
                        <strong className="text-xs font-medium text-ink block">
                          Ayah Audio Memorization Repeat
                        </strong>
                        <span className="text-[11px] text-ink-3">
                          Loop each verse N times during recitation before advancing.
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5 shrink-0">
                        {[1, 3, 5, 10].map((repeat) => {
                          const isSelected = (profile.audioRepeatCount || 1) === repeat;
                          return (
                            <button
                              key={repeat}
                              type="button"
                              onClick={() => updateProfileField('audioRepeatCount', repeat)}
                              className={`min-h-11 border px-3 py-1.5 font-mono text-xs font-medium transition-colors cursor-pointer ${
                                isSelected
                                  ? 'border-lapis bg-lapis text-bg-raised'
                                  : 'border-line bg-bg-raised text-ink-2 hover:border-line-strong'
                              }`}
                            >
                              {repeat}×
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* Section: Offline Qur'an Full Package Manager & Storage Inspector */}
            {OFFLINE_QURAN_ENABLED && shouldShowSection('offline-quran') && (
              <section className={cardClass} aria-labelledby="offline-quran-settings-heading">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-line">
                  <div className="flex items-center gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center border border-line bg-bg-sunken text-lapis">
                      <HardDrive className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h2 id="offline-quran-settings-heading" className="font-display text-lg font-semibold text-ink">
                        Offline Qur’an &amp; Storage Inspector
                      </h2>
                      <p className="text-xs text-ink-2">
                        Download Surahs, Juz (1–30), or all 114 Surahs for offline reading, WBW analysis, and Qāri audio.
                      </p>
                    </div>
                  </div>
                  <Link
                    href="/quran"
                    className="pk-btn pk-btn--outline"
                  >
                    <span>Open Reader</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>

                <div className="mt-5">
                  <OfflineQuranManager
                    mode="embedded"
                    reciters={DEFAULT_RECITERS}
                    currentReciterId={profile.quranReciter || quranSettings.reciter || 'ar.alafasy'}
                    currentTranslationId={profile.quranTranslation || quranSettings.translation || 'en.sahih'}
                  />
                </div>
              </section>
            )}

            {/* Section: Prayer & Adhān Alerts Calibration (Feature 3) */}
            {shouldShowSection('prayer') && (
              <section className={cardClass} aria-labelledby="prayer-heading">
                <div className="flex items-center justify-between pb-4 border-b border-line">
                  <div className="flex items-center gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center border border-line bg-bg-sunken text-lapis">
                      <Clock3 className="h-5 w-5" />
                    </span>
                    <div>
                      <h2 id="prayer-heading" className="font-display text-lg font-semibold text-ink">
                        Prayer Times &amp; Adhān Calibration
                      </h2>
                      <p className="text-xs text-ink-2">
                        Fajr &amp; Isha calculation authorities, pre-prayer alerts, and Makrūh windows.
                      </p>
                    </div>
                  </div>
                  <Link
                    href="/salah"
                    className="inline-flex items-center gap-1 text-xs font-medium text-lapis hover:underline cursor-pointer"
                  >
                    <span>View Schedule</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                <div className="mt-5 space-y-6">
                  {/* Calculation Authority */}
                  <div className="space-y-1.5">
                    <label className="block font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3" htmlFor="calc-method">
                      Fajr &amp; Isha Calculation Authority
                    </label>
                    <select
                      id="calc-method"
                      className={`${fieldClass} cursor-pointer`}
                      value={salahSettings.calcMethod}
                      onChange={(e) => {
                        setHasUnsavedChanges(true);
                        setSalahSettings((curr) => {
                          const updated = {
                            ...curr,
                            calcMethod: e.target.value as SalahSettings['calcMethod'],
                          };
                          saveSalahSettings(updated);
                          return updated;
                        });
                      }}
                    >
                      {[
                        { id: 'Karachi', label: 'University of Islamic Sciences, Karachi (South Asia)' },
                        { id: 'MuslimWorldLeague', label: 'Muslim World League (Europe, Americas, Far East)' },
                        { id: 'UmmAlQura', label: 'Umm Al-Qura University, Makkah (Arabian Peninsula)' },
                        { id: 'Egyptian', label: 'Egyptian General Authority of Survey (Africa, Middle East)' },
                        { id: 'NorthAmerica', label: 'Islamic Society of North America - ISNA (USA & Canada)' },
                        { id: 'Dubai', label: 'Dubai / UAE Awqaf' },
                        { id: 'Kuwait', label: 'Kuwait Ministry of Awqaf' },
                        { id: 'Qatar', label: 'Qatar Ministry of Awqaf' },
                        { id: 'Singapore', label: 'Majlis Ugama Islam Singapura (MUIS)' },
                        { id: 'Turkey', label: 'Diyanet İşleri Başkanlığı (Turkey)' },
                      ].map((item) => (
                        <option className="bg-bg-raised text-ink" key={item.id} value={item.id}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Pre-Prayer Reminder Warning */}
                  <div className="space-y-1.5">
                    <label className="block font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
                      Pre-Prayer Reminder Offset
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {[
                        { minutes: 0, label: 'At Exact Azan' },
                        { minutes: 5, label: '5 min before' },
                        { minutes: 10, label: '10 min before' },
                        { minutes: 15, label: '15 min before' },
                      ].map((item) => {
                        const isSelected = (profile.prePrayerAlertMinutes || 0) === item.minutes;
                        return (
                          <button
                            key={item.minutes}
                            type="button"
                            onClick={() => updateProfileField('prePrayerAlertMinutes', item.minutes)}
                            className={`min-h-11 border py-2 text-xs font-medium transition-colors text-center cursor-pointer ${
                              isSelected
                                ? 'border-lapis bg-lapis text-bg-raised'
                                : 'border-line bg-bg-raised text-ink-2 hover:border-line-strong'
                            }`}
                          >
                            {item.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Makrooh Prohibited Prayer Protection */}
                  <label
                    className="flex min-h-14 cursor-pointer items-center justify-between gap-4 pt-2 border-t border-line"
                    htmlFor="makrooh-toggle"
                  >
                    <div className="space-y-0.5">
                      <strong className="text-xs font-medium text-ink block">
                        Makrooh (Forbidden) Times Warning
                      </strong>
                      <span className="text-[11px] text-ink-3">
                        Warn when approaching prohibited prayer windows (Sunrise, Zenith Zawāl, Sunset).
                      </span>
                    </div>
                    <input
                      id="makrooh-toggle"
                      type="checkbox"
                      role="switch"
                      checked={profile.makroohWarningEnabled ?? true}
                      onChange={(e) => updateProfileField('makroohWarningEnabled', e.target.checked)}
                      className="cursor-pointer accent-lapis h-4 w-4"
                    />
                  </label>

                  {/* Hijri Calendar Moon Sighting Offset */}
                  <div className="space-y-2 pt-2 border-t border-line">
                    <label className="block font-mono text-[10px] text-ink-3 uppercase tracking-[0.14em]">
                      Hijri Moon Sighting Adjustment
                    </label>
                    <p className="text-[11px] text-ink-2">
                      Align the Islamic lunar date with verified local moon sighting in your country.
                    </p>
                    <div className="grid grid-cols-5 gap-1.5">
                      {[-2, -1, 0, 1, 2].map((offset) => {
                        const isSelected = profile.hijriOffset === offset;
                        return (
                          <button
                            key={offset}
                            type="button"
                            onClick={() => updateProfileField('hijriOffset', offset)}
                            className={`min-h-11 border py-2 font-mono text-xs font-medium transition-colors text-center cursor-pointer ${
                              isSelected
                                ? 'border-lapis bg-lapis text-bg-raised'
                                : 'border-line bg-bg-raised text-ink-2 hover:border-line-strong'
                            }`}
                          >
                            {offset === 0 ? '0 (Auto)' : offset > 0 ? `+${offset}d` : `${offset}d`}
                          </button>
                        );
                      })}
                    </div>
                    <div className="border border-line bg-bg-sunken p-3 text-center text-xs font-medium text-ink">
                      <Calendar className="mr-1.5 inline h-3.5 w-3.5 text-lapis" />
                      <span>Adjusted Today: {adjustedHijriDate}</span>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* Section: Dhikr, Sensory & Touch Ergonomics (Feature 4) */}
            {shouldShowSection('sensory') && (
              <section className={cardClass} aria-labelledby="sensory-heading">
                <div className="flex items-center gap-3 pb-4 border-b border-line">
                  <span className="grid h-10 w-10 shrink-0 place-items-center border border-line bg-bg-sunken text-lapis">
                    <Volume2 className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 id="sensory-heading" className="font-display text-lg font-semibold text-ink">
                      Dhikr Ergonomics, Haptics &amp; Sound
                    </h2>
                    <p className="text-xs text-ink-2">
                      Tactile vibration intensity, full-screen tap counting, bead click tones, and wake lock.
                    </p>
                  </div>
                </div>

                <div className="mt-5 divide-y divide-line space-y-2">
                  {/* Sound Click */}
                  <label
                    className="flex min-h-14 cursor-pointer items-center justify-between gap-4 py-2"
                    htmlFor="sound-toggle"
                  >
                    <div className="space-y-0.5">
                      <strong className="text-xs font-medium text-ink block">
                        Tasbīḥ &amp; Count Audio Click
                      </strong>
                      <span className="text-[11px] text-ink-3">
                        Plays a soft acoustic bead click on every count tap.
                      </span>
                    </div>
                    <input
                      id="sound-toggle"
                      type="checkbox"
                      role="switch"
                      checked={sound}
                      onChange={(e) => setSound(e.target.checked)}
                      className="cursor-pointer accent-lapis h-4 w-4"
                    />
                  </label>

                  {/* Bead click tone picker */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3">
                    <div className="space-y-0.5">
                      <strong className="text-xs font-medium text-ink block">
                        Bead Click Acoustic Tone
                      </strong>
                      <span className="text-[11px] text-ink-3">
                        Natural acoustic sound model for counter taps.
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 shrink-0">
                      {(
                        [
                          { id: 'wood', label: 'Olive Wood' },
                          { id: 'stone', label: 'Polished Stone' },
                          { id: 'digital', label: 'Digital Snap' },
                        ] as const
                      ).map((t) => {
                        const isSelected = (profile.beadSoundTone || 'wood') === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => updateProfileField('beadSoundTone', t.id)}
                            className={`min-h-11 border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                              isSelected
                                ? 'border-lapis bg-lapis text-bg-raised'
                                : 'border-line bg-bg-raised text-ink-2 hover:border-line-strong'
                            }`}
                          >
                            {t.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Haptic Vibration */}
                  <label
                    className="flex min-h-14 cursor-pointer items-center justify-between gap-4 py-2 pt-3"
                    htmlFor="haptic-toggle"
                  >
                    <div className="space-y-0.5">
                      <strong className="text-xs font-medium text-ink block">
                        Haptic Vibration Feedback
                      </strong>
                      <span className="text-[11px] text-ink-3">
                        Gentle tactile pulses on mobile devices upon counting or achieving targets.
                      </span>
                    </div>
                    <input
                      id="haptic-toggle"
                      type="checkbox"
                      role="switch"
                      checked={profile.hapticEnabled ?? true}
                      onChange={(e) => updateProfileField('hapticEnabled', e.target.checked)}
                      className="cursor-pointer accent-lapis h-4 w-4"
                    />
                  </label>

                  {/* Haptic Pulse Intensity */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3">
                    <div className="space-y-0.5">
                      <strong className="text-xs font-medium text-ink block">
                        Vibration Pulse Strength
                      </strong>
                      <span className="text-[11px] text-ink-3">
                        Select tactile pulse duration on touch devices.
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 shrink-0">
                      {(
                        [
                          { id: 'soft', label: 'Soft (10ms)' },
                          { id: 'crisp', label: 'Crisp (20ms)' },
                          { id: 'deep', label: 'Deep (35ms)' },
                        ] as const
                      ).map((h) => {
                        const isSelected = (profile.hapticIntensity || 'crisp') === h.id;
                        return (
                          <button
                            key={h.id}
                            type="button"
                            onClick={() => updateProfileField('hapticIntensity', h.id)}
                            className={`min-h-11 border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                              isSelected
                                ? 'border-lapis bg-lapis text-bg-raised'
                                : 'border-line bg-bg-raised text-ink-2 hover:border-line-strong'
                            }`}
                          >
                            {h.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Full screen tap */}
                  <label
                    className="flex min-h-14 cursor-pointer items-center justify-between gap-4 py-2 pt-3"
                    htmlFor="fulltap-toggle"
                  >
                    <div className="space-y-0.5">
                      <strong className="text-xs font-medium text-ink block">
                        Full-Screen Tap Counter
                      </strong>
                      <span className="text-[11px] text-ink-3">
                        Tap anywhere on screen to increment dhikr without looking at the display.
                      </span>
                    </div>
                    <input
                      id="fulltap-toggle"
                      type="checkbox"
                      role="switch"
                      checked={profile.fullScreenTap ?? false}
                      onChange={(e) => updateProfileField('fullScreenTap', e.target.checked)}
                      className="cursor-pointer accent-lapis h-4 w-4"
                    />
                  </label>

                  {/* Screen Wake Lock */}
                  <label
                    className="flex min-h-14 cursor-pointer items-center justify-between gap-4 py-2 pt-3"
                    htmlFor="wakelock-toggle"
                  >
                    <div className="space-y-0.5">
                      <strong className="text-xs font-medium text-ink block">
                        Keep Screen Awake During Dhikr
                      </strong>
                      <span className="text-[11px] text-ink-3">
                        Prevents display timeout while reciting adhkār or using tasbīḥ.
                      </span>
                    </div>
                    <input
                      id="wakelock-toggle"
                      type="checkbox"
                      role="switch"
                      checked={profile.wakeLockEnabled ?? false}
                      onChange={(e) => updateProfileField('wakeLockEnabled', e.target.checked)}
                      className="cursor-pointer accent-lapis h-4 w-4"
                    />
                  </label>
                </div>
              </section>
            )}

            {/* Section: Worship Goals & Habit Rhythm */}
            {shouldShowSection('goals') && (
              <section className={cardClass} aria-labelledby="goals-heading">
                <div className="flex items-center gap-3 pb-4 border-b border-line">
                  <span className="grid h-10 w-10 shrink-0 place-items-center border border-line bg-bg-sunken text-lapis">
                    <Heart className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 id="goals-heading" className="font-display text-lg font-semibold text-ink">
                      Daily Worship Targets &amp; Habit Rhythm
                    </h2>
                    <p className="text-xs text-ink-2">
                      Set intentional targets for daily adhkār, verses, and automated progression.
                    </p>
                  </div>
                </div>

                <div className="mt-5 space-y-6">
                  {/* Daily Dhikr Goal */}
                  <div className="space-y-2">
                    <label className="block font-mono text-[10px] text-ink-3 uppercase tracking-[0.14em]">
                      Daily Dhikr Target
                    </label>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                      {DHIKR_GOAL_OPTIONS.map((val) => {
                        const isSelected = profile.dailyDhikrGoal === val;
                        return (
                          <button
                            key={val}
                            type="button"
                            onClick={() => updateProfileField('dailyDhikrGoal', val)}
                            className={`min-h-11 border py-2.5 font-mono text-xs font-medium transition-colors text-center cursor-pointer ${
                              isSelected
                                ? 'border-lapis bg-lapis text-bg-raised'
                                : 'border-line bg-bg-raised text-ink-2 hover:border-line-strong'
                            }`}
                          >
                            {val}×
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Daily Quran Target */}
                  <div className="space-y-2">
                    <label className="block font-mono text-[10px] text-ink-3 uppercase tracking-[0.14em]">
                      Daily Qur’an Ayah Target
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      {QURAN_GOAL_OPTIONS.map((val) => {
                        const isSelected = profile.dailyQuranGoal === val;
                        return (
                          <button
                            key={val}
                            type="button"
                            onClick={() => updateProfileField('dailyQuranGoal', val)}
                            className={`min-h-11 border py-2.5 text-xs font-medium transition-colors text-center cursor-pointer ${
                              isSelected
                                ? 'border-lapis bg-lapis text-bg-raised'
                                : 'border-line bg-bg-raised text-ink-2 hover:border-line-strong'
                            }`}
                          >
                            {val} Ayahs
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Auto-advance on completion */}
                  <label
                    className="flex min-h-14 cursor-pointer items-center justify-between gap-4 pt-2 border-t border-line"
                    htmlFor="autoadvance-toggle"
                  >
                    <div className="space-y-0.5">
                      <strong className="text-xs font-medium text-ink block">
                        Auto-Advance upon Completion
                      </strong>
                      <span className="text-[11px] text-ink-3">
                        Automatically transition to the next dhikr when target count is achieved.
                      </span>
                    </div>
                    <input
                      id="autoadvance-toggle"
                      type="checkbox"
                      role="switch"
                      checked={profile.autoAdvance ?? true}
                      onChange={(e) => updateProfileField('autoAdvance', e.target.checked)}
                      className="cursor-pointer accent-lapis h-4 w-4"
                    />
                  </label>

                  {/* Notifications Hub Shortcut */}
                  <div className="border border-line bg-bg-sunken p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <BellRing className="h-5 w-5 text-lapis shrink-0" />
                      <div>
                        <strong className="text-xs font-medium text-ink block">
                          Morning &amp; Evening Reminders
                        </strong>
                        <span className="text-[11px] text-ink-3">
                          {loadReminderSummary()}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowNotifications(true)}
                      className="pk-btn pk-btn--outline shrink-0"
                    >
                      Configure Push Times
                    </button>
                  </div>
                </div>
              </section>
            )}

            {/* Section: Apps & Multi-Device Sync */}
            {shouldShowSection('data') && (
              <section className={cardClass} aria-labelledby="apps-heading">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center border border-line bg-bg-sunken text-lapis">
                      <Smartphone className="h-5 w-5" />
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 id="apps-heading" className="font-display text-lg font-semibold text-ink">
                          Dhikrly on All Devices
                        </h2>
                        <span className="pk-badge pk-badge--malachite">
                          PWA Active
                        </span>
                      </div>
                      <p className="text-xs text-ink-2">
                        Install as a local PWA today with full offline access &amp; encrypted sync.
                      </p>
                    </div>
                  </div>

                  <Link
                    href="/download"
                    className="pk-btn pk-btn--primary shrink-0 no-underline"
                  >
                    <span>Download &amp; Setup Guide</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </section>
            )}

            {/* Section: Data Sovereignty & Storage Diagnostics (Feature 5) */}
            {shouldShowSection('data') && (
              <section className={cardClass} aria-labelledby="data-heading">
                <div className="flex items-center gap-3 pb-4 border-b border-line">
                  <span className="grid h-10 w-10 shrink-0 place-items-center border border-line bg-bg-sunken text-lapis">
                    <HardDrive className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 id="data-heading" className="font-display text-lg font-semibold text-ink">
                      Data Sovereignty, Storage &amp; Privacy
                    </h2>
                    <p className="text-xs text-ink-2">
                      Live storage diagnostics, complete JSON backup, and 1-click restore.
                    </p>
                  </div>
                </div>

                <div className="mt-5 space-y-5">
                  {/* Storage Diagnostics Inspector */}
                  <div className="border border-line bg-bg-sunken p-4 sm:p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] text-ink-3 uppercase tracking-[0.14em]">
                        Storage Diagnostics &amp; Record Counts
                      </span>
                      <span className="font-mono text-xs font-medium text-lapis">
                        {storageStats.approxKb} KB used
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                      <div className="border border-line bg-bg-raised p-3 text-center">
                        <span className="font-display text-xl font-semibold text-ink block">{storageStats.totalDuas}</span>
                        <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-3">Adhkār Completed</span>
                      </div>
                      <div className="border border-line bg-bg-raised p-3 text-center">
                        <span className="font-display text-xl font-semibold text-ink block">{storageStats.streakDays}</span>
                        <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-3">Streak Days</span>
                      </div>
                      <div className="border border-line bg-bg-raised p-3 text-center">
                        <span className="font-display text-xl font-semibold text-ink block">{storageStats.bookmarks}</span>
                        <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-3">Bookmarks</span>
                      </div>
                      <div className="border border-line bg-bg-raised p-3 text-center">
                        <span className="font-display text-xl font-semibold text-ink block">{storageStats.salahLogs}</span>
                        <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-3">Ṣalāh Days Logged</span>
                      </div>
                    </div>
                  </div>

                  {/* Offline Qur’an Packages & Audio */}
                  {OFFLINE_QURAN_ENABLED && (
                    <div className="border border-line bg-bg-sunken p-4 sm:p-5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <BookOpen className="h-4 w-4 text-lapis" aria-hidden="true" />
                          <span className="font-mono text-[10px] text-ink-3 uppercase tracking-[0.14em]">
                            Offline Qur’an &amp; Audio Packages
                          </span>
                        </div>
                        <span className="font-mono text-xs font-medium text-lapis">
                          {offlineStorage?.completeSurahsCount ?? 0} audio · {offlineStorage?.textPacksCount ?? 0} text packs saved
                        </span>
                      </div>
                      <p className="text-xs text-ink-2 leading-relaxed">
                        Download Surahs, Juz (1–30), or all 114 Surahs with Uthmani script, word-by-word metadata, and Qāri audio for flights or travel without connectivity.
                      </p>
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <div className="text-xs text-ink-2">
                          {offlineStorage ? (
                            <span>
                              Offline packs:{' '}
                              <strong className="text-ink">{formatBytes(offlineStorage.totalOfflineQuranBytes)}</strong>{' '}
                              ({formatBytes(offlineStorage.estimateUsageBytes)} used of{' '}
                              {formatBytes(offlineStorage.estimateQuotaBytes)} quota)
                            </span>
                          ) : (
                            <span>Checking device storage…</span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setActiveTab('offline-quran')}
                            className="pk-btn pk-btn--outline"
                          >
                            <HardDrive className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Open Offline Qur’an</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setOfflineModalOpen(true)}
                            className="pk-btn pk-btn--primary"
                          >
                            <Download className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Manage Packages</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Hidden file input for Restore */}
                  <input
                    ref={importInputRef}
                    type="file"
                    accept=".json"
                    onChange={handleImportBackup}
                    className="hidden"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Export Button */}
                    <button
                      type="button"
                      onClick={handleExportData}
                      disabled={isExporting}
                      className="pk-btn pk-btn--primary w-full justify-center"
                    >
                      <Download className="h-4 w-4" />
                      <span>{isExporting ? 'Generating JSON…' : 'Export Spiritual Data (JSON)'}</span>
                    </button>

                    {/* Import / Restore Button */}
                    <button
                      type="button"
                      onClick={() => importInputRef.current?.click()}
                      className="pk-btn pk-btn--outline w-full justify-center"
                    >
                      <Upload className="h-4 w-4 text-lapis" />
                      <span>Import &amp; Restore Backup (JSON)</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    {/* Clear Temporary Cache */}
                    <button
                      type="button"
                      onClick={handleClearCache}
                      disabled={isClearingCache}
                      className="pk-btn pk-btn--outline w-full justify-center"
                    >
                      <RefreshCw className="h-3.5 w-3.5 text-lapis" />
                      <span>{isClearingCache ? 'Clearing…' : 'Clear Temporary App Cache'}</span>
                    </button>

                    {/* Factory Reset */}
                    <button
                      type="button"
                      onClick={handleResetData}
                      className="pk-btn pk-btn--outline w-full justify-center text-carnelian"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Reset All Local Data</span>
                    </button>
                  </div>
                </div>
              </section>
            )}
          </div>

          {/* Floating Compact Sync & Save Bar */}
          {!(activeTab === 'offline-quran' && !hasUnsavedChanges) && (
            <aside
              aria-label="Settings sync status"
              className="fixed bottom-20 sm:bottom-6 left-1/2 -translate-x-1/2 z-30 pointer-events-auto"
            >
              <div
                className={`flex items-center gap-3 border px-4 py-2 text-xs bg-bg-raised shadow-overlay ${
                  hasUnsavedChanges ? 'border-lapis' : 'border-line-strong'
                }`}
              >
                <div className="flex items-center gap-2">
                  {hasUnsavedChanges ? (
                    <span className="h-2 w-2 rounded-full bg-carnelian shrink-0" />
                  ) : (
                    <CheckOutlineIcon className="h-3.5 w-3.5 shrink-0 text-malachite" />
                  )}
                  <span className="text-xs font-medium text-ink-2 whitespace-nowrap">
                    {hasUnsavedChanges ? 'Unsaved preferences' : 'Saved on device & cloud'}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 pl-2 border-l border-line">
                  <button
                    type="button"
                    onClick={() => void handleProfileSave()}
                    disabled={isSaving}
                    className={`min-h-8 px-3 py-1 text-xs font-medium cursor-pointer transition-colors inline-flex items-center gap-1.5 ${
                      hasUnsavedChanges
                        ? 'bg-lapis text-bg-raised hover:bg-lapis/90'
                        : 'text-ink-2 hover:text-ink hover:bg-bg-sunken'
                    }`}
                  >
                    {isSaving ? (
                      <>
                        <RefreshCw className="h-3 w-3 animate-spin" />
                        <span>Saving…</span>
                      </>
                    ) : hasUnsavedChanges ? (
                      <>
                        <Check className="h-3 w-3" />
                        <span>Save</span>
                      </>
                    ) : (
                      <span>Sync</span>
                    )}
                  </button>
                </div>
              </div>
            </aside>
          )}
        </div>
      </AppShell>

      {/* Modals */}
      {showDeleteConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-account-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60"
        >
          <div className="pk-frame pk-frame--raised shadow-overlay w-full max-w-md p-6 text-ink space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 text-carnelian">
                <div className="grid h-10 w-10 place-items-center border border-carnelian bg-bg-sunken shrink-0">
                  <Trash2 className="h-5 w-5" />
                </div>
                <h3 id="delete-account-title" className="font-display text-lg font-semibold">
                  Delete Account &amp; Cloud Data
                </h3>
              </div>
              <button
                type="button"
                disabled={isDeletingAccount}
                onClick={() => setShowDeleteConfirm(false)}
                className="min-h-11 min-w-11 grid place-items-center text-ink-3 hover:text-ink cursor-pointer"
                aria-label="Close"
              >
                <CloseOutlineIcon className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs sm:text-sm text-ink-2 leading-relaxed">
              Are you sure you want to permanently delete your Dhikrly account (<strong>{user?.email}</strong>) and all synced records?
              This will erase all cloud records from the servers. This action is irreversible.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={isDeletingAccount}
                onClick={() => setShowDeleteConfirm(false)}
                className="pk-btn pk-btn--outline"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeletingAccount}
                onClick={handleDeleteAccount}
                className="pk-btn border border-carnelian bg-carnelian text-bg-raised disabled:opacity-50"
              >
                {isDeletingAccount ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    <span>Deleting…</span>
                  </>
                ) : (
                  <span>Permanently Delete</span>
                )}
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
      {showProModal && <DhikrlyProModal dark={dark} onClose={() => setShowProModal(false)} />}
      {OFFLINE_QURAN_ENABLED && (
        <QuranOfflineModal
          isOpen={offlineModalOpen}
          onClose={handleCloseOfflineModal}
          currentReciterId={profile.quranReciter || quranSettings.reciter || 'ar.alafasy'}
          currentTranslationId={profile.quranTranslation || quranSettings.translation || 'en.sahih'}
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
  if (settings.morningEnabled && settings.eveningEnabled) return 'Morning & evening reminders active';
  if (settings.morningEnabled) return 'Morning reminder active';
  if (settings.eveningEnabled) return 'Evening reminder active';
  return 'Reminders are currently off';
}
