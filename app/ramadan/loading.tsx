import { Skeleton, PageHeaderSkeleton } from '@/components/Skeleton';

export default function RamadanLoading() {
  return (
    <div className="mx-auto w-[min(calc(100%-2rem),72rem)] px-2 py-6 sm:py-8 lg:px-4">
      <PageHeaderSkeleton />
      <div className="border border-frame bg-bg-raised p-6 mb-6">
        <Skeleton className="h-6 w-52 mb-4" />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
      </div>
    </div>
  );
}
