import { VStack } from '@astryxdesign/core/VStack';
import { Skeleton, PageHeaderSkeleton, AdhkarCardSkeleton } from '@/components/Skeleton';

export default function AdhkarLoading() {
  return (
    <VStack gap={6} className="mx-auto w-full max-w-6xl px-5 pb-12 pt-5 md:px-8 md:pt-8">
      <PageHeaderSkeleton />
      <Skeleton className="h-36 w-full rounded-2xl" />
      <Skeleton className="h-10 w-full rounded-lg" />
      <AdhkarCardSkeleton count={4} />
    </VStack>
  );
}
