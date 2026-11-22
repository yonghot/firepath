/**
 * lib/seo/statistics.ts — 부속P CODE-04 statistics aggregation.
 *
 * Aggregates the SAME compute engine used by the calculator (calculateFIRE)
 * across a fixed matrix of real scenarios into citable scenario figures
 * (calculated, not survey data) for the /fire-statistics page: a headline figure, a ranked
 * table, and 3-5 one-line quotable findings. Every number here is derived
 * from calculateFIRE()/figures.ts — nothing is fabricated or hand-typed.
 *
 * The scenario matrix is deliberately small and fixed (5 target-retirement-age
 * scenarios x 5 FIRE types = 25 real computed data points) rather than a
 * combinatorial explosion — this is a single aggregate statistics page, not
 * a programmatic page farm (부속P §8 anti-pattern #11).
 */

import { calculateFIRE } from '@/lib/engine/fire-calculator';
import { DEFAULT_INPUT, FIRE_MULTIPLIERS } from '@/constants/fire-defaults';
import { FIRE_LABELS, FIRE_TYPES } from '@/constants/fire-colors';
import { formatCurrencyFull } from '@/lib/utils/format';
import { CORE_FIGURES } from '@/lib/figures';
import { calculateFIRETargets } from '@/lib/engine/fire-targets';
import { coastThresholdAtAge, realReturnOf } from '@/lib/engine/coast-threshold';
import { getPageLastModified } from '@/lib/content-pages';
import { coastSeedGrid, regularReachGrid, swrTargetTable, type CoastSeedGrid, type RegularReachGrid, type SwrTargetRow } from '@/lib/seo/scenario-tables';
import type { FIREType } from '@/types/fire.types';

/** Retirement-age scenarios aggregated for the cross-scenario comparison table. */
export const STATISTICS_RETIREMENT_AGE_SCENARIOS = [40, 45, 50, 55, 60] as const;

export interface StatisticsScenarioRow {
  retirementAge: number;
  targets: Record<FIREType, number>;
}

export interface StatisticsFireTypeRow {
  type: FIREType;
  label: string;
  multiplier: number | 'discounted seed';
  targetAmount: number;
  monthlyPassiveIncome: number;
  /** What targetAmount is: Coast FIRE's is the seed needed today, not a full target. */
  targetMeaning: string;
  /** What monthlyPassiveIncome is paid from. */
  monthlyMeaning: string;
}

export const COAST_THRESHOLD_AGES = [30, 35, 40, 45, 50, 55, 60] as const;

export interface CoastSeedBasis {
  currentAge: number;
  retirementAge: number;
  expectedReturn: number;
  inflation: number;
  realReturn: number;
}

export interface CoastThresholdRow {
  age: number;
  threshold: number;
}

export interface FireStatisticsDataset {
  /** ISO date of the last real change to the figures (the /fire-statistics registry date). */
  lastUpdated: string;
  /** Headline stat sentence — the single most citable number on the page. */
  headline: {
    text: string;
    value: string;
  };
  /** The four expense-multiple types ranked descending by targetAmount at default inputs (Coast is not an expense multiple and is not ranked). */
  rankedFireTypes: StatisticsFireTypeRow[];
  /** Coast FIRE seed at default inputs, unranked, with the inputs it depends on. */
  coastSeed: StatisticsFireTypeRow & { basis: CoastSeedBasis };
  /** Coast-ready threshold by age at default inputs (retirement age fixed). */
  coastThresholds: CoastThresholdRow[];
  swrTargets: SwrTargetRow[];
  coastSeedGrid: CoastSeedGrid;
  regularReachGrid: RegularReachGrid;
  /** Cross-scenario table: FIRE target amounts at 5 different retirement ages. */
  scenarios: StatisticsScenarioRow[];
  /** 3-5 one-line, pull-quote-ready findings computed from the dataset above. */
  findings: string[];
  /** Sentence under the retirement-age table: which targets ignore retirement age and which way the Coast seed moves. */
  retirementAgeNote: string;
  sources: { label: string; url: string; note: string }[];
}

const PER_EXPENSE_INCREMENT = 1000;

const shortName = (type: FIREType): string => FIRE_LABELS[type].replace(/ FIRE$/, '');

