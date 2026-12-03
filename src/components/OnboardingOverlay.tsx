import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { useOptionalSettings } from '../settings';
import { GhostSvg } from './views/house/GhostSvg';
import { COLORS } from './tokens';
import { advance, type OnboardingStep } from './onboardingModel';
import { useFocusTrap } from './useFocusTrap';
import { useInertBackground } from './useInertBackground';

interface StepContent {
  title: string;
  body: string;
  state: 'calm' | 'angry';
  color: string;
  tombstone: boolean;
}

const STEPS: readonly StepContent[] = [
  {
    title: 'Meet your ghosts',
    body: 'Every deadline you add becomes a ghost that haunts your house until the work is done.',
    state: 'calm',
    color: COLORS.moonGlow,
    tombstone: false,
  },
  {
    title: 'Watch them simmer',
    body: 'As a deadline gets closer, its ghost grows restless, then angry, then furious.',
    state: 'angry',
    color: COLORS.ghostRed,
    tombstone: false,
  },
  {
    title: 'Lay them to rest',
    body: 'Finish a task and lay its ghost to rest. It moves to the graveyard with its own tombstone.',
    state: 'calm',
    color: COLORS.moonGlow,
    tombstone: true,
  },
];

/**
 * First-run, three-step onboarding dialog (Requirements 17.1-17.7).
 * Renders nothing without a SettingsProvider or once onboarding is completed.
 */
export function OnboardingOverlay() {
  const ctx = useOptionalSettings();
  if (!ctx || ctx.settings.onboardingCompleted) return null;
  return <OnboardingDialog onFinish={() => ctx.updateSettings({ onboardingCompleted: true })} />;
}

function OnboardingDialog({ onFinish }: { onFinish(): void }) {
  const [step, setStep] = useState<OnboardingStep>(0);
  const titleId = useId();
  const uid = useId();
  const reducedMotion = useReducedMotion();
  const dialogRef = useRef<HTMLDivElement>(null);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  // Inert first: released before the trap restores focus to the opener.
  useInertBackground(dialogRef);
  useFocusTrap(dialogRef, true);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onFinishRef.current();
      }
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  function act(action: 'next' | 'skip') {
    const result = advance(step, action);
    if (result.done) onFinish();
    else setStep(result.step);
  }

  const content = STEPS[step];
  const isLast = step === 2;
  const btn =
    'min-h-11 rounded-md px-4 py-1.5 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-dg-accent';

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-dg-bg/90 p-4 sm:items-center"
      data-testid="onboarding-backdrop"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="m-auto flex w-full max-w-md flex-col items-center gap-3 rounded-lg border border-dg-border bg-dg-surface p-6 text-center text-dg-text shadow-xl"
        data-testid="onboarding-overlay"
      >
        <motion.div
          key={step}
          initial={reducedMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={reducedMotion ? { duration: 0 } : { duration: 0.25 }}
          className="flex flex-col items-center gap-3"
          data-testid={`onboarding-step-${step}`}
        >
          <div className="flex items-end gap-2">
            <GhostSvg
              uid={`${uid}-${step}`}
              color={content.color}
              state={content.state}
              poltergeist={false}
              reducedMotion={true}
              ariaLabel={content.state === 'angry' ? 'An angry ghost' : 'A calm ghost'}
            />
            {content.tombstone && (
              <svg viewBox="0 0 60 80" width="60" height="80" role="img" aria-label="A tombstone">
                <path
                  d="M6 78 L6 30 C6 12 18 4 30 4 C42 4 54 12 54 30 L54 78 Z"
                  fill={COLORS.stoneTop}
                  stroke={COLORS.textMuted}
                  strokeWidth="2"
                />
                <text
                  x="30"
                  y="38"
                  textAnchor="middle"
                  fontSize="14"
                  fill={COLORS.textPrimary}
                  aria-hidden="true"
                >
                  RIP
                </text>
              </svg>
            )}
          </div>
          <h2 id={titleId} className="font-display text-3xl tracking-wide text-dg-text">
            {content.title}
          </h2>
          <p className="text-sm text-dg-muted">{content.body}</p>
        </motion.div>

        <p className="text-xs text-dg-muted" aria-live="polite">
          Step {step + 1} of {STEPS.length}
        </p>

        <div className="flex w-full justify-between gap-2">
          <button
            type="button"
            onClick={() => act('skip')}
            className={`${btn} border border-dg-border text-dg-text hover:bg-dg-bg`}
          >
            Skip
          </button>
          <button
            type="button"
            onClick={() => act('next')}
            className={`${btn} border border-dg-border bg-dg-accent/20 text-dg-accent hover:bg-dg-accent/[0.22]`}
          >
            {isLast ? 'Start haunting' : 'Next'}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
