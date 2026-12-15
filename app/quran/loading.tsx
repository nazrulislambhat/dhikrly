import { Skeleton, PageHeaderSkeleton, AyahReaderSkeleton } from '@/components/Skeleton';

export default function QuranLoading() {
  return (
    <div className="mx-auto w-[min(calc(100%-2rem),1200px)] px-2 py-6 sm:py-8 lg:px-4">
      {/* Header Skeleton */}
      <PageHeaderSkeleton />

      {/* Surah Selector & Audio Player Control Toolbar Skeleton */}
      <div className="pk-frame mb-6 bg-bg-raised p-4 sm:p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <Skeleton className="h-11 w-44" />
            <Skeleton className="h-11 w-28" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-11 w-11" />
            <Skeleton className="h-11 w-11" />
            <Skeleton className="h-11 w-32" />
          </div>
        </div>
      </div>

      {/* Reader Ayahs Skeleton */}
      <AyahReaderSkeleton count={5} />
    </div>
  );
}
