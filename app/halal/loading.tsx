import { Skeleton, PageHeaderSkeleton } from '@/components/Skeleton';

export default function HalalLoading() {
  return (
    <div className="mx-auto w-[min(calc(100%-2rem),72rem)] px-2 py-6 sm:py-8 lg:px-4">
      <PageHeaderSkeleton />

      {/* Barcode Scanner Box Skeleton */}
      <div className="mb-8 border border-frame bg-bg-raised p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="space-y-1.5">
            <Skeleton className="h-5 w-44" />
            <Skeleton className="h-3.5 w-64" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-10 w-36" />
            <Skeleton className="h-10 w-36" />
          </div>
        </div>

        {/* Input skeleton */}
        <div className="flex gap-2">
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-24" />
        </div>
      </div>

      {/* E-Number Dictionary Skeleton */}
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="flex items-center justify-between border border-rule bg-bg-raised p-4"
          >
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-3 w-48" />
            </div>
            <Skeleton className="h-6 w-20" />
          </div>
        ))}
      </div>
    </div>
  );
}
