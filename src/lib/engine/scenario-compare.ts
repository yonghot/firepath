import type { FIREInput, FIREType, Scenario } from '@/types/fire.types';
import { MAX_SIMULATION_AGE } from '@/constants/fire-defaults';
import { roundThousand, yearlySavings } from '@/lib/engine/result-view';
import { formatCurrencyFull, pointsText } from '@/lib/utils/format';

export interface MergedDataPoint {
  age: number;
  netWorthA?: number;
  netWorthB?: number;
}

export function mergeTimelines(a: Scenario, b: Scenario): MergedDataPoint[] {
  const byAge = new Map<number, MergedDataPoint>();
  for (const { age, netWorth } of a.output.timeline) byAge.set(age, { age, netWorthA: netWorth });
  for (const { age, netWorth } of b.output.timeline) byAge.set(age, { ...(byAge.get(age) ?? { age }), netWorthB: netWorth });
  return [...byAge.values()].sort((x, y) => x.age - y.age);
}

const years = (n: number) => `${n} ${n === 1 ? 'year' : 'years'}`;

/** How the second scenario differs from the first for one FIRE type. */
export function ageDifference([a, b]: [Scenario, Scenario], type: FIREType): string {
  const first = a.output.results[type].reachAge;
  const second = b.output.results[type].reachAge;
  if (first === null || second === null) return first === second ? 'neither reaches it' : 'only one reaches it';
  if (first === second) return 'same age';
  return `${years(Math.abs(first - second))} ${second < first ? 'earlier' : 'later'}`;
}

/** What the savings chart shows at the first scenario's retirement age, or at the last age both have. */
export function savingsFinding([a, b]: [Scenario, Scenario]): string {
  const shared = mergeTimelines(a, b).filter((p) => p.netWorthA !== undefined && p.netWorthB !== undefined);
  const point = shared.find((p) => p.age === a.input.retirementAge) ?? shared[shared.length - 1];
  const gap = roundThousand(Math.abs(point.netWorthB! - point.netWorthA!));
  if (gap === 0) return `Both could have the same savings at ${point.age}`;
  const [more, less] = point.netWorthB! > point.netWorthA! ? [b, a] : [a, b];
  return `At ${point.age}, ${more.name} could have ${formatCurrencyFull(gap)} more than ${less.name}`;
}

const ALSO: [keyof FIREInput, (input: FIREInput) => string][] = [
  ['currentAge', (i) => `age ${i.currentAge} now`],
  ['currentNetWorth', (i) => `${formatCurrencyFull(i.currentNetWorth)} saved so far`],
  ['retirementAge', (i) => `retires by ${i.retirementAge}`],
  ['expectedReturn', (i) => `${pointsText(i.expectedReturn)}% return`],
  ['inflation', (i) => `${pointsText(i.inflation)}% inflation`],
  ['safeWithdrawalRate', (i) => `${pointsText(i.safeWithdrawalRate)}% withdrawal rate`],
];

/** One saved line: spending, savings, whatever else sets it apart from the others, and its answer once the terms are agreed. */
export function scenarioSummary({ input, output }: Scenario, others: readonly Scenario[], agreed: boolean): string {
  const apart = ALSO.filter(([key]) => others.some((s) => s.input[key] !== input[key])).map(([, say]) => say(input));
  const line = [`Spends ${formatCurrencyFull(input.annualExpenses)}`, `saves ${formatCurrencyFull(yearlySavings(input))} a year`, ...apart].join(', ');
  if (!agreed) return line;
  const age = output.results.regular.reachAge;
  return `${line}: ${age === null ? `not reached by age ${MAX_SIMULATION_AGE}` : `age ${age}`}`;
}

export function compareSentence([a, b]: [Scenario, Scenario]): string {
  const first = a.output.results.regular.reachAge;
  const second = b.output.results.regular.reachAge;
  if (first === null && second === null) return `Neither scenario reaches Regular FIRE by age ${MAX_SIMULATION_AGE}.`;
  if (first === null || second === null) {
    const [who, age] = first === null ? [b.name, second] : [a.name, first];
    return `Only ${who} reaches Regular FIRE by age ${MAX_SIMULATION_AGE}, at ${age}.`;
  }
  if (first === second) return `Both scenarios reach Regular FIRE at age ${first}.`;
  return `${b.name} reaches Regular FIRE at age ${second}, ${years(Math.abs(first - second))} ${second < first ? 'earlier' : 'later'} than ${a.name}.`;
}
