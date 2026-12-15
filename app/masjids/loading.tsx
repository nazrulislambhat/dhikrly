import { Skeleton, PageHeaderSkeleton } from '@/components/Skeleton';

export default function MasjidsLoading() {
  return (
    <div className="mx-auto w-[min(calc(100%-2rem),72rem)] px-2 py-6 sm:py-8 lg:px-4">
      <PageHeaderSkeleton />

      {/* Map / Search Skeleton */}
      <div className="mb-6 border border-frame bg-bg-raised p-6">
        <Skeleton className="h-11 w-full mb-4" />
        <Skeleton className="h-64 w-full" />
      </div>

      {/* Masjid Cards Skeleton */}
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="flex items-center justify-between border border-rule bg-bg-raised p-4"
          >
            <div className="space-y-1.5">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-3.5 w-64" />
            </div>
            <Skeleton className="h-9 w-24" />
          </div>
        ))}
      </div>
    </div>
  );
}
