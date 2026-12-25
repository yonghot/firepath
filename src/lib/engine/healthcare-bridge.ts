import { ageRatio } from '@/lib/engine/age-rating';

export interface HealthcareBridgeInput {
  /** Your current age (years, ≥ 0) */
  currentAge: number;
  /** The age at which you plan to stop earning full-time income (≥ currentAge) */
  retirementAge: number;
  /** Yearly premium in the first year of retirement, supplied by the user and never adjusted for Marketplace savings. */
  annualPremium: number;
  /**
   * Optional annual growth rate for premiums (fraction, e.g. 0.05 = 5 %).
   * Default: 0 (no growth assumed). 5 % in the page examples is an
   * adjustable assumption, not a published statistic.
   */
  annualGrowthRate?: number;
  /** Also raise the premium with age along the federal age curve, as individual plans do in most states. */
  priceByAge?: boolean;
}

export interface HealthcareBridgeResult {
  /** Number of years you need private coverage before Medicare at 65 */
  bridgeYears: number;
  /** Sum of the yearly premiums from the first year of retirement to 64. */
  totalEstimatedCost: number;
  /** Premium in the last year before Medicare; 0 when no bridge is needed. */
  lastYearPremium: number;
  /** The age at which Medicare coverage begins (always 65 per US law) */
  medicareEligibilityAge: 65;
  /** True when retirementAge >= 65 — no bridge period needed */
  noGapNeeded: boolean;
  /** The total if the premium is today's price: the yearly increase also applies to the years before retirement. */
  totalFromTodaysPrice: number;
}

export interface HealthcareBridgeError {
  field: 'currentAge' | 'retirementAge' | 'annualPremium' | 'annualGrowthRate';
  message: string;
}

/** Medicare eligibility age under US law (Social Security Act §226). */
export const MEDICARE_ELIGIBILITY_AGE = 65 as const;

/** The figures the calculator opens with. The premium is the 2027 average for the lowest-cost bronze plan at 50 (marketplace-premiums.json), to the nearest $100. */
export const HEALTHCARE_EXAMPLE = { currentAge: 50, retirementAge: 50, annualPremium: 8700, annualGrowthRate: 0.05 };

/** The example plan at another retirement age, priced along the federal age curve. */
export const examplePremium = (age: number): number =>
  (HEALTHCARE_EXAMPLE.annualPremium * ageRatio(age)) / ageRatio(HEALTHCARE_EXAMPLE.retirementAge);

/** What is wrong with the inputs, in the order of the form. A blank or unreadable entry arrives here as NaN. */
export function healthcareBridgeErrors(input: HealthcareBridgeInput): HealthcareBridgeError[] {
  const errors: HealthcareBridgeError[] = [];
  const growthRate = input.annualGrowthRate ?? 0;

  // --- Validate currentAge ---
  const ageKnown = Number.isFinite(input.currentAge) && input.currentAge >= 0 && input.currentAge <= 120;
  if (!ageKnown) {
    errors.push({
      field: 'currentAge',
      message: 'Enter your current age, from 0 to 120.',
    });
  }

  // --- Validate retirementAge ---
  if (
    !Number.isFinite(input.retirementAge) ||
    input.retirementAge < 0 ||
    input.retirementAge > 120
  ) {
    errors.push({
      field: 'retirementAge',
      message: 'Enter the age at which you retire, from 0 to 120.',
    });
  } else if (ageKnown && input.retirementAge < input.currentAge) {
    errors.push({
      field: 'retirementAge',
      message: 'This is below your current age. If you have already stopped working, enter your current age.',
    });
  }

  // --- Validate annualPremium ---
  if (
    !Number.isFinite(input.annualPremium) ||
    input.annualPremium < 0 ||
    input.annualPremium > 10_000_000
  ) {
    errors.push({
      field: 'annualPremium',
      message: 'Enter the yearly premium in dollars, from 0 to 10,000,000.',
    });
  }

  // --- Validate growthRate ---
  if (!Number.isFinite(growthRate) || growthRate < -1 || growthRate > 5) {
    errors.push({
      field: 'annualGrowthRate',
      message: 'Enter a yearly increase from -100 to 500, or leave it blank for 0%.',
    });
  }

  return errors;
}

/** Returns `{ ok: true, result }` on success or `{ ok: false, errors }` on failure. */
export function calculateHealthcareBridge(
  input: HealthcareBridgeInput
): { ok: true; result: HealthcareBridgeResult } | { ok: false; errors: HealthcareBridgeError[] } {
  const errors = healthcareBridgeErrors(input);
  if (errors.length > 0) {
    return { ok: false, errors };
  }
  const growthRate = input.annualGrowthRate ?? 0;

  const bridgeYears = Math.max(0, MEDICARE_ELIGIBILITY_AGE - input.retirementAge);
  const noGapNeeded = bridgeYears === 0;

  const premiums = Array.from({ length: Math.ceil(bridgeYears) }, (_, year) => {
    const byAge = input.priceByAge ? ageRatio(input.retirementAge + year) / ageRatio(input.retirementAge) : 1;
    return input.annualPremium * byAge * (1 + growthRate) ** year;
  });
  const total = premiums.reduce((sum, premium, year) => sum + premium * Math.min(1, bridgeYears - year), 0);

  return {
    ok: true,
    result: {
      bridgeYears,
      totalEstimatedCost: Math.round(total),
      lastYearPremium: Math.round(premiums[premiums.length - 1] ?? 0),
      medicareEligibilityAge: MEDICARE_ELIGIBILITY_AGE,
      noGapNeeded,
      totalFromTodaysPrice: Math.round(total * (1 + growthRate) ** (input.retirementAge - input.currentAge)),
    },
  };
}
