import { VStack } from '@astryxdesign/core/VStack';
import { PageHeaderSkeleton, PrayerCardSkeleton } from '@/components/Skeleton';

export default function SalahLoading() {
  return (
    <VStack gap={6} className="mx-auto w-full max-w-6xl px-5 pb-8 pt-5 md:px-8 md:pt-8">
      <PageHeaderSkeleton />
      <PrayerCardSkeleton />
    </VStack>
  );
}
