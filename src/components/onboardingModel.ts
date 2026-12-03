export type OnboardingStep = 0 | 1 | 2;
export type OnboardingAction = 'next' | 'skip';

export interface OnboardingResult {
  step: OnboardingStep;
  done: boolean;
}

export const ONBOARDING_LAST_STEP: OnboardingStep = 2;

/** Pure onboarding step transition (Requirements 17.1-17.4). */
export function advance(step: OnboardingStep, action: OnboardingAction): OnboardingResult {
  if (action === 'skip') return { step, done: true };
  if (step >= ONBOARDING_LAST_STEP) return { step: ONBOARDING_LAST_STEP, done: true };
  return { step: (step + 1) as OnboardingStep, done: false };
}
