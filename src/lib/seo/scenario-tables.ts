import { calculateFIRE } from '@/lib/engine/fire-calculator';
import { DEFAULT_INPUT } from '@/constants/fire-defaults';
import { realReturnOf } from '@/lib/engine/coast-threshold';
import type { FIREType } from '@/types/fire.types';

export type MultipleFireType = Exclude<FIREType, 'coast'>;

export const SWR_TABLE_RATES = [0.03, 0.0325, 0.035, 0.0375, 0.04, 0.0425, 0.045, 0.0475, 0.05] as const;
export const COAST_GRID_YEARS = [10, 15, 20, 25, 30, 35, 40] as const;
export const COAST_GRID_NOMINAL_RETURNS = [0.05, 0.06, 0.07, 0.08, 0.09] as const;
export const REACH_GRID_EXPENSES = [30000, 40000, 50000, 60000] as const;
export const REACH_GRID_SAVINGS_RATES = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6] as const;
export const YEARS_BY_SAVINGS_RATES = [0.2, 0.3, 0.4, 0.5, 0.6, 0.7] as const;

export interface SwrTargetRow {
  swr: number;
  targets: Record<MultipleFireType, number>;
}

export interface CoastGridColumn {
  nominalReturn: number;
  realReturn: number;
}

export interface CoastGridRow {
  yearsToRetirement: number;
  startAge: number;
  seeds: number[];
}

export interface CoastSeedGrid {
  retirementAge: number;
  inflation: number;
  regularTarget: number;
  columns: CoastGridColumn[];
  rows: CoastGridRow[];
}

export const OVER_INCOME = 'over income';
/** An age, "80+" when the target is not reached by 80, or OVER_INCOME when saving and spending add up to more than the income. */
export type ReachCell = number | '80+' | typeof OVER_INCOME;

export interface ReachGridRow {
  annualExpenses: number;
  reachAges: ReachCell[];
}

export interface RegularReachGrid {
  savingsRates: number[];
  annualIncome: number;
  rows: ReachGridRow[];
}

export function swrTargetTable(): SwrTargetRow[] {
  return SWR_TABLE_RATES.map((swr) => {
    const { results } = calculateFIRE({ ...DEFAULT_INPUT, safeWithdrawalRate: swr });
    return {
      swr,
      targets: {
        lean: results.lean.targetAmount,
        regular: results.regular.targetAmount,
        fat: results.fat.targetAmount,
        barista: results.barista.targetAmount,
      },
    };
  });
}

export function coastSeedGrid(): CoastSeedGrid {
  const retirementAge = DEFAULT_INPUT.retirementAge;
  return {
    retirementAge,
    inflation: DEFAULT_INPUT.inflation,
    regularTarget: calculateFIRE(DEFAULT_INPUT).results.regular.targetAmount,
    columns: COAST_GRID_NOMINAL_RETURNS.map((nominalReturn) => ({
      nominalReturn,
      realReturn: realReturnOf({ expectedReturn: nominalReturn, inflation: DEFAULT_INPUT.inflation }),
    })),
    rows: COAST_GRID_YEARS.map((yearsToRetirement) => ({
      yearsToRetirement,
      startAge: retirementAge - yearsToRetirement,
      seeds: COAST_GRID_NOMINAL_RETURNS.map(
        (expectedReturn) =>
          calculateFIRE({ ...DEFAULT_INPUT, currentAge: retirementAge - yearsToRetirement, expectedReturn }).results.coast.targetAmount,
      ),
    })),
  };
}

export interface SavingsRateRow {
  savingsRate: number;
  years: number;
}

/** Years to the Regular FIRE target from nothing saved, when all take-home pay that is not saved is spent. The same at any pay. */
export function yearsBySavingsRate(): SavingsRateRow[] {
  return YEARS_BY_SAVINGS_RATES.map((savingsRate) => {
    const { yearsToReach } = calculateFIRE({
      ...DEFAULT_INPUT,
      currentNetWorth: 0,
      savingsRate,
      annualExpenses: DEFAULT_INPUT.annualIncome * (1 - savingsRate),
    }).results.regular;
    if (yearsToReach === null) throw new Error(`savings rate ${savingsRate} does not reach the target`);
    return { savingsRate, years: yearsToReach };
  });
}

export function regularReachGrid(): RegularReachGrid {
  const { annualIncome } = DEFAULT_INPUT;
  const cell = (annualExpenses: number, savingsRate: number): ReachCell =>
    annualExpenses + annualIncome * savingsRate > annualIncome
      ? OVER_INCOME
      : (calculateFIRE({ ...DEFAULT_INPUT, annualExpenses, savingsRate }).results.regular.reachAge ?? '80+');
  return {
    savingsRates: [...REACH_GRID_SAVINGS_RATES],
    annualIncome,
    rows: REACH_GRID_EXPENSES.map((annualExpenses) => ({
      annualExpenses,
      reachAges: REACH_GRID_SAVINGS_RATES.map((savingsRate) => cell(annualExpenses, savingsRate)),
    })),
  };
}
