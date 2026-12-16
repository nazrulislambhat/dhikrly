import { describe, expect, it } from 'vitest';
import { calculatePrayerTimes } from '@/lib/prayerTimes';
import {
  formatPeriodCountdown,
  getSidebarFollowsTime,
  resolveDayPeriod,
  setSidebarFollowsTime,
} from './dayPeriod';
import type { PrayerTimesResult, SalahLocation } from '@/types/salah';

const BENGALURU: SalahLocation = {
  lat: 12.9716,
  lng: 77.5946,
  city: 'Bengaluru',
  country: 'India',
  timezone: 'Asia/Kolkata',
};

function makeDayTimes(year: number, month: number, day: number): PrayerTimesResult {
  // Build deterministic UTC+05:30 dates (e.g. 2026-12-15 Tue or 2026-12-18 Fri in IST)
  const at = (h: number, m: number) =>
    new Date(Date.UTC(year, month - 1, day, h - 5, m - 30, 0, 0));
  return {
    fajr: at(5, 12),
    sunrise: at(6, 30),
    dhuhr: at(12, 15),
    asr: at(15, 34),
    maghrib: at(17, 56),
    isha: at(19, 13),
    lastThirdOfNight: at(2, 47),
  };
}

function makeTomorrowTimes(year: number, month: number, day: number): PrayerTimesResult {
  const base = makeDayTimes(year, month, day);
  return {
    ...base,
    fajr: new Date(base.fajr.getTime() + 60_000), // 5:13 AM next morning
  };
}

const istAt = (y: number, m: number, d: number, h: number, min: number, s = 0) =>
  new Date(Date.UTC(y, m - 1, d, h - 5, min - 30, s, 0));

