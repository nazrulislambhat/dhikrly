import { VStack } from '@astryxdesign/core/VStack';
import { Skeleton, PageHeaderSkeleton, AyahReaderSkeleton } from '@/components/Skeleton';

export default function QuranLoading() {
  return (
    <VStack gap={5} className="mx-auto w-full max-w-5xl px-5 pb-12 pt-5 md:px-8 md:pt-8">
      <PageHeaderSkeleton />
      <Skeleton className="h-24 w-full rounded-2xl" />
      <Skeleton className="h-10 w-full rounded-lg" />
      <AyahReaderSkeleton count={5} />
    </VStack>
  );
}
