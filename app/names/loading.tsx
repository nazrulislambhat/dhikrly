import { Skeleton, PageHeaderSkeleton } from '@/components/Skeleton';

export default function NamesLoading() {
  return (
    <div className="mx-auto w-[min(calc(100%-2rem),72rem)] px-2 py-6 sm:py-8 lg:px-4">
      <PageHeaderSkeleton />

      {/* Progress & Memorization Stats Skeleton */}
      <div className="mb-6 border border-frame bg-bg-raised p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div className="space-y-1.5">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-3.5 w-64" />
          </div>
          <Skeleton className="h-9 w-32" />
        </div>
        <Skeleton className="h-2.5 w-full" />
      </div>

      {/* Search & Category Pills Skeleton */}
      <div className="mb-6 flex flex-col sm:flex-row gap-3">
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-44 shrink-0" />
      </div>

      {/* Grid of 99 Names Cards Skeleton */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
          <div
            key={i}
            className="border border-frame bg-bg-raised p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <Skeleton className="h-6 w-10" />
              <Skeleton className="h-7 w-7" />
            </div>
            <div className="my-4 text-center space-y-2">
              <Skeleton className="mx-auto h-12 w-32" />
              <Skeleton className="mx-auto h-5 w-28" />
              <Skeleton className="mx-auto h-4 w-44" />
            </div>
            <div className="pt-4 border-t border-vein flex items-center justify-between">
              <Skeleton className="h-7 w-20" />
              <Skeleton className="h-7 w-24" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
