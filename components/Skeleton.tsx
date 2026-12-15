'use client';

import { Skeleton as AstryxSkeleton } from '@astryxdesign/core/Skeleton';
import { VStack } from '@astryxdesign/core/VStack';

interface SkeletonProps {
  /** Size and shape with token-backed utilities, e.g. `h-10 w-28`. */
  className?: string;
}

/**
 * A loading placeholder. Astryx draws it (theme colour, a gentle pulse that
 * stops under reduced motion); callers size it with utilities.
 */
export function Skeleton({ className = '' }: SkeletonProps) {
  return <AstryxSkeleton aria-hidden="true" className={className} />;
}

/**
 * Page header placeholder: title and one line of description.
 */
export function PageHeaderSkeleton() {
  return (
    <div className="mb-8 space-y-3">
      <Skeleton className="h-10 w-72 sm:w-96 rounded-2xl" />
      <Skeleton className="h-4 w-full max-w-xl rounded-lg" />
    </div>
  );
}

/**
 * Ṣalāh placeholder: the dial panel, the tab strip and the five prayer cards.
 */
export function PrayerCardSkeleton() {
  return (
    <VStack gap={6}>
      <Skeleton className="h-64 w-full rounded-2xl" />
      <Skeleton className="h-10 w-72 rounded-lg" />
      <VStack gap={3}>
        {[1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} className="h-36 w-full rounded-2xl" />
        ))}
      </VStack>
    </VStack>
  );
}

/**
 * Skeleton for Quran Reader Mode Ayah cards.
 */
export function AyahReaderSkeleton({ count = 4 }: { count?: number }) {
  return (
    <VStack gap={0}>
      {Array.from({ length: count }).map((_, index) => (
        <VStack key={index} gap={4} className="border-b border-[var(--color-border)] px-2 py-6 sm:px-4">
          <Skeleton className="h-4 w-12 rounded" />
          <VStack gap={3} hAlign="end">
            <Skeleton className="h-7 w-full rounded-lg" />
            <Skeleton className="h-7 w-4/5 rounded-lg" />
          </VStack>
          <VStack gap={2}>
            <Skeleton className="h-4 w-full rounded" />
            <Skeleton className="h-4 w-3/4 rounded" />
          </VStack>
        </VStack>
      ))}
    </VStack>
  );
}

/**
 * Skeleton for Mushaf Page View.
 */
export function MushafPageSkeleton() {
  return (
    <VStack
      gap={5}
      className="mx-auto min-h-[min(72vh,58rem)] w-[min(100%,46rem)] rounded-2xl border border-[var(--color-border)] p-6 sm:p-12"
    >
      <Skeleton className="mx-auto h-12 w-full max-w-sm rounded-xl" />
      {[94, 100, 88, 100, 94, 88, 100, 94, 88, 100].map((w, i) => (
        <Skeleton key={i} className={`ms-auto h-5 rounded ${w === 100 ? 'w-full' : w === 94 ? 'w-[94%]' : 'w-[88%]'}`} />
      ))}
    </VStack>
  );
}

/**
 * Skeleton for Adhkar items.
 */
export function AdhkarCardSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-3xl border border-[var(--app-line)] bg-[var(--app-surface)] p-6 shadow-xs"
        >
          <div className="flex items-start justify-between gap-4 mb-4">
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-44 rounded-md" />
              <Skeleton className="h-3.5 w-28 rounded-sm" />
            </div>
            <Skeleton className="h-7 w-7 rounded-xl" />
          </div>

          <div className="my-5 rounded-2xl bg-black/5 dark:bg-white/5 p-5 space-y-2.5">
            <Skeleton className="h-6 w-full rounded-lg" />
            <Skeleton className="h-6 w-5/6 rounded-lg ml-auto" />
          </div>

          <div className="space-y-2 mb-4">
            <Skeleton className="h-3.5 w-full rounded-md" />
            <Skeleton className="h-3.5 w-3/4 rounded-md" />
          </div>

          <div className="pt-4 border-t border-[var(--app-line)] flex items-center justify-between">
            <Skeleton className="h-4 w-24 rounded-md" />
            <Skeleton className="h-8 w-28 rounded-2xl" />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Skeleton for Halal Product Scanner result.
 */
export function HalalScannerSkeleton() {
  return (
    <div className="rounded-3xl border border-[var(--app-line)] bg-[var(--app-surface)] p-6 shadow-sm animate-pulse">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-[var(--app-line)]">
        <div className="space-y-2">
          <Skeleton className="h-3 w-32 rounded-full" />
          <Skeleton className="h-7 w-64 rounded-xl" />
          <Skeleton className="h-4 w-40 rounded-lg" />
        </div>
        <Skeleton className="h-10 w-44 rounded-2xl" />
      </div>

      <div className="my-6 space-y-3">
        <Skeleton className="h-4 w-36 rounded-md" />
        <div className="flex flex-wrap gap-2">
          {[1, 2, 3, 4].map((tag) => (
            <Skeleton key={tag} className="h-8 w-24 rounded-xl" />
          ))}
        </div>
      </div>

      <div className="space-y-2 pt-4 border-t border-[var(--app-line)]">
        <Skeleton className="h-4 w-full rounded-lg" />
        <Skeleton className="h-4 w-5/6 rounded-lg" />
      </div>
    </div>
  );
}

/**
 * Skeleton for Sunnah Items & Cards.
 */
export function SunnahCardSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-3xl border border-[var(--app-line)] bg-[var(--app-surface)] p-6 shadow-xs"
        >
          <div className="flex items-start justify-between gap-4 mb-4">
            <div className="space-y-2">
              <Skeleton className="h-5 w-48 rounded-lg" />
              <Skeleton className="h-4 w-32 rounded-md" />
            </div>
            <Skeleton className="h-8 w-8 rounded-full" />
          </div>

          <div className="my-4 space-y-2">
            <Skeleton className="h-3.5 w-full rounded-md" />
            <Skeleton className="h-3.5 w-4/5 rounded-md" />
          </div>

          <div className="rounded-2xl border border-[var(--app-line)] bg-emerald-500/5 p-3.5 space-y-2">
            <Skeleton className="h-3.5 w-36 rounded-md" />
            <Skeleton className="h-3 w-full rounded-sm" />
          </div>

          <div className="mt-4 pt-4 border-t border-[var(--app-line)] flex items-center justify-between">
            <Skeleton className="h-8 w-28 rounded-xl" />
            <Skeleton className="h-8 w-32 rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * General purpose stat card skeleton.
 */
export function StatCardSkeleton() {
  return (
    <div className="rounded-2xl border border-[var(--app-line)] bg-[var(--app-surface)] p-4 shadow-xs">
      <div className="flex items-center justify-between">
        <Skeleton className="h-3.5 w-20 rounded-md" />
        <Skeleton className="h-6 w-6 rounded-lg" />
      </div>
      <Skeleton className="mt-3 h-7 w-24 rounded-lg" />
      <Skeleton className="mt-2 h-3 w-32 rounded-sm" />
    </div>
  );
}
