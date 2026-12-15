'use client';

import { useEffect, useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { HStack } from '@astryxdesign/core/HStack';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import SanctuaryIcon from '@/components/SanctuaryIcon';
import { useOfflinePack } from '@/hooks/useOfflinePack';
import { failedPageLabels, progressPercent, shouldOfferOfflinePack } from '@/lib/offlinePack';

const OFFER_DELAY_MS = 4000;

/**
 * Asks once whether to save the whole app for offline use, then shows progress.
 * After the first answer the choice is managed from Settings (OfflinePackCard).
 */
export default function OfflinePackPrompt() {
  const { state, supported, download, decline } = useOfflinePack();
  const [delayPassed, setDelayPassed] = useState(false);
  const [showDone, setShowDone] = useState(false);
  const [startedHere, setStartedHere] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setDelayPassed(true), OFFER_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!startedHere || state.status === 'downloading') return;
    const show = window.setTimeout(() => setShowDone(true), 0);
    // Success fades away; a failure stays until the user retries or dismisses it.
    const hide =
      state.status === 'ready'
        ? window.setTimeout(() => {
            setShowDone(false);
            setStartedHere(false);
          }, 5000)
        : 0;
    return () => {
      window.clearTimeout(show);
      window.clearTimeout(hide);
    };
  }, [startedHere, state.status]);

  const offering = delayPassed && shouldOfferOfflinePack(state, supported);
  const downloading = startedHere && state.status === 'downloading';
  if (!offering && !downloading && !showDone) return null;

  const percent = progressPercent(state);
  const failed = failedPageLabels(state.failed);

  let title: string;
  let body: string;
  if (offering) {
    title = 'Use Dhikrly without internet?';
    body =
      'Save every page to this device (a few MB). Anything you log offline stays on the device and syncs to your account when you’re back online.';
  } else if (downloading) {
    title = 'Saving Dhikrly for offline use';
    body = `${state.saved} of ${state.total} files saved. You can keep using the app.`;
  } else if (state.status === 'ready') {
    title = 'Dhikrly is ready offline';
    body = 'Every page now opens without a connection.';
  } else {
    title = 'Some pages couldn’t be saved';
    body =
      failed.length > 0
        ? `Not saved: ${failed.join(', ')}. The rest already work offline.`
        : 'The download stopped before it finished. Anything already saved still works offline.';
  }

  const close = () => {
    setShowDone(false);
    setStartedHere(false);
  };

  return (
    <Card
      role="status"
      aria-live="polite"
      aria-label="Offline download"
      elevation="high"
      padding={4}
      className="fixed inset-x-4 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-[45] mx-auto max-w-sm md:inset-x-auto md:bottom-6 md:right-6"
    >
      <VStack gap={4}>
        <HStack gap={3} vAlign="start">
          <SanctuaryIcon
            glyph={showDone && state.status === 'ready' ? 'check' : 'download'}
            size={20}
            className="mt-0.5 shrink-0 text-[var(--color-text-accent)]"
          />
          <VStack gap={1} className="min-w-0">
            <Text weight="semibold">{title}</Text>
            <Text color="secondary">{body}</Text>
            {downloading ? (
              <ProgressBar label="Offline download progress" isLabelHidden value={percent} className="mt-2" />
            ) : null}
          </VStack>
        </HStack>

        {showDone && state.status === 'error' ? (
          <HStack gap={2} hAlign="end">
            <Button label="Close" variant="secondary" onClick={close} />
            <Button
              label="Try again"
              variant="primary"
              onClick={() => {
                setShowDone(false);
                void download();
              }}
            />
          </HStack>
        ) : null}

        {offering ? (
          <HStack gap={2} hAlign="end">
            <Button label="Not now" variant="secondary" onClick={decline} />
            <Button
              label="Download"
              variant="primary"
              onClick={() => {
                setStartedHere(true);
                void download();
              }}
            />
          </HStack>
        ) : null}
      </VStack>
    </Card>
  );
}
