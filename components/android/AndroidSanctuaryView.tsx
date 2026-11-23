'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Bell,
  MapPin,
  Volume2,
  VolumeX,
  Compass,
  BookOpen,
  Heart,
  CircleDot,
  Radio,
  ArrowRight,
  Sun,
  Sunrise,
  Sunset,
  Moon,
  Check,
  ChevronRight,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import type { PrayerName, PrayerTimesResult, SalahLocation } from '@/types/salah';
import { formatTime, formatTimeString } from '@/lib/prayerTimes';
import { playCheck } from '@/lib/sounds';

interface AndroidSanctuaryViewProps {
  times: PrayerTimesResult | null;
  now: Date;
  location: SalahLocation | null;
  onOpenAuth?: () => void;
}

type AndroidTab = 'salah' | 'dashboard' | 'welcome';

export default function AndroidSanctuaryView({
  times,
  now,
  location,
  onOpenAuth,
}: AndroidSanctuaryViewProps) {
  const [activeTab, setActiveTab] = useState<AndroidTab>('salah');
  const [isFasting, setIsFasting] = useState(true);
  const [fastingDay, setFastingDay] = useState(6);
  const [alarmStates, setAlarmStates] = useState<Record<string, boolean>>({
    fajr: true,
    dhuhr: true,
    asr: true,
    maghrib: true,
    isha: true,
  });
  const [notificationSent, setNotificationSent] = useState(false);
  const [likedPhoto, setLikedPhoto] = useState(false);

  // Synchronize Native Android Status Bar with current tab theme
  useEffect(() => {
    const native = (window as unknown as { DhikrlyNative?: { setStatusBarStyle?: (isLight: boolean, colorHex?: string) => void } }).DhikrlyNative;
    if (!native?.setStatusBarStyle) return;

    if (activeTab === 'welcome') {
      native.setStatusBarStyle(false, '#007054');
    } else if (activeTab === 'dashboard') {
      native.setStatusBarStyle(true, '#FFFFFF');
    } else if (activeTab === 'salah') {
      native.setStatusBarStyle(false, '#2E86AB');
    }
  }, [activeTab]);

  // Trigger test notification through native Android bridge
  const triggerNativeTestNotification = () => {
    try {
      const native = (window as unknown as { DhikrlyNative?: { testNotification?: () => void; vibrate?: (n: number) => void } }).DhikrlyNative;
      if (native?.testNotification) {
        native.testNotification();
      } else if (typeof window !== 'undefined' && 'Notification' in window) {
        new Notification('Dhikrly Sanctuary 🕌', {
          body: 'Allāhu Akbar — Native prayer alerts and notifications are active.',
        });
      }
      native?.vibrate?.(25);
      setNotificationSent(true);
      setTimeout(() => setNotificationSent(false), 3000);
    } catch {
      // Fallback
    }
  };

  const toggleAlarm = (prayer: string) => {
    try {
      playCheck();
    } catch {}
    const native = (window as unknown as { DhikrlyNative?: { vibrate?: (n: number) => void; cancelAzan?: (p: string) => void; scheduleAzan?: (p: string, t: number) => void } }).DhikrlyNative;
    native?.vibrate?.(15);

    const nextState = !alarmStates[prayer];
    setAlarmStates((prev) => ({ ...prev, [prayer]: nextState }));

    if (!nextState) {
      native?.cancelAzan?.(prayer);
    }
  };

  // Compute live current and next prayer
  const prayerList: { id: PrayerName; name: string; time: string; interval: string; icon: typeof Sun }[] = [
    {
      id: 'fajr',
      name: 'Fajr',
      time: times?.fajr ? formatTime(times.fajr) : '04:45 AM',
      interval: '04:45 AM – 05:15 AM',
      icon: Sunrise,
    },
    {
      id: 'dhuhr',
      name: 'Dhuhr',
      time: times?.dhuhr ? formatTime(times.dhuhr) : '12:15 PM',
      interval: '12:15 PM – 03:30 PM',
      icon: Sun,
    },
    {
      id: 'asr',
      name: 'Asr',
      time: times?.asr ? formatTime(times.asr) : '03:45 PM',
      interval: '03:45 PM – 05:30 PM',
      icon: Sun,
    },
    {
      id: 'maghrib',
      name: 'Maghrib',
      time: times?.maghrib ? formatTime(times.maghrib) : '05:48 PM',
      interval: '05:48 PM – 06:45 PM',
      icon: Sunset,
    },
    {
      id: 'isha',
      name: 'Esha',
      time: times?.isha ? formatTime(times.isha) : '07:12 PM',
      interval: '07:12 PM – 09:15 PM',
      icon: Moon,
    },
  ];

  const cityLabel = location?.city ? `${location.city}, ${location.country || 'Sanctuary'}` : 'Al Safa area, Dubai';

  return (
    <div className="min-h-screen bg-[#F5F7F6] text-[#030303] font-['Poppins',sans-serif] pb-24 select-none">

      {/* ── Top Bar with View Mode Switcher for Preview & Polish ── */}
      <header className="sticky top-0 z-40 bg-[#007054] px-4 py-2.5 text-white shadow-md flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="h-6 w-6 rounded-full bg-white/20 grid place-items-center text-xs font-bold">
            🕌
          </div>
          <span className="text-sm font-bold tracking-tight">Dhikrly Android</span>
          <span className="text-[10px] uppercase tracking-wider bg-white/20 px-2 py-0.5 rounded-full font-semibold">
            Fresh Look
          </span>
        </div>

        {/* View Mode Switcher Pills */}
        <div className="flex items-center gap-1 bg-black/20 p-0.5 rounded-full text-xs font-medium">
          <button
            type="button"
            onClick={() => setActiveTab('salah')}
            className={`px-3 py-1 rounded-full transition-all cursor-pointer ${
              activeTab === 'salah' ? 'bg-white text-[#007054] font-bold shadow-xs' : 'text-white/80 hover:text-white'
            }`}
          >
            Ṣalāh
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className={`px-3 py-1 rounded-full transition-all cursor-pointer ${
              activeTab === 'dashboard' ? 'bg-white text-[#007054] font-bold shadow-xs' : 'text-white/80 hover:text-white'
            }`}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('welcome')}
            className={`px-3 py-1 rounded-full transition-all cursor-pointer ${
              activeTab === 'welcome' ? 'bg-white text-[#007054] font-bold shadow-xs' : 'text-white/80 hover:text-white'
            }`}
          >
            Welcome
          </button>
        </div>
      </header>

      {/* ─────────────────────────────────────────────────────────────
          SCREEN 1: WELCOME / ONBOARDING SPLASH (Matching User Image 1, Left Screen)
      ───────────────────────────────────────────────────────────── */}
      {activeTab === 'welcome' && (
        <div className="relative min-h-[calc(100vh-48px)] bg-gradient-to-b from-[#004D3A] via-[#007054] to-[#041D1C] text-white flex flex-col justify-between p-6 overflow-hidden">
          {/* Subtle Islamic Arch Silhouette & Hanging Lanterns */}
          <div className="absolute inset-0 pointer-events-none opacity-20 flex flex-col items-center">
            {/* Hanging Lanterns SVG */}
            <svg className="w-full max-w-sm h-48 text-[#DDB771]" viewBox="0 0 400 200" fill="currentColor">
              <path d="M 50,0 L 50,60 M 50,60 L 40,80 L 60,80 Z M 40,80 L 40,120 L 60,120 L 60,80 Z M 50,120 L 50,140" stroke="currentColor" strokeWidth="2" fill="none" />
              <circle cx="50" cy="100" r="10" fill="#DDB771" opacity="0.8" />
              <path d="M 350,0 L 350,45 M 350,45 L 340,65 L 360,65 Z M 340,65 L 340,105 L 360,105 L 360,65 Z M 350,105 L 350,125" stroke="currentColor" strokeWidth="2" fill="none" />
              <circle cx="350" cy="85" r="10" fill="#DDB771" opacity="0.8" />
              <path d="M 200,0 L 200,30 M 200,30 L 190,50 L 210,50 Z M 190,50 L 190,90 L 210,90 L 210,50 Z" stroke="currentColor" strokeWidth="2" fill="none" />
            </svg>
            {/* Grand Mosque Dome & Minarets Silhouette */}
            <svg className="w-full h-80 mt-auto text-white/10" viewBox="0 0 600 300" fill="currentColor">
              <path d="M 100,300 L 100,100 L 110,90 L 120,100 L 120,300 Z M 480,300 L 480,100 L 490,90 L 500,100 L 500,300 Z M 150,300 C 150,120 450,120 450,300 Z" />
            </svg>
          </div>

          {/* Top Brand Name */}
          <div className="relative z-10 pt-8 text-center">
            <h1 className="text-3xl font-extrabold tracking-tight text-white">Dhikrly</h1>
            <p className="text-xs text-white/70 font-medium tracking-widest uppercase mt-1">
              Islamic Sanctuary
            </p>
          </div>

          {/* Center Graphic Glow */}
          <div className="relative z-10 my-auto text-center flex flex-col items-center">
            <div className="h-32 w-32 rounded-full bg-white/10 backdrop-blur-md border border-white/20 grid place-items-center shadow-2xl">
              <span className="text-5xl">🕌</span>
            </div>
          </div>

          {/* Bottom Card Content */}
          <div className="relative z-10 pb-6 text-center max-w-sm mx-auto w-full">
            <h2 className="text-2xl font-extrabold text-white leading-tight">
              Stay Connected<br />with Ṣalāh
            </h2>
            <p className="text-xs text-white/80 mt-2 font-normal leading-relaxed">
              Never miss a prayer. Get accurate astronomical prayer times, live countdowns &amp; authentic Sunnah adhkār.
            </p>

            <button
              type="button"
              onClick={() => setActiveTab('salah')}
              className="mt-6 w-full py-4 rounded-full bg-white text-[#007054] text-sm font-bold shadow-xl hover:bg-gray-100 active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Start Now</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onOpenAuth}
              className="mt-4 text-xs font-medium text-white/80 hover:text-white transition-colors cursor-pointer"
            >
              Already have an Account? <span className="underline font-bold text-white">Log in</span>
            </button>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          SCREEN 2: FRESH DASHBOARD (Matching User Image 1, Middle Screen)
      ───────────────────────────────────────────────────────────── */}
      {activeTab === 'dashboard' && (
        <div className="p-4 space-y-4 max-w-md mx-auto">
          {/* Header with Greeting & Location */}
          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-full bg-[#007054]/10 border border-[#007054]/30 grid place-items-center text-lg font-bold text-[#007054]">
                👤
              </div>
              <div>
                <h2 className="text-base font-bold text-[#030303] leading-none">
                  Assalamu’alaikum!
                </h2>
                <div className="flex items-center gap-1 text-[11px] text-[#757575] mt-1">
                  <MapPin className="h-3 w-3 text-[#007054]" />
                  <span>{cityLabel}</span>
                </div>
              </div>
            </div>

            {/* Notification Bell */}
            <button
              type="button"
              onClick={triggerNativeTestNotification}
              title="Test Native Notification"
              className="h-10 w-10 rounded-full bg-white border border-gray-200 shadow-xs grid place-items-center relative hover:bg-gray-50 transition-colors cursor-pointer"
            >
              <Bell className="h-4 w-4 text-[#030303]" />
              <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-[#007054] ring-2 ring-white" />
            </button>
          </div>

          {notificationSent && (
            <div className="p-3 bg-[#007054]/10 border border-[#007054]/30 rounded-2xl text-xs text-[#007054] font-medium flex items-center gap-2 animate-fade-in">
              <Check className="h-4 w-4 text-[#007054]" />
              <span>Native notification dispatched to your Android status tray!</span>
            </div>
          )}

          {/* Circular Story / Quick Access Pills */}
          <div className="flex items-center gap-3 overflow-x-auto pb-1 no-scrollbar pt-1">
            {[
              { label: 'Ṣalāh', icon: '🕌', active: true, href: '/salah' },
              { label: 'Qur’an', icon: '📖', active: false, href: '/quran' },
              { label: 'Adhkār', icon: '🤲', active: false, href: '/adhkar' },
              { label: '10k Tasbīḥ', icon: '📿', active: false, href: '/tasbeeh' },
              { label: 'Makkah', icon: '🕋', active: false, isLive: true, href: '/masjids' },
            ].map((pill, i) => (
              <Link
                key={i}
                href={pill.href}
                className="flex flex-col items-center gap-1.5 shrink-0 no-underline"
              >
                <div className="relative">
                  <div
                    className={`h-14 w-14 rounded-full grid place-items-center text-xl shadow-xs transition-transform active:scale-95 ${
                      pill.active
                        ? 'bg-[#007054] text-white ring-3 ring-[#007054]/20'
                        : 'bg-white border border-gray-200 text-[#030303]'
                    }`}
                  >
                    {pill.icon}
                  </div>
                  {pill.isLive && (
                    <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 bg-red-600 text-white text-[8px] font-black uppercase px-1.5 py-0.2 rounded-full ring-1 ring-white">
                      Live
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-medium text-[#757575]">{pill.label}</span>
              </Link>
            ))}
          </div>

          {/* Ramadan Moments Card */}
          <div className="relative bg-white rounded-3xl p-5 shadow-xs border border-gray-100 overflow-hidden">
            <div className="max-w-[65%] space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#007054]">
                <span>Ramaḍān Moments</span>
                <span>🌙</span>
              </div>
              <p className="text-xs text-[#757575] leading-relaxed">
                Embrace faith, patience, gratitude, and spiritual growth daily.
              </p>
              <Link
                href="/ramadan"
                className="inline-flex items-center gap-1.5 py-2 px-3.5 rounded-full bg-[#007054] text-white text-xs font-bold no-underline hover:bg-[#005a43] transition-colors"
              >
                <span>Ramaḍān Special</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Decorative Mosque Illustration */}
            <div className="absolute -right-2 -bottom-2 text-6xl opacity-90 pointer-events-none">
              🕌
            </div>
          </div>

          {/* Islamic Picture Card (Matching User Image 1, Middle Screen Photo Card) */}
          <div className="bg-white rounded-3xl overflow-hidden shadow-xs border border-gray-100">
            <div className="relative h-48 w-full bg-gradient-to-tr from-sky-400 via-sky-200 to-amber-100 flex items-center justify-center overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent z-10" />
              {/* Grand Mosque Graphic SVG */}
              <svg className="w-full h-full object-cover text-white/90 scale-110" viewBox="0 0 600 320" fill="currentColor">
                <path d="M 0,320 L 0,220 L 120,220 L 130,130 L 140,220 L 220,220 C 220,140 380,140 380,220 L 460,220 L 470,130 L 480,220 L 600,220 L 600,320 Z" />
                <circle cx="300" cy="180" r="45" fill="white" />
                <path d="M 240,220 C 240,160 360,160 360,220 Z" fill="#007054" opacity="0.3" />
                {/* Minarets */}
                <path d="M 60,320 L 60,80 L 70,60 L 80,80 L 80,320 Z" fill="white" />
                <path d="M 520,320 L 520,80 L 530,60 L 540,80 L 540,320 Z" fill="white" />
              </svg>

              <div className="absolute bottom-2 left-3 z-20 text-white">
                <span className="text-[10px] uppercase font-bold tracking-wider bg-black/40 backdrop-blur-md px-2 py-0.5 rounded-full">
                  Spotlight · Sheikh Zayed Grand Mosque
                </span>
              </div>
            </div>

            {/* Photo Card Footer */}
            <div className="p-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-full bg-emerald-100 border border-emerald-300 grid place-items-center text-xs font-bold text-emerald-800">
                  🧔🏻
                </div>
                <div>
                  <h4 className="text-xs font-bold text-[#030303] leading-none">
                    Aziz Added Islamic Picture
                  </h4>
                  <div className="flex items-center gap-1 text-[10px] text-[#757575] mt-1">
                    <MapPin className="h-2.5 w-2.5 text-[#007054]" />
                    <span>Dubai Marina</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setLikedPhoto(!likedPhoto)}
                className={`h-8 w-8 rounded-full grid place-items-center transition-colors cursor-pointer ${
                  likedPhoto ? 'text-red-500 bg-red-50' : 'text-gray-400 hover:text-gray-600 bg-gray-50'
                }`}
                title="Like Sanctuary Spotlight"
              >
                <Heart className={`h-4 w-4 ${likedPhoto ? 'fill-current text-red-500' : ''}`} />
              </button>
            </div>
          </div>

          {/* Daily Fasting Habit Tracker ("Do You Fast Today?") */}
          <div className="bg-white rounded-3xl p-5 shadow-xs border border-gray-100 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-[#030303]">Do You Fast Today?</h3>
                <p className="text-xs text-[#757575]">Build a fasting habit with Ramaḍān App</p>
              </div>
              <button
                type="button"
                onClick={() => setIsFasting(!isFasting)}
                className={`py-1.5 px-3 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  isFasting
                    ? 'bg-[#007054] text-white shadow-xs'
                    : 'bg-gray-100 text-[#757575] hover:bg-gray-200'
                }`}
              >
                {isFasting ? 'Fasting ✓' : 'Mark Fast'}
              </button>
            </div>

            {/* Day Progress Ruler */}
            <div className="pt-2">
              <div className="flex items-center justify-between text-[11px] font-semibold text-[#757575] mb-1">
                <span>Day {String(fastingDay).padStart(2, '0')}</span>
                <span>30 Days</span>
              </div>
              <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#007054] rounded-full transition-all duration-500"
                  style={{ width: `${(fastingDay / 30) * 100}%` }}
                />
              </div>

              {/* Ruler Tick Marks */}
              <div className="flex justify-between items-center px-1 mt-1.5 opacity-40">
                {Array.from({ length: 15 }).map((_, i) => (
                  <div
                    key={i}
                    className={`w-0.5 rounded-full ${i % 3 === 0 ? 'h-2 bg-[#007054]' : 'h-1 bg-gray-400'}`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Sanctuary Features & Tools Grid */}
          <div className="bg-white rounded-3xl p-5 shadow-xs border border-gray-100 space-y-3">
            <h3 className="text-xs font-bold text-[#030303] uppercase tracking-wider">
              Sanctuary Tools &amp; Khidmah
            </h3>
            <div className="grid grid-cols-3 gap-2.5">
              {[
                { title: '10k Tasbīḥ', icon: '📿', href: '/tasbeeh' },
                { title: 'Qibla', icon: '🧭', href: '/qibla' },
                { title: 'Sunnah', icon: '☀️', href: '/sunnah' },
                { title: 'Masjids', icon: '🕌', href: '/masjids' },
                { title: 'Qur’an', icon: '📖', href: '/quran' },
                { title: 'Settings', icon: '⚙️', href: '/settings' },
              ].map((tool, idx) => (
                <Link
                  key={idx}
                  href={tool.href}
                  className="flex flex-col items-center justify-center p-3 rounded-2xl bg-gray-50 hover:bg-[#007054]/10 hover:text-[#007054] transition-all no-underline text-[#030303] group border border-gray-100/80"
                >
                  <span className="text-2xl mb-1 group-hover:scale-110 transition-transform">
                    {tool.icon}
                  </span>
                  <span className="text-[11px] font-bold text-center leading-tight">
                    {tool.title}
                  </span>
                </Link>
              ))}
            </div>
          </div>

          {/* Quick Jump to Complete Ṣalāh Screen */}
          <button
            type="button"
            onClick={() => setActiveTab('salah')}
            className="w-full py-3.5 px-4 rounded-2xl bg-white border border-gray-200 text-xs font-bold text-[#007054] shadow-xs hover:bg-gray-50 flex items-center justify-center gap-2 cursor-pointer transition-all"
          >
            <span>View Ṣalāh Radial Countdown &amp; Prayer Times</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          SCREEN 3: MINIMAL PRAYER EXPERIENCE (Matching User Image 1, Right Screen)
      ───────────────────────────────────────────────────────────── */}
      {activeTab === 'salah' && (
        <div className="max-w-md mx-auto">
          {/* Top Half: Scenic Mosque Hero with Radial Gauge / Dial */}
          <div className="relative bg-gradient-to-b from-[#2E86AB] via-[#56A3C4] to-[#F5F7F6] pt-6 pb-8 px-4 text-white overflow-hidden text-center">
            {/* Background Mosque Silhouette */}
            <div className="absolute inset-0 pointer-events-none opacity-25 flex items-end justify-center">
              <svg className="w-full h-48 text-white" viewBox="0 0 500 200" fill="currentColor">
                <path d="M 50,200 L 50,80 L 60,70 L 70,80 L 70,200 Z M 430,200 L 430,80 L 440,70 L 450,80 L 450,200 Z M 100,200 C 100,60 400,60 400,200 Z" />
              </svg>
            </div>

            {/* Back to Home Button */}
            <div className="relative z-10 flex items-center justify-between mb-2">
              <button
                type="button"
                onClick={() => setActiveTab('dashboard')}
                className="h-9 w-9 rounded-full bg-white/20 backdrop-blur-md grid place-items-center text-white hover:bg-white/30 transition-colors cursor-pointer"
                title="Back to Dashboard"
              >
                ←
              </button>

              <h2 className="text-base font-bold text-white tracking-wide">
                Next Prayer Time
              </h2>

              <button
                type="button"
                onClick={triggerNativeTestNotification}
                className="h-9 w-9 rounded-full bg-white/20 backdrop-blur-md grid place-items-center text-white hover:bg-white/30 transition-colors cursor-pointer"
                title="Notification Settings"
              >
                <Bell className="h-4 w-4" />
              </button>
            </div>

            {/* The Semi-Circular Radial Dial / Gauge */}
            <div className="relative z-10 my-4 flex flex-col items-center">
              <div className="relative w-64 h-36 flex items-end justify-center">
                {/* SVG Semi-Circle Arch */}
                <svg className="w-64 h-32 overflow-visible" viewBox="0 0 200 100">
                  {/* Background Track with Dotted Ticks */}
                  <path
                    d="M 20 100 A 80 80 0 0 1 180 100"
                    fill="none"
                    stroke="rgba(255, 255, 255, 0.3)"
                    strokeWidth="8"
                    strokeDasharray="3 5"
                    strokeLinecap="round"
                  />
                  {/* Active Progress Arc */}
                  <path
                    d="M 20 100 A 80 80 0 0 1 120 28"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="8"
                    strokeLinecap="round"
                  />
                  {/* Glowing Marker Dot */}
                  <circle cx="120" cy="28" r="6" fill="#DDB771" stroke="#FFFFFF" strokeWidth="2" />
                </svg>

                {/* Center Dial Text (Upcoming Prayer & Countdown) */}
                <div className="absolute inset-x-0 bottom-1 flex flex-col items-center text-center">
                  <div className="flex items-center gap-1 text-[11px] text-white/80 font-medium">
                    <MapPin className="h-3 w-3 text-white" />
                    <span>{cityLabel}</span>
                  </div>
                  <span className="text-3xl font-black tracking-tight text-white mt-0.5">
                    {times?.maghrib ? formatTime(times.maghrib) : '05:48 PM'}
                  </span>
                  <span className="text-[10px] uppercase tracking-wider text-white/90 font-bold bg-white/20 px-2.5 py-0.5 rounded-full mt-1">
                    Maghrib in 34 mins
                  </span>
                </div>
              </div>

              {/* Bottom Gauge Milestones (Fajr & Iftar Times) */}
              <div className="w-full max-w-xs flex items-center justify-between mt-3 text-xs text-white/90 font-medium px-2">
                <div className="flex items-center gap-1.5">
                  <Sunrise className="h-4 w-4 text-[#DDB771]" />
                  <div className="text-left">
                    <span className="text-[10px] text-white/70 block leading-none">Fajr</span>
                    <span className="font-bold text-xs">{times?.fajr ? formatTime(times.fajr) : '04:45 AM'}</span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <div className="text-right">
                    <span className="text-[10px] text-white/70 block leading-none">Iftar / Maghrib</span>
                    <span className="font-bold text-xs">{times?.maghrib ? formatTime(times.maghrib) : '05:48 PM'}</span>
                  </div>
                  <Sunset className="h-4 w-4 text-[#DDB771]" />
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Half: Elevated Crisp White Rounded Sheet (Matching Screen 3 List) */}
          <div className="bg-white rounded-t-[32px] -mt-4 shadow-xl border-t border-gray-100 p-5 space-y-3 relative z-20">
            <div className="h-1 w-12 rounded-full bg-gray-200 mx-auto -mt-1 mb-3" />

            <div className="flex items-center justify-between mb-1">
              <h3 className="text-sm font-extrabold text-[#030303] tracking-tight">
                Daily Ṣalāh Schedule
              </h3>
              <span className="text-[11px] font-semibold text-[#007054] bg-[#007054]/10 px-2.5 py-0.5 rounded-full">
                Exact Azān Alerts
              </span>
            </div>

            {/* Connected Vertical Timeline of the 5 Prayers */}
            <div className="relative pl-6 space-y-2">
              {/* Vertical Connecting Line */}
              <div className="absolute left-2.5 top-3 bottom-3 w-0.5 bg-gray-100" />

              {prayerList.map((prayer) => {
                const IconComponent = prayer.icon;
                const hasAlarm = alarmStates[prayer.id] ?? true;

                return (
                  <div
                    key={prayer.id}
                    className="relative bg-white rounded-2xl p-3 border border-gray-100 shadow-2xs flex items-center justify-between hover:border-gray-200 transition-all"
                  >
                    {/* Vertical Timeline Active Dot */}
                    <div className="absolute -left-6 top-1/2 -translate-y-1/2 h-3 w-3 rounded-full bg-[#007054] ring-4 ring-white" />

                    {/* Prayer Info */}
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-xl bg-gray-50 border border-gray-100 grid place-items-center text-[#007054]">
                        <IconComponent className="h-4 w-4 text-[#007054]" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-[#030303]">{prayer.name}</h4>
                        <p className="text-[11px] text-[#757575] font-medium">{prayer.interval}</p>
                      </div>
                    </div>

                    {/* Speaker Toggle Button */}
                    <button
                      type="button"
                      onClick={() => toggleAlarm(prayer.id)}
                      className={`h-9 w-9 rounded-full grid place-items-center transition-colors cursor-pointer ${
                        hasAlarm
                          ? 'text-[#007054] bg-[#007054]/10 hover:bg-[#007054]/20'
                          : 'text-gray-400 bg-gray-100 hover:bg-gray-200'
                      }`}
                      title={`Toggle Azan for ${prayer.name}`}
                    >
                      {hasAlarm ? (
                        <Volume2 className="h-4 w-4 text-[#007054]" />
                      ) : (
                        <VolumeX className="h-4 w-4 text-gray-400" />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Bottom Switcher / Subtle link */}
      <div className="text-center pt-8 pb-12">
        <button
          type="button"
          onClick={() => {
            localStorage.setItem('dhikrly_android_view_pref', 'classic');
            window.location.reload();
          }}
          className="text-[11px] text-[#757575] hover:text-[#007054] underline font-medium cursor-pointer"
        >
          Switch to Desktop Web View
        </button>
      </div>

      {/* ── Fixed Android Bottom Navigation Dock ── */}
      <nav
        className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-sm grid grid-cols-4 gap-1 rounded-2xl border border-gray-200/80 bg-white/95 p-1.5 shadow-xl backdrop-blur-md"
        aria-label="Android navigation"
      >
        <button
          type="button"
          onClick={() => setActiveTab('salah')}
          className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[10px] font-bold transition-all cursor-pointer ${
            activeTab === 'salah'
              ? 'bg-[#007054] text-white shadow-xs'
              : 'text-[#757575] hover:text-[#030303]'
          }`}
        >
          <span>🕌</span>
          <span>Ṣalāh</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('dashboard')}
          className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[10px] font-bold transition-all cursor-pointer ${
            activeTab === 'dashboard'
              ? 'bg-[#007054] text-white shadow-xs'
              : 'text-[#757575] hover:text-[#030303]'
          }`}
        >
          <span>🏠</span>
          <span>Home</span>
        </button>

        <Link
          href="/quran"
          className="flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[10px] font-bold text-[#757575] hover:text-[#030303] transition-all no-underline"
        >
          <span>📖</span>
          <span>Qur’an</span>
        </Link>

        <Link
          href="/adhkar"
          className="flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[10px] font-bold text-[#757575] hover:text-[#030303] transition-all no-underline"
        >
          <span>🤲</span>
          <span>Adhkār</span>
        </Link>
      </nav>

    </div>
  );
}
