import type { ReactNode } from 'react';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';

interface PageHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  /** Extra line under the title, e.g. Hijri date or location. */
  meta?: ReactNode;
  /** Page actions, shown to the right on desktop and below on phones. */
  children?: ReactNode;
  className?: string;
}

/**
 * The page header every screen uses: the page title, one line of context and
 * the page's own actions. The title is the page's h1.
 */
export default function PageHeader({ title, description, meta, children, className = '' }: PageHeaderProps) {
  return (
    <VStack
      as="header"
      gap={4}
      className={`mb-6 min-w-0 md:flex-row md:items-end md:justify-between ${className}`}
    >
      <VStack gap={1.5} className="min-w-0">
        <Heading level={1}>{title}</Heading>
        {description ? (
          <Text as="p" color="secondary" className="max-w-xl">
            {description}
          </Text>
        ) : null}
        {meta ? <VStack className="min-w-0">{meta}</VStack> : null}
      </VStack>
      {children ? (
        <HStack gap={2} wrap="wrap" vAlign="center" className="shrink-0">
          {children}
        </HStack>
      ) : null}
    </VStack>
  );
}
