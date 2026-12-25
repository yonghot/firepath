import type { FIREType, Scenario } from '@/types/fire.types';
import { MAX_SIMULATION_AGE } from '@/constants/fire-defaults';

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
