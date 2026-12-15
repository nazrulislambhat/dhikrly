import { Skeleton, PageHeaderSkeleton } from '@/components/Skeleton';

export default function TasbeehLoading() {
  return (
    <div className="mx-auto w-[min(calc(100%-2rem),72rem)] px-2 py-6 sm:py-8 lg:px-4">
      <PageHeaderSkeleton />

      {/* Main Tasbeeh Counter Placeholder */}
      <div className="mx-auto flex max-w-md flex-col items-center justify-center border border-frame bg-bg-raised p-8 text-center">
        <Skeleton className="mb-4 h-6 w-36" />
        <Skeleton className="my-6 h-60 w-60 rounded-full" />
        <div className="flex items-center gap-3 mt-4">
          <Skeleton className="h-10 w-24" />
          <Skeleton className="h-10 w-24" />
          <Skeleton className="h-10 w-24" />
        </div>
      </div>
    </div>
  );
}
