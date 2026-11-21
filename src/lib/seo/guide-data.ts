import { calculateFIRE } from '@/lib/engine/fire-calculator';
import { calculateHealthcareBridge } from '@/lib/engine/healthcare-bridge';
import { coastThresholdAtAge, realReturnOf } from '@/lib/engine/coast-threshold';
import { DEFAULT_INPUT, FIRE_MULTIPLIERS } from '@/constants/fire-defaults';
import type { FIREInput } from '@/types/fire.types';
import { formatCurrencyFull, formatPercent } from '@/lib/utils/format';
import { MAIN_VARIANT, SWR_BACKTEST, allocationsOf, horizonsOf, pct2, safemaxCell, stocksLabel } from '@/lib/data/swr-backtest';
import { ledgerRead, type LedgerRow } from '@/lib/data/source-ledger';

export const GUIDE_COAST_AGES = [30, 35, 40, 45, 50] as const;
export const GUIDE_BRIDGE_EXAMPLE = { currentAge: DEFAULT_INPUT.currentAge, retirementAge: 50, annualPremium: 7200, annualGrowthRate: 0.05 };

const pctd = (v: number, d: number): string => `${(v * 100).toFixed(d)}%`;
const pctOf = (fraction: number): string => `${Math.round(fraction * 100)}%`;
export const ageText = (age: number | null): string => (age === null ? '80+' : String(age));

export interface CriteriaRow {
  type: 'lean' | 'regular' | 'fat' | 'barista' | 'coast';
  label: string;
  condition: string;
  target: number;
  targetLabel: string;
  reachAge: number | null;
}

export function decisionCriteria(): CriteriaRow[] {
  const { results } = calculateFIRE(DEFAULT_INPUT);
  const expenses = DEFAULT_INPUT.annualExpenses;
  const swr = formatPercent(DEFAULT_INPUT.safeWithdrawalRate);
  const spend = (multiplier: number) => formatCurrencyFull(expenses * multiplier);
  const spendRow = (type: 'lean' | 'regular' | 'fat', label: string): CriteriaRow => ({
    type,
    label,
    condition: `Net worth pays ${pctOf(FIRE_MULTIPLIERS[type])} of current expenses (${spend(FIRE_MULTIPLIERS[type])}/yr) at a ${swr} withdrawal rate`,
    target: results[type].targetAmount,
    targetLabel: 'Target',
    reachAge: results[type].reachAge,
  });
  return [
    spendRow('lean', 'Lean FIRE'),
    spendRow('regular', 'Regular FIRE'),
    spendRow('fat', 'Fat FIRE'),
    {
      type: 'barista',
      label: 'Barista FIRE',
      condition: `Net worth pays ${pctOf(FIRE_MULTIPLIERS.barista)} of current expenses (${spend(FIRE_MULTIPLIERS.barista)}/yr) at a ${swr} withdrawal rate; part-time income covers the other ${spend(1 - FIRE_MULTIPLIERS.barista)}/yr`,
      target: results.barista.targetAmount,
      targetLabel: 'Target',
      reachAge: results.barista.reachAge,
    },
    {
      type: 'coast',
      label: 'Coast FIRE',
      condition: `Net worth at or above the Regular FIRE target discounted to that age at the ${pctd(realReturnOf(DEFAULT_INPUT), 2)} real return, with no further contributions until age ${DEFAULT_INPUT.retirementAge}`,
      target: results.coast.targetAmount,
      targetLabel: `Seed at age ${DEFAULT_INPUT.currentAge}`,
      reachAge: results.coast.reachAge,
    },
  ];
}

export interface CoastAgeRow {
  age: number;
  threshold: number;
  shareOfRegular: number;
}

export function guideCoastThresholds(): CoastAgeRow[] {
  const regular = calculateFIRE(DEFAULT_INPUT).results.regular.targetAmount;
  return GUIDE_COAST_AGES.map((age) => {
    const threshold = Math.round(coastThresholdAtAge(DEFAULT_INPUT, age));
    return { age, threshold, shareOfRegular: (threshold / regular) * 100 };
  });
}

interface StepSpec {
  key: keyof FIREInput;
  label: string;
  lower: number;
  higher: number;
  format: (n: number) => string;
}

export const STEP_SENSITIVITY: StepSpec[] = [
  { key: 'savingsRate', label: 'Savings rate', lower: 0.2, higher: 0.4, format: formatPercent },
  { key: 'annualIncome', label: 'Annual income', lower: 70000, higher: 90000, format: formatCurrencyFull },
  { key: 'annualExpenses', label: 'Annual expenses', lower: 35000, higher: 45000, format: formatCurrencyFull },
  { key: 'expectedReturn', label: 'Nominal return', lower: 0.06, higher: 0.08, format: formatPercent },
  { key: 'safeWithdrawalRate', label: 'Safe withdrawal rate', lower: 0.035, higher: 0.045, format: (n) => pctd(n, 2) },
  { key: 'currentNetWorth', label: 'Current net worth', lower: 0, higher: 100000, format: formatCurrencyFull },
];

export interface StepSensitivityCell {
  valueText: string;
  reachAge: number | null;
  changeYears: number | null;
}

export interface StepSensitivityRow {
  key: keyof FIREInput;
  label: string;
  lower: StepSensitivityCell;
  base: StepSensitivityCell;
  higher: StepSensitivityCell;
}

const regularReach = (override: Partial<FIREInput>): number | null =>
  calculateFIRE({ ...DEFAULT_INPUT, ...override }).results.regular.reachAge;