describe('resolveDayPeriod', () => {
  const todayTimes = makeDayTimes(2026, 12, 15); // Tuesday
  const tomorrowTimes = makeTomorrowTimes(2026, 12, 16);

  it('resolves Fajr from Fajr time up to 1ms before sunrise', () => {
    const start = resolveDayPeriod({
      now: todayTimes.fajr,
      todayTimes,
      tomorrowTimes,
      timezone: 'Asia/Kolkata',
    });
    expect(start.period).toBe('fajr');
    expect(start.heading).toBe('Fajr');
    expect(start.nextPeriod).toBe('duha');
    expect(start.untilText).toBe('until sunrise at 6:30');
    expect(start.bandText).toBe('Sunrise in 1 hr 18 min');

    const mid = resolveDayPeriod({
      now: istAt(2026, 12, 15, 5, 40),
      todayTimes,
      tomorrowTimes,
      timezone: 'Asia/Kolkata',
    });
    expect(mid.bandText).toBe('Sunrise in 50 min');

    const beforeSunrise = resolveDayPeriod({
      now: new Date(todayTimes.sunrise.getTime() - 1),
      todayTimes,
      tomorrowTimes,
      timezone: 'Asia/Kolkata',
    });
    expect(beforeSunrise.period).toBe('fajr');
  });

  it('switches cleanly from Fajr to Duha at sunrise boundary', () => {
    const atSunrise = resolveDayPeriod({
      now: todayTimes.sunrise,
      todayTimes,
      tomorrowTimes,
      timezone: 'Asia/Kolkata',
    });
    expect(atSunrise.period).toBe('duha');
    expect(atSunrise.heading).toBe('Ḍuḥā');
    expect(atSunrise.nextPeriod).toBe('dhuhr');
    expect(atSunrise.untilText).toBe('until Dhuhr at 12:15');

    const atNine = resolveDayPeriod({
      now: istAt(2026, 12, 15, 9, 0),
      todayTimes,
      tomorrowTimes,
      timezone: 'Asia/Kolkata',
    });
    expect(atNine.bandText).toBe('Dhuhr in 3 hr 15 min');
  });

  it('switches cleanly from Duha to Dhuhr and shows 3:01 PM as in mockup', () => {
    const justBefore = resolveDayPeriod({
      now: new Date(todayTimes.dhuhr.getTime() - 1),
      todayTimes,
      tomorrowTimes,
      timezone: 'Asia/Kolkata',
    });
    expect(justBefore.period).toBe('duha');

    const atDhuhr = resolveDayPeriod({
      now: todayTimes.dhuhr,
      todayTimes,
      tomorrowTimes,
      timezone: 'Asia/Kolkata',
    });
    expect(atDhuhr.period).toBe('dhuhr');
    expect(atDhuhr.heading).toBe('Dhuhr');
    expect(atDhuhr.nextPeriod).toBe('asr');
    expect(atDhuhr.untilText).toBe('until Asr at 3:34');

    const at301 = resolveDayPeriod({
      now: istAt(2026, 12, 15, 15, 1),
      todayTimes,
      tomorrowTimes,
      timezone: 'Asia/Kolkata',
    });
    expect(at301.bandText).toBe('Asr in 33 min');
  });

  it('switches cleanly to Asr, Maghrib, and Isha across every boundary', () => {
    const asr = resolveDayPeriod({
      now: istAt(2026, 12, 15, 16, 30),
      todayTimes,
      tomorrowTimes,
      timezone: 'Asia/Kolkata',
    });
    expect(asr.period).toBe('asr');
    expect(asr.heading).toBe('Asr');
    expect(asr.nextPeriod).toBe('maghrib');
    expect(asr.untilText).toBe('until Maghrib at 5:56');
    expect(asr.bandText).toBe('Maghrib in 1 hr 26 min');

    const beforeMaghrib = resolveDayPeriod({
      now: new Date(todayTimes.maghrib.getTime() - 1),
      todayTimes,
      tomorrowTimes,
      timezone: 'Asia/Kolkata',
    });
    expect(beforeMaghrib.period).toBe('asr');

    const maghrib = resolveDayPeriod({
      now: istAt(2026, 12, 15, 18, 20),
      todayTimes,
      tomorrowTimes,
      timezone: 'Asia/Kolkata',
    });
    expect(maghrib.period).toBe('maghrib');
    expect(maghrib.heading).toBe('Maghrib');
    expect(maghrib.nextPeriod).toBe('isha');
    expect(maghrib.untilText).toBe('until Isha at 7:13');
    expect(maghrib.bandText).toBe('Isha in 53 min');

    const beforeIsha = resolveDayPeriod({
      now: new Date(todayTimes.isha.getTime() - 1),
      todayTimes,
      tomorrowTimes,
      timezone: 'Asia/Kolkata',
    });
    expect(beforeIsha.period).toBe('maghrib');

    const ishaTenPm = resolveDayPeriod({
      now: istAt(2026, 12, 15, 22, 0),
      todayTimes,
      tomorrowTimes,
      timezone: 'Asia/Kolkata',
    });
    expect(ishaTenPm.period).toBe('isha');
    expect(ishaTenPm.heading).toBe('Isha');
    expect(ishaTenPm.nextPeriod).toBe('fajr');
    expect(ishaTenPm.untilText).toBe('until Fajr at 5:13');
    expect(ishaTenPm.bandText).toBe('Fajr in 7 hr 13 min');
  });

  it('stays in Isha after midnight until today Fajr and then switches to Fajr', () => {
    const wedTimes = makeDayTimes(2026, 12, 16);
    const thuTimes = makeTomorrowTimes(2026, 12, 17);

    // 12:30 AM past midnight: still Isha, counting down to SAME DAY Fajr (5:12)
    const afterMidnight = resolveDayPeriod({
      now: istAt(2026, 12, 16, 0, 30),
      todayTimes: wedTimes,
      tomorrowTimes: thuTimes,
      timezone: 'Asia/Kolkata',
    });
    expect(afterMidnight.period).toBe('isha');
    expect(afterMidnight.heading).toBe('Isha');
    expect(afterMidnight.nextPeriod).toBe('fajr');
    expect(afterMidnight.nextTargetTime.getTime()).toBe(wedTimes.fajr.getTime());
    expect(afterMidnight.untilText).toBe('until Fajr at 5:12');
    expect(afterMidnight.bandText).toBe('Fajr in 4 hr 42 min');

    // 1ms before Fajr -> still Isha
    const preFajr = resolveDayPeriod({
      now: new Date(wedTimes.fajr.getTime() - 1),
      todayTimes: wedTimes,
      tomorrowTimes: thuTimes,
      timezone: 'Asia/Kolkata',
    });
    expect(preFajr.period).toBe('isha');

    // Exact Fajr time -> switches to Fajr
    const atFajr = resolveDayPeriod({
      now: wedTimes.fajr,
      todayTimes: wedTimes,
      tomorrowTimes: thuTimes,
      timezone: 'Asia/Kolkata',
    });
    expect(atFajr.period).toBe('fajr');
    expect(atFajr.nextPeriod).toBe('duha');
  });

  it('shows Jumuʿah instead of Dhuhr on Fridays and counts down to masjid khutbah time', () => {
    // 2026-12-18 is a Friday
    const friTimes = makeDayTimes(2026, 12, 18);
    const satTimes = makeTomorrowTimes(2026, 12, 19);

    // Friday morning Duha without custom masjid time
    const duhaNoMasjid = resolveDayPeriod({
      now: istAt(2026, 12, 18, 11, 30),
      todayTimes: friTimes,
      tomorrowTimes: satTimes,
      timezone: 'Asia/Kolkata',
    });
    expect(duhaNoMasjid.isFriday).toBe(true);
    expect(duhaNoMasjid.period).toBe('duha');
    expect(duhaNoMasjid.nextLabel).toBe('Jumuʿah');
    expect(duhaNoMasjid.untilText).toBe('until Jumuʿah at 12:15');
    expect(duhaNoMasjid.bandText).toBe('Jumuʿah in 45 min');

    // Friday morning Duha WITH masjid khutbah time at 13:15
    const duhaWithKhutbah = resolveDayPeriod({
      now: istAt(2026, 12, 18, 11, 45),
      todayTimes: friTimes,
      tomorrowTimes: satTimes,
      timezone: 'Asia/Kolkata',
      fridayKhutbahTime: '13:15',
    });
    expect(duhaWithKhutbah.period).toBe('duha');
    expect(duhaWithKhutbah.untilText).toBe('until Jumuʿah at 1:15');
    expect(duhaWithKhutbah.bandText).toBe('Jumuʿah in 1 hr 30 min');

    // Friday during Dhuhr window -> heading is Jumuʿah
    const friJumuah = resolveDayPeriod({
      now: istAt(2026, 12, 18, 13, 30),
      todayTimes: friTimes,
      tomorrowTimes: satTimes,
      timezone: 'Asia/Kolkata',
      fridayKhutbahTime: '13:15',
    });
    expect(friJumuah.period).toBe('dhuhr');
    expect(friJumuah.heading).toBe('Jumuʿah');
    expect(friJumuah.nextPeriod).toBe('asr');
    expect(friJumuah.untilText).toBe('until Asr at 3:34');
  });

  it('formats countdowns cleanly across minutes and hours', () => {
    expect(formatPeriodCountdown(0)).toBe('now');
    expect(formatPeriodCountdown(25_000)).toBe('1 min');
    expect(formatPeriodCountdown(33 * 60_000)).toBe('33 min');
    expect(formatPeriodCountdown(60 * 60_000)).toBe('1 hr');
    expect(formatPeriodCountdown((3 * 60 + 15) * 60_000)).toBe('3 hr 15 min');
  });

  it('integrates with calculatePrayerTimes for real coordinates across all 6 periods', async () => {
    const day = new Date(Date.UTC(2026, 11, 15, 6, 0, 0));
    const nextDay = new Date(Date.UTC(2026, 11, 16, 6, 0, 0));
    const tToday = await calculatePrayerTimes(BENGALURU, day, 'Karachi', 'Standard');
    const tTomorrow = await calculatePrayerTimes(BENGALURU, nextDay, 'Karachi', 'Standard');

    const probe = (ms: number) =>
      resolveDayPeriod({
        now: new Date(ms),
        todayTimes: tToday,
        tomorrowTimes: tTomorrow,
        timezone: BENGALURU.timezone,
      }).period;

    expect(probe(tToday.fajr.getTime() - 60_000)).toBe('isha');
    expect(probe(tToday.fajr.getTime() + 60_000)).toBe('fajr');
    expect(probe(tToday.sunrise.getTime() + 60_000)).toBe('duha');
    expect(probe(tToday.dhuhr.getTime() + 60_000)).toBe('dhuhr');
    expect(probe(tToday.asr.getTime() + 60_000)).toBe('asr');
    expect(probe(tToday.maghrib.getTime() + 60_000)).toBe('maghrib');
    expect(probe(tToday.isha.getTime() + 60_000)).toBe('isha');
  });

  it('persists Sidebar follows the time preference defaulting to true', () => {
    const store = new Map<string, string>();
    const prevWin = globalThis.window;
    const prevLs = (globalThis as { localStorage?: Storage }).localStorage;

    const fakeStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => store.delete(k),
      clear: () => store.clear(),
      key: () => null,
      length: 0,
    } as Storage;

    Object.defineProperty(globalThis, 'window', {
      value: { dispatchEvent: () => true },
      configurable: true,
    });
    Object.defineProperty(globalThis, 'localStorage', {
      value: fakeStorage,
      configurable: true,
    });

    try {
      expect(getSidebarFollowsTime()).toBe(true);
      setSidebarFollowsTime(false);
      expect(getSidebarFollowsTime()).toBe(false);
      setSidebarFollowsTime(true);
      expect(getSidebarFollowsTime()).toBe(true);
    } finally {
      Object.defineProperty(globalThis, 'window', { value: prevWin, configurable: true });
      Object.defineProperty(globalThis, 'localStorage', { value: prevLs, configurable: true });
    }
  });
});
