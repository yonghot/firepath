import type { FIREInput, FIREOutput, FIREType } from '@/types/fire.types';
import { FIRE_LABELS, FIRE_TYPES } from '@/constants/fire-colors';
import { MAX_SIMULATION_AGE, SLIDER_CONFIGS } from '@/constants/fire-defaults';
import { coastNotReached, coastThresholdAtAge } from '@/lib/engine/coast-threshold';
import { calculateFIRE } from '@/lib/engine/fire-calculator';
import { formatCurrencyFull } from '@/lib/utils/format';

export interface ResultRow {
  type: FIREType;
  name: string;
  meaning: string;
  age: number | null;
  ageText: string;
  amount: number;
  amountText: string;
}

export const roundThousand = (n: number) => (n >= 10_000 ? Math.round(n / 1000) * 1000 : Math.round(n));
const inYears = (n: number) => `in ${n} ${n === 1 ? 'year' : 'years'}`;

export const yearlySavings = (input: FIREInput) => Math.round(input.annualIncome * input.savingsRate);

function meaningOf(type: FIREType, age: number | null, monthly: number, retireBy: number): string {
  if (type === 'coast') {
    if (age === null) return 'amount needed today to stop saving';
    return age < retireBy ? `saving can stop, work goes on until ${retireBy}` : 'saving can stop, the full amount is saved';
  }
  const spend = `${formatCurrencyFull(monthly)} a month`;
  return type === 'barista' ? `part-time work plus ${spend}` : `retire on ${spend}`;
}

export function resultRows(input: FIREInput, output: FIREOutput): ResultRow[] {
  return FIRE_TYPES.map((type) => {
    const { reachAge: age, targetAmount, monthlyPassiveIncome } = output.results[type];
    const isCoast = type === 'coast';
    const amount = isCoast ? Math.round(age === null ? targetAmount : coastThresholdAtAge(input, age)) : targetAmount;
    return {
      type,
      name: FIRE_LABELS[type].replace(' FIRE', ''),
      meaning: meaningOf(type, age, monthlyPassiveIncome, input.retirementAge),
      age,
      ageText: age !== null ? String(age) : isCoast ? `Not ${coastNotReached(input)}` : `After ${MAX_SIMULATION_AGE}`,
      amount,
      amountText: formatCurrencyFull(amount),
    };
  }).sort((a, b) => (a.age ?? Infinity) - (b.age ?? Infinity) || a.amount - b.amount);
}

export function answerSentence(input: FIREInput, output: FIREOutput): string {
  const { reachAge, yearsToReach } = output.results.regular;
  if (reachAge === null || yearsToReach === null || yearsToReach > 0) {
    const yearly = yearlySavings(input);
    const how = yearly > 0 ? `Saving ${formatCurrencyFull(yearly)} a year` : 'Growth alone, with no new savings,';
    return reachAge === null || yearsToReach === null
      ? `${how} would not reach it by age ${MAX_SIMULATION_AGE}.`
      : `${how} could reach it at age ${reachAge}, ${inYears(yearsToReach)}.`;
  }
  return 'The amount saved so far already covers it.';
}

const HIGHEST_RATE = SLIDER_CONFIGS.find((c) => c.key === 'savingsRate')!.max;

/** Spending less does not raise the savings by itself. What it would change to save the difference; null when that brings no earlier age. */
export function savingTheDifference(
  input: FIREInput,
  output: FIREOutput,
  spentBefore: number,
): { freed: string; savingsRate: number; text: string } | null {
  const less = spentBefore - input.annualExpenses;
  const savingsRate = Number((input.savingsRate + less / input.annualIncome).toFixed(8));
  if (less <= 0 || savingsRate > HIGHEST_RATE) return null;
  const now = output.results.regular.reachAge;
  const { reachAge, yearsToReach } = calculateFIRE({ ...input, savingsRate }).results.regular;
  if (reachAge === null || yearsToReach === null || (now !== null && reachAge >= now)) return null;
  const freed = formatCurrencyFull(less);
  return {
    freed,
    savingsRate,
    text: `This still saves ${formatCurrencyFull(yearlySavings(input))} a year. If you also save the ${freed} you no longer spend: age ${reachAge}, ${inYears(yearsToReach)}.`,
  };
}

export function growthFinding(input: FIREInput, output: FIREOutput): string {
  const { reachAge, yearsToReach, targetAmount } = output.results.regular;
  const start = formatCurrencyFull(input.currentNetWorth);
  const target = formatCurrencyFull(targetAmount);
  if (yearsToReach === 0) return `${start} already covers the ${target} needed`;
  const yearly = yearlySavings(input);
  const adding = `${formatCurrencyFull(yearly)} a year`;
  const from = yearly === 0 ? start : input.currentNetWorth === 0 ? adding : `${start} plus ${adding}`;
  if (reachAge !== null) return `${from} could reach ${target} by age ${reachAge}`;
  const last = output.timeline[output.timeline.length - 1];
  return `${from} could come to ${formatCurrencyFull(roundThousand(last.netWorth))} by age ${last.age}, short of ${target}`;
}

export function chartRange(output: FIREOutput): { ages: [number, number]; ticks: number[]; top: number; amountTicks: number[] } {
  const first = output.timeline[0].age;
  const last = output.timeline[output.timeline.length - 1].age;
  const reached = FIRE_TYPES.map((type) => output.results[type].reachAge).filter((age): age is number => age !== null);
  const end = reached.length === FIRE_TYPES.length ? Math.min(last, Math.max(...reached, first + 10) + 4) : last;
  const step = [1, 2, 5, 10, 20].find((s) => (end - first) / s <= 5) ?? 20;
  const ticks: number[] = [];
  for (let age = Math.ceil(first / step) * step; age <= end; age += step) ticks.push(age);
  const highest = Math.max(...output.timeline.filter((t) => t.age <= end).map((t) => t.netWorth), 1);
  const base = 10 ** Math.floor(Math.log10(highest));
  const amountStep = [0.25, 0.5, 1, 2, 2.5, 5].map((m) => m * base).find((s) => highest / s <= 4) ?? 5 * base;
  const top = Math.ceil(highest / amountStep) * amountStep;
  const amountTicks: number[] = [];
  for (let v = 0; v <= top + 1; v += amountStep) amountTicks.push(v);
  return { ages: [first, end], ticks, top, amountTicks };
}
