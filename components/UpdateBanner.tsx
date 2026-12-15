'use client';

import { useState } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { Layout, LayoutContent, LayoutFooter, HStack, VStack } from '@astryxdesign/core/Layout';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { List, ListItem } from '@astryxdesign/core/List';
import { useAppUpdate } from '@/hooks/useAppUpdate';
import type { Release } from '@/hooks/useAppUpdate';

interface UpdateBannerProps {
  /** Kept for the shell's API; the banner follows the theme on its own. */
  dark?: boolean;
}

/**
 * Tells the user a new version is ready. "Update" activates the waiting
 * service worker (or reloads for a changelog-only release); "What's new"
 * lists the releases since the version they last saw.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- `dark` stays in the props for existing callers
export default function UpdateBanner(_props: UpdateBannerProps) {
  const { updateAvailable, newReleases, applyUpdate, dismissUpdate } = useAppUpdate();
  const [isChangelogOpen, setIsChangelogOpen] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  if (!updateAvailable && !isUpdating) return null;

  const releases = newReleases();
  const latest = releases[0];

  const update = () => {
    if (isUpdating) return;
    setIsUpdating(true);
    setIsChangelogOpen(false);
    applyUpdate();
  };

  return (
    <>
      <Banner
        status="info"
        container="section"
        title={isUpdating ? 'Updating Dhikrly' : 'A new version of Dhikrly is ready'}
        description={latest ? `Version ${latest.version}, ${latest.title}` : undefined}
        isDismissable={!isUpdating}
        dismissLabel="Remind me later"
        onDismiss={dismissUpdate}
        endContent={
          <HStack gap={2}>
            {releases.length > 0 ? (
              <Button
                label="What’s new"
                variant="ghost"
                size="sm"
                isDisabled={isUpdating}
                onClick={() => setIsChangelogOpen(true)}
              />
            ) : null}
            <Button label="Update" variant="primary" size="sm" isLoading={isUpdating} onClick={update} />
          </HStack>
        }
      />

      <Dialog isOpen={isChangelogOpen} onOpenChange={setIsChangelogOpen} width={480}>
        <Layout
          header={
            <DialogHeader
              title="What’s new in Dhikrly"
              subtitle={`${releases.length} ${releases.length === 1 ? 'release' : 'releases'} since your version`}
              onOpenChange={setIsChangelogOpen}
            />
          }
          content={
            <LayoutContent>
              <VStack gap={6}>
                {releases.map((release, i) => (
                  <ReleaseEntry key={release.version} release={release} isLatest={i === 0} />
                ))}
              </VStack>
            </LayoutContent>
          }
          footer={
            <LayoutFooter>
              <HStack gap={2} hAlign="end">
                <Button
                  label="Later"
                  variant="secondary"
                  onClick={() => {
                    setIsChangelogOpen(false);
                    dismissUpdate();
                  }}
                />
                <Button label="Update" variant="primary" isLoading={isUpdating} onClick={update} />
              </HStack>
            </LayoutFooter>
          }
        />
      </Dialog>
    </>
  );
}

function ChangeList({ title, lines }: { title: string; lines: string[] }) {
  if (lines.length === 0) return null;
  return (
    <VStack gap={1}>
      <Text weight="semibold">{title}</Text>
      <List listStyle="disc" density="compact" edge="flush">
        {lines.map((line, i) => (
          <ListItem key={i} label={<Text color="secondary">{line}</Text>} />
        ))}
      </List>
    </VStack>
  );
}

/** One release in the changelog: version, date, title and its changes. */
export function ReleaseEntry({
  release,
  isLatest,
}: {
  release: Release;
  /** Kept for callers that still pass it; the entry follows the theme. */
  dark?: boolean;
  isLatest: boolean;
}) {
  return (
    <VStack gap={3}>
      <VStack gap={0.5}>
        <Text type="supporting" color="secondary" className="tabular-nums">
          {`v${release.version}, ${release.date}${isLatest ? ' (latest)' : ''}`}
        </Text>
        <Heading level={3}>{release.title}</Heading>
      </VStack>
      <ChangeList title="Added" lines={release.added ?? []} />
      <ChangeList title="Improved" lines={release.improved ?? []} />
      <ChangeList title="Removed" lines={release.removed ?? []} />
    </VStack>
  );
}
