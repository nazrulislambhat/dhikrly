'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Lock, Maximize2, Undo2 } from 'lucide-react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Collapsible } from '@astryxdesign/core/Collapsible';
import { Divider } from '@astryxdesign/core/Divider';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { List, ListItem } from '@astryxdesign/core/List';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { Selector } from '@astryxdesign/core/Selector';
import { Text } from '@astryxdesign/core/Text';
import { ToggleButton } from '@astryxdesign/core/ToggleButton';
import { VStack } from '@astryxdesign/core/VStack';
import {
  DEFAULT_ISTIGHFAR_10K_STATE,
  ISTIGHFAR_FORMULAS,
  ISTIGHFAR_MILESTONES,
  ISTIGHFAR_VIRTUES,
  checkHardenedLock,
  incrementIstighfar10k,
  loadIstighfar10kState,
  resetIstighfar10k,
  setIstighfar10kFormula,
  startHardenedLock,
  subscribeHardenedLock,
  subscribeIstighfar10k,
  undoIstighfar10k,
  type HardenedLockStatus,
  type Istighfar10kState,
  type IstighfarMilestone,
} from '@/lib/istighfar10k';
import { playBeadClick, playCheck, playComplete } from '@/lib/sounds';
import { useAuth } from '@/hooks/useAuth';
import Istighfar10kModal from './Istighfar10kModal';
import HardenedLockWarningModal from './HardenedLockWarningModal';

interface Istighfar10kCardProps {
  dark?: boolean;
  soundEnabled?: boolean;
  className?: string;
}

