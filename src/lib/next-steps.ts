import type { FIREInput, FIREOutput } from '@/types/fire.types';
import type { BridgeAges } from '@/lib/carried-ages';
import { MEDICARE_ELIGIBILITY_AGE } from '@/lib/engine/healthcare-bridge';
import { canCarryBridgeAge } from '@/lib/engine/url-state';
import { formatCurrencyFull, pointsText } from '@/lib/utils/format';

export const NEXT_STEP_HEADING = 'Next steps';

export type NextStepSlot = 'healthcare' | 'formula' | 'guide' | 'calc' | 'types' | 'scenarios';

export interface NextStepItem {
  slot: NextStepSlot;
  href: string;
  path: string;
  title: string;
  reason: string;
  /** What the healthcare tool opens with; without a usable age it opens on its own defaults. */
  ages?: BridgeAges;
}

const years = (n: number) => `${n} ${n === 1 ? 'year' : 'years'}`;

const GUIDE_ITEM: NextStepItem = {
  slot: 'guide',
  href: '/fire-guide',
  path: '/fire-guide',
  title: 'Read the Complete FIRE Guide',
  reason: 'How long 4% has lasted, using a 401(k) before 59½, 2027 limits and Social Security, with cited sources.',
};

const HEALTHCARE_ITEM: NextStepItem = {
  slot: 'healthcare',
  href: '/healthcare-bridge',
  path: '/healthcare-bridge',
  title: 'Estimate your health insurance',
  reason: 'Add up the premiums until 65, with 2027 income limits and sign-up dates.',
};

const TYPES_ITEM: NextStepItem = {
  slot: 'types',
  href: '/fire-types',
  path: '/fire-types',
  title: 'Compare the five FIRE types',
  reason: 'Lean, Regular, Fat, Coast and Barista targets with formulas and worked examples.',
};

function calcItem(title: string, reason: string): NextStepItem {
  return { slot: 'calc', href: '/', path: '/', title, reason };
}

function healthcareItemForScenario(input: FIREInput, output: FIREOutput, example: boolean): NextStepItem {
  const reach = output.results.regular.reachAge;
  const age = canCarryBridgeAge(input.currentAge, reach)
    ? reach
    : canCarryBridgeAge(input.currentAge, input.retirementAge)
      ? input.retirementAge
      : null;
  if (age === null) {
    return {
      ...HEALTHCARE_ITEM,
      reason: `Medicare starts at ${MEDICARE_ELIGIBILITY_AGE}. Estimate what health insurance costs if you retire earlier.`,
    };
  }
  const what = age === reach ? `eaching Regular FIRE at ${age}` : `etiring at ${age}`;
  const lead = `${example ? 'In this example, r' : 'R'}${what}`;
  return {
    ...HEALTHCARE_ITEM,
    ages: { currentAge: input.currentAge, retirementAge: age },
    reason: `${lead} leaves ${years(MEDICARE_ELIGIBILITY_AGE - age)} before Medicare at ${MEDICARE_ELIGIBILITY_AGE}. Estimate what health insurance could cost.`,
  };
}

export function resultNextSteps(input: FIREInput, output: FIREOutput, example = false): NextStepItem[] {
  const regular = output.results.regular;
  return [
    healthcareItemForScenario(input, output, example),
    {
      slot: 'formula',
      href: '/fire-types#regular',
      path: '/fire-types#regular',
      title: 'See how the Regular FIRE target is built',
      reason: `${example ? 'Example: ' : ''}${formatCurrencyFull(input.annualExpenses)} a year ÷ ${pointsText(input.safeWithdrawalRate)}% withdrawal rate = ${formatCurrencyFull(regular.targetAmount)}. The same page covers Lean, Fat, Coast and Barista.`,
    },
    GUIDE_ITEM,
  ];
}

export function healthcareNextSteps(): NextStepItem[] {
  return [
    calcItem(
      'See when each FIRE type is reachable',
      'Your retirement age sets how many years of premiums you pay. The calculator shows the age each of the five FIRE types reaches its target.',
    ),
    TYPES_ITEM,
    GUIDE_ITEM,
  ];
}

export function povertyGuidelineNextSteps(): NextStepItem[] {
  return [
    HEALTHCARE_ITEM,
    calcItem(
      'Add the premiums to your FIRE plan',
      'Enter your yearly spending with health insurance in it, and see when each of the five types is reachable.',
    ),
    GUIDE_ITEM,
  ];
}

export function fireTypesNextSteps(): NextStepItem[] {
  return [
    calcItem(
      'Run your own numbers',
      'Enter your age, expenses and savings to see when each of the five types is reachable.',
    ),
    HEALTHCARE_ITEM,
    GUIDE_ITEM,
  ];
}

export function fireGuideNextSteps(): NextStepItem[] {
  return [
    calcItem(
      'Run your own FIRE numbers',
      'Enter your age, expenses and savings to see all five FIRE types on one timeline.',
    ),
    TYPES_ITEM,
    HEALTHCARE_ITEM,
  ];
}

export function guideHubNextSteps(): NextStepItem[] {
  return [
    calcItem(
      'Run your own FIRE numbers',
      'Enter your age, expenses and savings to compare all five FIRE types instantly.',
    ),
    TYPES_ITEM,
    HEALTHCARE_ITEM,
  ];
}