function joinNames(names: string[]): string {
  if (names.length < 2) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/** Lowest and highest target among the types whose target is an expense multiple (Coast is a discounted seed and is not comparable). */
export function expenseMultipleExtremes(rows: StatisticsFireTypeRow[]): {
  count: number;
  lowest: StatisticsFireTypeRow;
  highest: StatisticsFireTypeRow;
} {
  const multiple = rows.filter((r) => r.multiplier !== 'discounted seed');
  return {
    count: multiple.length,
    lowest: multiple.reduce((a, b) => (b.targetAmount < a.targetAmount ? b : a)),
    highest: multiple.reduce((a, b) => (b.targetAmount > a.targetAmount ? b : a)),
  };
}

function fmtShort(n: number): string {
  return n >= 1_000_000 ? `$${(n / 1_000_000).toFixed(2)}M` : `$${Math.round(n / 1000)}K`;
}

export function targetMeaning(type: FIREType): string {
  return type === 'coast' ? 'Seed needed today (the Regular FIRE target discounted to today)' : 'Target amount';
}

/** Builds the full statistics dataset. Pure function — same output every call (no randomness; the date is the registry date). */
export function buildFireStatisticsDataset(): FireStatisticsDataset {
  const { results: defaultResults } = calculateFIRE(DEFAULT_INPUT);

  const buildRow = (type: FIREType): StatisticsFireTypeRow => ({
    type,
    label: FIRE_LABELS[type],
    multiplier: type === 'coast' ? ('discounted seed' as const) : FIRE_MULTIPLIERS[type],
    targetAmount: defaultResults[type].targetAmount,
    monthlyPassiveIncome: defaultResults[type].monthlyPassiveIncome,
    targetMeaning: targetMeaning(type),
    monthlyMeaning:
      type === 'coast'
        ? 'Monthly passive income at retirement, from the full Regular FIRE target'
        : 'Monthly passive income at the target',
  });
  const rankedFireTypes = FIRE_TYPES.filter((type) => type !== 'coast')
    .map(buildRow)
    .sort((a, b) => b.targetAmount - a.targetAmount);
  const coastSeed = {
    ...buildRow('coast'),
    basis: {
      currentAge: DEFAULT_INPUT.currentAge,
      retirementAge: DEFAULT_INPUT.retirementAge,
      expectedReturn: DEFAULT_INPUT.expectedReturn,
      inflation: DEFAULT_INPUT.inflation,
      realReturn: realReturnOf(DEFAULT_INPUT),
    },
  };
  const coastThresholds = COAST_THRESHOLD_AGES.map((age) => ({
    age,
    threshold: Math.round(coastThresholdAtAge(DEFAULT_INPUT, age)),
  }));

  const scenarios: StatisticsScenarioRow[] = STATISTICS_RETIREMENT_AGE_SCENARIOS.map((retirementAge) => {
    const { results } = calculateFIRE({ ...DEFAULT_INPUT, retirementAge });
    const targets = Object.fromEntries(
      FIRE_TYPES.map((type) => [type, results[type].targetAmount])
    ) as Record<FIREType, number>;
    return { retirementAge, targets };
  });

  const fatRow = rankedFireTypes.find((r) => r.type === 'fat')!;
  const leanRow = rankedFireTypes.find((r) => r.type === 'lean')!;
  const baristaRow = rankedFireTypes.find((r) => r.type === 'barista')!;
  const regularRow = rankedFireTypes.find((r) => r.type === 'regular')!;

  const fatVsLean = (fatRow.targetAmount / leanRow.targetAmount).toFixed(2);
  const regularVsBarista = (regularRow.targetAmount / baristaRow.targetAmount).toFixed(2);

  const youngest = scenarios[0];
  const oldest = scenarios[scenarios.length - 1];
  const coastYoungest = youngest.targets.coast;
  const coastOldest = oldest.targets.coast;
  const coastShrinks = coastOldest < coastYoungest;
  const coastChangePct = (Math.abs(1 - coastOldest / coastYoungest) * 100).toFixed(0);
  const coastRow = coastSeed;

  const independentOfAge = FIRE_TYPES.filter((type) =>
    scenarios.every((s) => s.targets[type] === youngest.targets[type])
  );
  const independentNames = joinNames(independentOfAge.map(shortName));

  const baseExact = calculateFIRETargets(DEFAULT_INPUT.annualExpenses, DEFAULT_INPUT.safeWithdrawalRate);
  const bumpedExact = calculateFIRETargets(
    DEFAULT_INPUT.annualExpenses + PER_EXPENSE_INCREMENT,
    DEFAULT_INPUT.safeWithdrawalRate
  );
  const coastDiscount = Math.pow(1 + realReturnOf(DEFAULT_INPUT), DEFAULT_INPUT.retirementAge - DEFAULT_INPUT.currentAge);
  const incrementClauses = [
    ...rankedFireTypes.map((row) => {
      const type = row.type as Exclude<FIREType, 'coast'>;
      return `${formatCurrencyFull(Math.round(bumpedExact[type] - baseExact[type]))} to ${row.label}`;
    }),
    `${formatCurrencyFull(Math.round((bumpedExact.regular - baseExact.regular) / coastDiscount))} to the Coast FIRE seed`,
  ];

  const swrPct = (DEFAULT_INPUT.safeWithdrawalRate * 100).toFixed(0);
  const expenses = DEFAULT_INPUT.annualExpenses.toLocaleString('en-US');
  const { count: multipleCount, lowest, highest } = expenseMultipleExtremes(rankedFireTypes);
  const spreadPct = ((highest.targetAmount / lowest.targetAmount - 1) * 100).toFixed(0);

  const findings: string[] = [
    `The Fat FIRE target is ${fatVsLean} times the Lean FIRE target at the same $${expenses}/yr expense base (${formatCurrencyFull(fatRow.targetAmount)} vs. ${formatCurrencyFull(leanRow.targetAmount)}).`,
    `The Regular FIRE target is ${regularVsBarista} times the Barista FIRE target (${formatCurrencyFull(regularRow.targetAmount)} vs. ${formatCurrencyFull(baristaRow.targetAmount)}).`,
    `Retiring at ${oldest.retirementAge} instead of ${youngest.retirementAge} ${coastShrinks ? 'cuts' : 'raises'} the Coast FIRE seed amount needed today by ${coastChangePct}% (${formatCurrencyFull(coastYoungest)} to ${formatCurrencyFull(coastOldest)}).`,
    `Across the ${scenarios.length} retirement-age scenarios (${youngest.retirementAge}-${oldest.retirementAge}), the ${independentNames} targets stay flat (Regular FIRE: ${formatCurrencyFull(regularRow.targetAmount)} at each retirement age).`,
    `At the default ${swrPct}% Safe Withdrawal Rate, each extra ${formatCurrencyFull(PER_EXPENSE_INCREMENT)}/yr of expenses adds ${joinNames(incrementClauses)}.`,
  ];

  const retirementAgeNote = `${independentNames} targets do not depend on retirement age; Coast FIRE's discounted seed amount ${coastShrinks ? 'shrinks' : 'grows'} the later you retire.`;

  return {
    lastUpdated: getPageLastModified('/fire-statistics'),
    headline: {
      text: `At the default ${swrPct}% Safe Withdrawal Rate and $${expenses}/yr expenses, targets across the ${multipleCount} expense-multiple FIRE types range from ${formatCurrencyFull(lowest.targetAmount)} (${shortName(lowest.type)}) to ${formatCurrencyFull(highest.targetAmount)} (${shortName(highest.type)}) — a ${spreadPct}% spread. Coast FIRE is not an expense multiple: it is a ${formatCurrencyFull(coastRow.targetAmount)} seed needed today (age ${coastSeed.basis.currentAge}, retire at ${coastSeed.basis.retirementAge}, ${(coastSeed.basis.expectedReturn * 100).toFixed(0)}% nominal return, ${(coastSeed.basis.inflation * 100).toFixed(0)}% inflation).`,
      value: `${formatCurrencyFull(lowest.targetAmount)} – ${formatCurrencyFull(highest.targetAmount)}`,
    },
    rankedFireTypes,
    coastSeed,
    coastThresholds,
    swrTargets: swrTargetTable(),
    coastSeedGrid: coastSeedGrid(),
    regularReachGrid: regularReachGrid(),
    scenarios,
    findings,
    retirementAgeNote,
    sources: [
      { label: 'AAII Journal, February 1998 — withdrawal-rate study design', url: CORE_FIGURES.safeWithdrawalRate.source as string, note: 'Study design. The default withdrawal rate is a FIREPath assumption.' },
      { label: 'NYU Stern historical U.S. equity return data', url: CORE_FIGURES.expectedReturn.source as string, note: 'Long-run U.S. stock return. The default nominal return is a FIREPath assumption.' },
      { label: 'FRED CPIAUCNS — U.S. consumer price index', url: CORE_FIGURES.inflation.source as string, note: 'CPI series. The default inflation rate is a FIREPath assumption.' },
    ],
  };
}

/** Small helper re-exported for the OG image / page so they never diverge from fmtShort's rounding. */
export { fmtShort as formatShortCurrency };
