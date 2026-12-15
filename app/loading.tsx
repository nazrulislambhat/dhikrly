import { Skeleton, StatCardSkeleton } from '@/components/Skeleton';

export default function Loading() {
  return (
    <div className="mx-auto w-[min(calc(100%-2rem),72rem)] px-2 py-6 sm:py-8 lg:px-4">
      {/* Top Greeting & Date Skeleton */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-8 w-56" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-10 w-28" />
          <Skeleton className="h-10 w-10" />
        </div>
      </div>

      {/* Progress & Stat Cards Row Skeleton */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCardSkeleton />
        <StatCardSkeleton />
        <StatCardSkeleton />
        <StatCardSkeleton />
      </div>

      {/* Heatmap / Streak Skeleton */}
      <div className="mb-6 border border-frame bg-bg-raised p-5">
        <div className="mb-4 flex items-center justify-between">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="h-4 w-20" />
        </div>
        <Skeleton className="h-24 w-full" />
      </div>

      {/* Duas List Skeleton */}
      <div className="space-y-3.5">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="border border-rule bg-bg-raised p-4"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2 flex-1">
                <Skeleton className="h-4 w-48" />
                <Skeleton className="h-3 w-3/4" />
              </div>
              <Skeleton className="h-6 w-6" />
            </div>
            <div className="my-3 space-y-1.5 text-right">
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-5 w-4/5 ml-auto" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