export default function Istighfar10kCard({
  dark = false,
  soundEnabled = true,
  className = '',
}: Istighfar10kCardProps) {
  const { user } = useAuth();
  const [state, setState] = useState<Istighfar10kState>(DEFAULT_ISTIGHFAR_10K_STATE);
  const [modalOpen, setModalOpen] = useState(false);
  const [warningModalOpen, setWarningModalOpen] = useState(false);
  const [lockStatus, setLockStatus] = useState<HardenedLockStatus>(() => checkHardenedLock());
  const [showVirtues, setShowVirtues] = useState(false);
  const [step, setStep] = useState<number>(1);
  const [recentMilestone, setRecentMilestone] = useState<IstighfarMilestone | null>(null);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) {
        setState(loadIstighfar10kState());
        setLockStatus(checkHardenedLock());
      }
    });
    const unsubState = subscribeIstighfar10k((next) => {
      setState(next);
      setLockStatus(checkHardenedLock(next.count));
    });
    const unsubLock = subscribeHardenedLock((status) => {
      setLockStatus(status);
    });
    return () => {
      active = false;
      unsubState();
      unsubLock();
    };
  }, []);

  const activeFormula = useMemo(() => {
    return (
      ISTIGHFAR_FORMULAS.find((f) => f.id === state.selectedFormulaId) ||
      ISTIGHFAR_FORMULAS[0]
    );
  }, [state.selectedFormulaId]);

  const pct = Math.min(100, Math.round((state.count / state.target) * 100));

  const currentMilestone = useMemo(() => {
    const passed = ISTIGHFAR_MILESTONES.filter((m) => state.count >= m.count);
    return passed.length > 0 ? passed[passed.length - 1] : null;
  }, [state.count]);

  const handleIncrement = useCallback(
    (delta: number) => {
      const { reachedMilestone, justCompleted, state: nextState } = incrementIstighfar10k(delta);
      setState(nextState);
      if (soundEnabled) {
        if (justCompleted || reachedMilestone) {
          playComplete();
        } else if (delta === 1) {
          playBeadClick();
        } else {
          playCheck();
        }
      }
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate(delta > 10 ? [15, 30, 15] : 15);
        } catch {
          // ignore
        }
      }
      if (reachedMilestone) {
        setRecentMilestone(reachedMilestone);
      }
    },
    [soundEnabled],
  );

  const handleUndo = useCallback(() => {
    const next = undoIstighfar10k();
    setState(next);
    if (soundEnabled) playCheck();
  }, [soundEnabled]);

  const handleReset = useCallback(() => {
    if (window.confirm('Reset your 10,000 Istighfār counter back to 0?')) {
      const next = resetIstighfar10k();
      setState(next);
      setRecentMilestone(null);
    }
  }, []);

  // 10 sacred milestone pips representing each 1,000 progress mark towards 10,000
  const milestonePips = useMemo(() => {
    return Array.from({ length: 10 }, (_, i) => {
      const angle = -Math.PI / 2 + (2 * Math.PI * (i + 1)) / 10;
      const x = 100 + 82 * Math.cos(angle);
      const y = 100 + 82 * Math.sin(angle);
      const mark = (i + 1) * 1000;
      const isReached = state.count >= mark;
      return { index: i, mark, x, y, isReached };
    });
  }, [state.count]);

  const lastStep = state.history[state.history.length - 1];
  const lockLabel = lockStatus.isLocked
    ? 'Resume the 2-hour lock'
    : lockStatus.reason === 'completed' || lockStatus.reason === 'timeout'
      ? 'See the lock result'
      : '2-hour lock';

  return (
    <>
      <Card>
        <VStack
          as="section"
          gap={5}
          id="istighfar-10k"
          data-testid="istighfar-10k-card"
          aria-labelledby="istighfar-10k-title"
          className={className}
        >
          <HStack gap={3} hAlign="between" vAlign="start" wrap="wrap">
            <VStack gap={1} className="min-w-0">
              <Heading level={2} id="istighfar-10k-title">
                10,000 istighfār
              </Heading>
              <Text color="secondary">
                {[
                  currentMilestone ? `Reached ${currentMilestone.title}` : null,
                  state.completedRounds > 0
                    ? `${state.completedRounds} ${state.completedRounds === 1 ? 'round' : 'rounds'} finished`
                    : null,
                  user ? 'Synced with your account' : 'Saved on this device',
                ]
                  .filter(Boolean)
                  .join('. ')}
              </Text>
            </VStack>
            <HStack gap={2} wrap="wrap">
              <Button
                label={lockLabel}
                variant="secondary"
                data-testid="start-hardened-lock-btn"
                icon={<Icon icon={Lock} size="sm" />}
                onClick={() => {
                  if (lockStatus.isLocked || lockStatus.reason === 'completed' || lockStatus.reason === 'timeout') {
                    setModalOpen(true);
                  } else {
                    setWarningModalOpen(true);
                  }
                }}
              />
              <Button
                label="Focus mode"
                variant="secondary"
                icon={<Icon icon={Maximize2} size="sm" />}
                onClick={() => setModalOpen(true)}
              />
            </HStack>
          </HStack>

          {lockStatus.isLocked && (
            <Banner
              data-testid="card-hardened-lock-active-alert"
              status="warning"
              collapsible={false}
              title="A 2-hour lock is running"
              description="It ends at 10,000 or after two hours."
              endContent={<Button label="Return to it" variant="secondary" size="sm" onClick={() => setModalOpen(true)} />}
            />
          )}

          {recentMilestone && (
            <Banner
              status="success"
              collapsible={false}
              title={`${recentMilestone.title}, ${recentMilestone.count.toLocaleString()} reached`}
              description={recentMilestone.reflection}
              endContent={<Button label="Dismiss" variant="ghost" size="sm" onClick={() => setRecentMilestone(null)} />}
            />
          )}

          <VStack gap={2} hAlign="center" className="text-center">
            <p
              className="font-[family-name:var(--dhikrly-font-arabic)] text-3xl leading-relaxed text-[var(--color-text-primary)]"
              dir="rtl"
              lang="ar"
              translate="no"
            >
              {activeFormula.ar}
            </p>
            <Text color="secondary">{activeFormula.transliteration}</Text>
            <Text as="p" className="max-w-lg">
              {activeFormula.en}
            </Text>
          </VStack>

          <VStack gap={4} hAlign="center">
            <span className="relative grid h-60 w-60 select-none place-items-center touch-manipulation">
              <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" viewBox="0 0 200 200" aria-hidden="true">
                <circle cx="100" cy="100" r="82" fill="none" className="stroke-[var(--color-border)]" strokeWidth="4" />
                <circle
                  cx="100"
                  cy="100"
                  r="82"
                  fill="none"
                  className="origin-center -rotate-90 stroke-[var(--color-accent)] transition-[stroke-dashoffset] duration-300"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray="515.22"
                  strokeDashoffset={515.22 - (515.22 * pct) / 100}
                />
                {milestonePips.map((pip) => (
                  <circle
                    key={pip.mark}
                    cx={pip.x}
                    cy={pip.y}
                    r={pip.isReached ? 4 : 2.5}
                    className={pip.isReached ? 'fill-[var(--color-accent)]' : 'fill-[var(--color-border-emphasized)]'}
                  />
                ))}
              </svg>
              <button
                type="button"
                data-testid="card-istighfar-tasbeeh-btn"
                onClick={() => handleIncrement(step)}
                aria-label={`Count ${step}: ${state.count} of ${state.target}`}
                className="relative z-10 flex h-44 w-44 cursor-pointer flex-col items-center justify-center rounded-full bg-[var(--color-accent)] text-white transition-transform active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--focus-outline-color)]"
              >
                <span className="font-[family-name:var(--dhikrly-font-arabic)] text-base" lang="ar" dir="rtl">
                  أَسْتَغْفِرُ اللَّهَ
                </span>
                <span suppressHydrationWarning className="text-4xl font-semibold tabular-nums">
                  {state.count.toLocaleString()}
                </span>
                <span className="text-sm tabular-nums opacity-90">of {state.target.toLocaleString()}, +{step} a tap</span>
              </button>
            </span>

            <HStack gap={2} vAlign="center" wrap="wrap" hAlign="center">
              <Text color="secondary">Each tap counts</Text>
              <HStack gap={1}>
                {[1, 10, 33, 100].map((s) => (
                  <ToggleButton
                    key={s}
                    label={`+${s}`}
                    size="sm"
                    data-testid={`istighfar-step-${s}`}
                    isPressed={step === s}
                    onPressedChange={() => setStep(s)}
                  />
                ))}
              </HStack>
            </HStack>
          </VStack>

          <ProgressBar
            label={`${state.count.toLocaleString()} of ${state.target.toLocaleString()}, ${pct}%`}
            value={state.count}
            max={state.target}
          />

          <Selector
            label="Formula"
            value={state.selectedFormulaId}
            options={ISTIGHFAR_FORMULAS.map((formula) => ({ value: formula.id, label: formula.name }))}
            onChange={(id) => id && setIstighfar10kFormula(id)}
          />

          <VStack gap={2}>
            <Text weight="medium">Add at once</Text>
            <Grid columns={{ minWidth: 88, max: 5 }} gap={2}>
              {[1, 10, 33, 100, 1000].map((delta) => (
                <Button
                  key={delta}
                  label={`+${delta.toLocaleString()}`}
                  variant="secondary"
                  width="100%"
                  data-testid={`card-istighfar-add-${delta}`}
                  onClick={() => handleIncrement(delta)}
                />
              ))}
            </Grid>
          </VStack>

          <HStack gap={2}>
            <Button
              label={lastStep ? `Undo the last ${lastStep}` : 'Undo'}
              variant="secondary"
              data-testid="card-istighfar-undo"
              isDisabled={state.history.length === 0}
              icon={<Icon icon={Undo2} size="sm" />}
              onClick={handleUndo}
            />
            <Button label="Reset to zero" variant="ghost" onClick={handleReset} />
          </HStack>

          <Divider />

          <Collapsible
            isOpen={showVirtues}
            onOpenChange={setShowVirtues}
            trigger={
              <Text weight="semibold" data-testid="toggle-istighfar-virtues">
                Why istighfār: {ISTIGHFAR_VIRTUES.length} sources
              </Text>
            }
          >
            <List hasDividers edge="flush">
              {ISTIGHFAR_VIRTUES.map((virtue) => (
                <ListItem
                  key={virtue.id}
                  label={virtue.source}
                  description={
                    <VStack gap={2} className="pt-1">
                      {virtue.arabic && (
                        <p
                          className="font-[family-name:var(--dhikrly-font-arabic)] text-lg leading-relaxed text-[var(--color-text-primary)]"
                          dir="rtl"
                          lang="ar"
                          translate="no"
                        >
                          {virtue.arabic}
                        </p>
                      )}
                      <Text as="p">{virtue.text}</Text>
                      <Text as="p" color="secondary">
                        {virtue.benefit}
                      </Text>
                    </VStack>
                  }
                />
              ))}
            </List>
          </Collapsible>
        </VStack>
      </Card>

      {/* Focus Sanctuary Modal (local instance for unlocked focus mode) */}
      {!lockStatus.isLocked && lockStatus.reason !== 'completed' && lockStatus.reason !== 'timeout' && (
        <Istighfar10kModal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          dark={dark}
          soundEnabled={soundEnabled}
        />
      )}

      {/* Pre-Session Hardened Lock Warning Modal */}
      <HardenedLockWarningModal
        isOpen={warningModalOpen}
        onClose={() => setWarningModalOpen(false)}
        onConfirm={async () => {
          setWarningModalOpen(false);
          startHardenedLock(state.count);
          setLockStatus(checkHardenedLock(state.count));
        }}
        dark={dark}
        currentCount={state.count}
        target={state.target}
      />
    </>
  );
}