export function stepSensitivity(): StepSensitivityRow[] {
  const baseAge = regularReach({});
  const cell = (spec: StepSpec, value: number): StepSensitivityCell => {
    const reachAge = regularReach({ [spec.key]: value });
    return {
      valueText: spec.format(value),
      reachAge,
      changeYears: reachAge === null || baseAge === null ? null : reachAge - baseAge,
    };
  };
  return STEP_SENSITIVITY.map((spec) => ({
    key: spec.key,
    label: spec.label,
    lower: cell(spec, spec.lower),
    base: cell(spec, DEFAULT_INPUT[spec.key] as number),
    higher: cell(spec, spec.higher),
  }));
}

export const changeText = (years: number | null): string =>
  years === null ? 'n/a' : years === 0 ? 'baseline' : `${years > 0 ? '+' : '-'}${Math.abs(years)} yr`;

export interface WorkedStep {
  label: string;
  value: string;
}

export interface WorkedCalculation {
  id: 'regular-target' | 'coast-seed' | 'bridge-cost';
  title: string;
  steps: WorkedStep[];
  result: string;
}

export function workedCalculations(): WorkedCalculation[] {
  const { results } = calculateFIRE(DEFAULT_INPUT);
  const expenses = DEFAULT_INPUT.annualExpenses;
  const swr = DEFAULT_INPUT.safeWithdrawalRate;
  const years = DEFAULT_INPUT.retirementAge - DEFAULT_INPUT.currentAge;
  const real = realReturnOf(DEFAULT_INPUT);
  const growth = Math.pow(1 + real, years);
  const bridge = calculateHealthcareBridge(GUIDE_BRIDGE_EXAMPLE);
  if (!bridge.ok) throw new Error('guide bridge example is invalid');
  const g = GUIDE_BRIDGE_EXAMPLE.annualGrowthRate;
  const n = bridge.result.bridgeYears;
  const factor = (Math.pow(1 + g, n) - 1) / g;
  return [
    {
      id: 'regular-target',
      title: 'Regular FIRE target',
      steps: [
        { label: 'Annual expenses', value: formatCurrencyFull(expenses) },
        { label: 'Multiplier', value: FIRE_MULTIPLIERS.regular.toFixed(2) },
        { label: 'Withdrawal rate', value: pctd(swr, 2) },
        { label: 'Target = expenses x multiplier / withdrawal rate', value: formatCurrencyFull(results.regular.targetAmount) },
      ],
      result: `${formatCurrencyFull(results.regular.targetAmount)} Regular FIRE target`,
    },
    {
      id: 'coast-seed',
      title: `Coast FIRE seed at age ${DEFAULT_INPUT.currentAge}`,
      steps: [
        { label: 'Nominal return / inflation', value: `${pctd(DEFAULT_INPUT.expectedReturn, 2)} / ${pctd(DEFAULT_INPUT.inflation, 2)}` },
        { label: 'Real return = (1 + nominal) / (1 + inflation) - 1', value: pctd(real, 4) },
        { label: `Years to age ${DEFAULT_INPUT.retirementAge}`, value: String(years) },
        { label: `Growth factor = (1 + real return)^${years}`, value: growth.toFixed(4) },
        { label: 'Regular FIRE target', value: formatCurrencyFull(results.regular.targetAmount) },
        { label: 'Seed = target / growth factor', value: formatCurrencyFull(results.coast.targetAmount) },
      ],
      result: `${formatCurrencyFull(results.coast.targetAmount)} seed needed today`,
    },
    {
      id: 'bridge-cost',
      title: `Healthcare bridge when retiring at ${GUIDE_BRIDGE_EXAMPLE.retirementAge}`,
      steps: [
        { label: 'Annual premium (user-supplied example)', value: formatCurrencyFull(GUIDE_BRIDGE_EXAMPLE.annualPremium) },
        { label: 'Premium growth (adjustable assumption)', value: pctd(g, 2) },
        { label: `Bridge years = 65 - ${GUIDE_BRIDGE_EXAMPLE.retirementAge}`, value: String(n) },
        { label: `Sum factor = ((1 + growth)^${n} - 1) / growth`, value: factor.toFixed(4) },
        { label: 'Total = premium x sum factor', value: formatCurrencyFull(bridge.result.totalEstimatedCost) },
      ],
      result: `${formatCurrencyFull(bridge.result.totalEstimatedCost)} estimated premiums before Medicare`,
    },
  ];
}

export interface SafemaxTable {
  allocations: number[];
  rows: { horizonYears: number; cells: { stocksPct: number; text: string }[] }[];
}

export function guideSafemaxTable(): SafemaxTable {
  const allocations = allocationsOf();
  return {
    allocations,
    rows: horizonsOf().map((horizonYears) => ({
      horizonYears,
      cells: allocations.map((stocksPct) => ({ stocksPct, text: pct2(safemaxCell(SWR_BACKTEST, MAIN_VARIANT, horizonYears, stocksPct).safemaxPct) })),
    })),
  };
}

export const GUIDE_SOURCE_IDS = [
  'shiller-ie-data',
  'fred-cpiaucns-crosscheck',
  'fred-gs10-crosscheck',
  'nyu-histretsp',
  'medicare-gov-start',
  'ussc-426-ssa-226',
] as const;

export function guideSources(): LedgerRow[] {
  return GUIDE_SOURCE_IDS.map((id) => ledgerRead(id));
}

export { stocksLabel };
