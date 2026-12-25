import type { SliderConfig, FIREInput, FIREType } from '@/types/fire.types';

/** Multipliers applied to annual expenses (divided by SWR) to get FIRE target */
export const FIRE_MULTIPLIERS: Record<Exclude<FIREType, 'coast'>, number> = {
  lean: 0.6,
  regular: 1.0,
  fat: 1.5,
  barista: 0.5,
};

export const SLIDER_CONFIGS: SliderConfig[] = [
  { key: 'currentAge', label: 'Age now', min: 18, max: 70, step: 1, defaultValue: 30, unit: 'year' },
  { key: 'annualExpenses', label: 'Spending', min: 10000, max: 500000, step: 1000, defaultValue: 40000, unit: 'dollar', per: 'a year' },
  { key: 'annualIncome', label: 'Income before tax', min: 10000, max: 1000000, step: 1000, defaultValue: 80000, unit: 'dollar', per: 'a year' },
  { key: 'savingsRate', label: 'You save', min: 0, max: 0.9, step: 0.01, defaultValue: 0.3, unit: 'percent', per: 'of income' },
  { key: 'currentNetWorth', label: 'Saved and invested so far, minus debts', min: 0, max: 10000000, step: 1000, defaultValue: 50000, unit: 'dollar', wide: true },
  { key: 'retirementAge', label: 'Retire by age', min: 25, max: 80, step: 1, defaultValue: 65, unit: 'year', advanced: true },
  { key: 'expectedReturn', label: 'Investment return', min: 0.01, max: 0.15, step: 0.005, defaultValue: 0.07, unit: 'percent', per: 'a year', advanced: true },
  { key: 'inflation', label: 'Inflation', min: 0, max: 0.1, step: 0.005, defaultValue: 0.03, unit: 'percent', per: 'a year', advanced: true },
  { key: 'safeWithdrawalRate', label: 'Withdrawal rate', min: 0.02, max: 0.06, step: 0.0025, defaultValue: 0.04, unit: 'percent', per: 'a year', advanced: true },
];

export const DEFAULT_INPUT: FIREInput = Object.fromEntries(
  SLIDER_CONFIGS.map((c) => [c.key, c.defaultValue])
) as unknown as FIREInput;

export const MAX_SIMULATION_AGE = 80;
