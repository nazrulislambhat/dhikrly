import { Skeleton, PageHeaderSkeleton, StatCardSkeleton } from '@/components/Skeleton';

export default function InsightsLoading() {
  return (
    <div className="z-content-wrap py-6 sm:py-8">
      <PageHeaderSkeleton />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCardSkeleton />
        <StatCardSkeleton />
        <StatCardSkeleton />
        <StatCardSkeleton />
      </div>

      <div className="rounded-3xl border border-[var(--app-line)] bg-[var(--app-surface)] p-6">
        <Skeleton className="h-6 w-48 rounded-lg mb-4" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    </div>
  );
}
