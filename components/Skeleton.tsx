'use client';

import React from 'react';

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
}

export function Skeleton({ className = '', ...props }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={`animate-shimmer bg-vein ${className}`}
      {...props}
    />
  );
}

export function PageHeaderSkeleton() {
  return (
    <div className="mb-8 space-y-3">
      <Skeleton className="h-5 w-36" />
      <Skeleton className="h-10 w-72 sm:w-96" />
      <Skeleton className="h-4 w-full max-w-xl" />
    </div>
  );
}

export function PrayerCardSkeleton() {
  return (
    <div className="space-y-4">
      <div className="border-[1.5px] border-vein bg-bg-panel p-6">
        <div className="flex items-center justify-between">
          <div className="space-y-2.5">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-7 w-44" />
            <Skeleton className="h-4 w-28" />
          </div>
          <div className="space-y-2 text-right">
            <Skeleton className="ml-auto h-9 w-20" />
            <Skeleton className="ml-auto h-3 w-16" />
          </div>
        </div>
      </div>

      <div>
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="pk-row flex items-center justify-between"
          >
            <div className="flex items-center gap-3.5">
              <Skeleton className="h-4 w-4 rounded-full" />
              <Skeleton className="h-5 w-24" />
            </div>
            <Skeleton className="h-4 w-20" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function AyahReaderSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-5">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="border-[1.5px] border-vein bg-bg-raised p-6"
        >
          <div className="flex items-center justify-between border-b border-vein pb-4">
            <Skeleton className="h-6 w-20" />
            <Skeleton className="h-6 w-24" />
          </div>

          <div className="my-6 space-y-3" dir="rtl">
            <Skeleton className="h-7 w-full" />
            <Skeleton className="h-7 w-11/12" />
            <Skeleton className="h-7 w-4/5" />
          </div>

          <div className="space-y-2 pt-3 border-t border-vein">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function MushafPageSkeleton() {
  return (
    <div className="mx-auto min-h-[min(72vh,58rem)] w-[min(100%,44rem)] pk-frame pk-frame--raised">
      <div className="mx-auto mb-8 flex h-12 max-w-sm items-center justify-center border border-vein bg-bg-panel p-2">
        <Skeleton className="h-5 w-48" />
      </div>

      <div className="space-y-5" dir="rtl">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((line) => (
          <div key={line} className="flex items-center justify-between gap-3">
            <Skeleton className="h-4 w-5 rounded-full shrink-0" />
            <Skeleton
              className={`h-5 ${
                line % 3 === 0 ? 'w-[94%]' : line % 2 === 0 ? 'w-full' : 'w-[88%]'
              }`}
            />
          </div>
        ))}
      </div>

      <div className="mt-10 flex justify-center">
        <Skeleton className="h-6 w-16" />
      </div>
    </div>
  );
}

export function AdhkarCardSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="border-[1.5px] border-vein bg-bg-raised p-6">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-44" />
              <Skeleton className="h-3.5 w-28" />
            </div>
            <Skeleton className="h-7 w-14" />
          </div>

          <div className="my-5 bg-bg-panel p-5 space-y-2.5">
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-6 w-5/6 ml-auto" />
          </div>

          <div className="space-y-2 mb-4">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
          </div>

          <div className="pt-4 border-t border-vein flex items-center justify-between">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-9 w-28" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function HalalScannerSkeleton() {
  return (
    <div className="border-[1.5px] border-vein bg-bg-raised p-6">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-vein">
        <div className="space-y-2">
          <Skeleton className="h-3 w-32" />
          <Skeleton className="h-7 w-64" />
          <Skeleton className="h-4 w-40" />
        </div>
        <Skeleton className="h-10 w-44" />
      </div>

      <div className="my-6 space-y-3">
        <Skeleton className="h-4 w-36" />
        <div className="flex flex-wrap gap-2">
          {[1, 2, 3, 4].map((tag) => (
            <Skeleton key={tag} className="h-8 w-24" />
          ))}
        </div>
      </div>

      <div className="space-y-2 pt-4 border-t border-vein">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
      </div>
    </div>
  );
}

export function SunnahCardSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="border-[1.5px] border-vein bg-bg-raised p-6">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div className="space-y-2">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-4 w-32" />
            </div>
            <Skeleton className="h-8 w-16" />
          </div>

          <div className="my-4 space-y-2">
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3.5 w-4/5" />
          </div>

          <div className="border border-vein bg-bg-panel p-3.5 space-y-2">
            <Skeleton className="h-3.5 w-36" />
            <Skeleton className="h-3 w-full" />
          </div>

          <div className="mt-4 pt-4 border-t border-vein flex items-center justify-between">
            <Skeleton className="h-8 w-28" />
            <Skeleton className="h-8 w-32" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function StatCardSkeleton() {
  return (
    <div className="border border-vein bg-bg-raised p-4">
      <div className="flex items-center justify-between">
        <Skeleton className="h-3.5 w-20" />
        <Skeleton className="h-5 w-5" />
      </div>
      <Skeleton className="mt-3 h-7 w-24" />
      <Skeleton className="mt-2 h-3 w-32" />
    </div>
  );
}
