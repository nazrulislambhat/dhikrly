'use client';

import Link from 'next/link';
import type { DayLog, PrayerName, PrayerTimesResult, SalahLocation } from '@/types/salah';
import { PRAYERS, PRAYER_LABELS } from '@/types/salah';
import { formatTime } from '@/lib/prayerTimes';
import { isPrayed } from '@/lib/salahStorage';
import { KhatamStar, type StarStateVariant } from '@/components/zellige/KhatamStar';

interface PrayerTileRowProps {
  times: PrayerTimesResult | null;
  location: SalahLocation | null;
  now: Date;
  nextPrayer: PrayerName;
  dayLog?: DayLog | null;
  onTogglePrayer?: (prayer: PrayerName) => void;
  showPhoneQiblaTile?: boolean;
}

const KAABA_LAT = 21.4225;
const KAABA_LNG = 39.8262;

function computeQiblaBearing(lat: number, lng: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const toDeg = (rad: number) => (rad * 180) / Math.PI;
  const phi1 = toRad(lat);
  const phi2 = toRad(KAABA_LAT);
  const dLambda = toRad(KAABA_LNG - lng);
  const y = Math.sin(dLambda) * Math.cos(phi2);
  const x =
    Math.cos(phi1) * Math.sin(phi2) -
    Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLambda);
  const deg = (toDeg(Math.atan2(y, x)) + 360) % 360;
  return Math.round(deg);
}

function compassDirection(deg: number): string {
  const dirs = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
  return dirs[Math.round(deg / 45) % 8] ?? 'north';
}

function formatRelativeMinutes(target: Date, now: Date): string {
  const diffMin = Math.max(0, Math.round((target.getTime() - now.getTime()) / 60_000));
  if (diffMin < 60) return `in ${diffMin} min`;
  const hrs = Math.floor(diffMin / 60);
  const mins = diffMin % 60;
  return mins > 0 ? `in ${hrs}h ${mins}m` : `in ${hrs}h`;
}

export function PrayerTileRow({
  times,
  location,
  now,
  nextPrayer,
  dayLog,
  onTogglePrayer,
  showPhoneQiblaTile = true,
}: PrayerTileRowProps) {
  const qiblaDeg = location ? computeQiblaBearing(location.lat, location.lng) : null;
  const qiblaDir = qiblaDeg !== null ? compassDirection(qiblaDeg) : null;

  return (
    <div>
      {/* Desktop 5-tile row; Phone 2x3 grid with Mint Qibla tile as 6th */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 md:gap-4">
        {PRAYERS.map((prayer) => {
          const status = dayLog?.prayers?.[prayer] ?? null;
          const prayed = isPrayed(status);
          const missed = status === 'missed';
          const isNext = !prayed && !missed && nextPrayer === prayer;

          const tileClass = prayed
            ? 'z-tile z-tile--cobalt'
            : isNext
              ? 'z-tile z-tile--saffron'
              : 'z-tile';

          const starState: StarStateVariant = prayed
            ? 'next'
            : isNext
              ? 'brand'
              : missed
                ? 'missed'
                : 'later';

          const starFill = isNext ? 'var(--on-saffron)' : undefined;

          const prayerDate = times?.[prayer] ?? null;
          const timeText =
            prayerDate && location
              ? formatTime(prayerDate, location.timezone)
              : '—';

          let metaLine = timeText;
          if (prayed) {
            metaLine = `${timeText}, prayed`;
          } else if (missed) {
            metaLine = `${timeText}, missed`;
          } else if (isNext && prayerDate) {
            metaLine = `${timeText}, ${formatRelativeMinutes(prayerDate, now)}`;
          }

          const content = (
            <>
              <div className="flex items-start justify-between gap-2">
                <KhatamStar
                  state={starState}
                  fill={starFill}
                  size={36}
                  className="md:!w-10 md:!h-10"
                />
              </div>

              <div className="mt-4 md:mt-5">
                <div className="font-display text-[19px] md:text-[24px] leading-[1.2] font-semibold">
                  {PRAYER_LABELS[prayer].en}
                </div>
                <div
                  suppressHydrationWarning
                  className={`text-[13px] md:text-[14px] leading-[1.35] mt-1 z-num ${
                    prayed || isNext ? 'opacity-90' : missed ? 'text-garnet font-medium' : 'text-ink-subtle'
                  }`}
                >
                  {metaLine}
                </div>
              </div>
            </>
          );

          if (onTogglePrayer) {
            return (
              <button
                key={prayer}
                type="button"
                onClick={() => onTogglePrayer(prayer)}
                aria-pressed={prayed}
                aria-label={`${PRAYER_LABELS[prayer].en}, ${metaLine}. Tap to ${prayed ? 'clear' : 'mark prayed'}`}
                className={`${tileClass} !p-[16px] md:!p-[18px] min-h-[118px] md:min-h-[150px] flex flex-col justify-between text-left cursor-pointer transition-opacity hover:opacity-95`}
              >
                {content}
              </button>
            );
          }

          return (
            <Link
              key={prayer}
              href="/salah"
              className={`${tileClass} !p-[16px] md:!p-[18px] min-h-[118px] md:min-h-[150px] flex flex-col justify-between no-underline transition-opacity hover:opacity-95`}
            >
              {content}
            </Link>
          );
        })}

        {showPhoneQiblaTile && (
          <Link
            href="/qibla"
            className="md:hidden rounded-[22px] bg-mint text-white p-4 min-h-[118px] flex flex-col justify-between no-underline"
          >
            <KhatamStar fill="#ffffff" stroke="none" strokeWidth={0} size={36} />
            <div className="mt-4">
              <div className="font-display text-[20px] leading-[1.2] font-bold text-white">
                Qibla
              </div>
              <div suppressHydrationWarning className="text-[13px] font-medium text-white/95 z-num mt-0.5">
                {qiblaDeg !== null && qiblaDir ? `${qiblaDeg}° ${qiblaDir}` : 'Open compass'}
              </div>
            </div>
          </Link>
        )}
      </div>
    </div>
  );
}
