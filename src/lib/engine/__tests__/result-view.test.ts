import { describe, expect, it } from 'vitest';
import { calculateFIRE } from '@/lib/engine/fire-calculator';
import { coastThresholdAtAge } from '@/lib/engine/coast-threshold';
import { answerSentence, chartRange, growthFinding, resultRows } from '@/lib/engine/result-view';
import { DEFAULT_INPUT } from '@/constants/fire-defaults';
import type { FIREInput } from '@/types/fire.types';

const at = (change: Partial<FIREInput> = {}) => {
  const input = { ...DEFAULT_INPUT, ...change };
  return { input, output: calculateFIRE(input) };
};
const sentence = (change: Partial<FIREInput> = {}) => {
  const { input, output } = at(change);
  return answerSentence(input, output);
};
const finding = (change: Partial<FIREInput> = {}) => {
  const { input, output } = at(change);
  return growthFinding(input, output);
};

const OUT_OF_REACH: Partial<FIREInput> = { annualExpenses: 400_000, annualIncome: 30_000, savingsRate: 0.02 };

describe('answerSentence', () => {
  it('says what is saved a year and the age it reaches the target', () => {
    expect(sentence()).toBe('Saving $24,000 a year could reach it at age 54, in 24 years.');
  });

  it('writes one year in the singular', () => {
    expect(sentence({ savingsRate: 0, currentNetWorth: 970_000 })).toBe('Growth alone, with no new savings, could reach it at age 31, in 1 year.');
  });

  it('says when the amount saved so far already covers it', () => {
    expect(sentence({ currentNetWorth: 2_000_000 })).toBe('The amount saved so far already covers it.');
  });

  it('says when the target is not reached by age 80', () => {
    expect(sentence(OUT_OF_REACH)).toBe('Saving $600 a year would not reach it by age 80.');
  });

  it('does not speak of savings when there are none', () => {
    expect(sentence({ savingsRate: 0, currentNetWorth: 0 })).toBe('Growth alone, with no new savings, would not reach it by age 80.');
  });
});

describe('resultRows', () => {
  it('has one row per type, earliest age first', () => {
    const { input, output } = at();
    const rows = resultRows(input, output);
    expect(rows.map((row) => row.type)).toEqual(['coast', 'barista', 'lean', 'regular', 'fat']);
    expect(rows.map((row) => row.age)).toEqual([42, 44, 46, 54, 61]);
  });

  it('puts types that are not reached last, smallest amount first, and says "After 80"', () => {
    const { input, output } = at(OUT_OF_REACH);
    const rows = resultRows(input, output);
    const unreached = rows.filter((row) => row.age === null);
    expect(unreached.length).toBeGreaterThan(0);
    expect(rows.slice(-unreached.length)).toEqual(unreached);
    expect(unreached.map((row) => row.amount)).toEqual(unreached.map((row) => row.amount).sort((a, b) => a - b));
    for (const row of unreached.filter((r) => r.type !== 'coast')) expect(row.ageText).toBe('After 80');
  });

  it('gives Coast the amount at the age it is reached, and says that work goes on until the retire-by age', () => {
    const { input, output } = at();
    const coast = resultRows(input, output).find((row) => row.type === 'coast')!;
    expect(coast.amount).toBe(Math.round(coastThresholdAtAge(input, coast.age!)));
    expect(coast.meaning).toBe(`saving can stop, work goes on until ${input.retirementAge}`);
  });

  it('does not send someone past the retire-by age back to work', () => {
    const { input, output } = at({ currentAge: 70, retirementAge: 65, currentNetWorth: 2_000_000 });
    const coast = resultRows(input, output).find((row) => row.type === 'coast')!;
    expect(coast.age).toBe(70);
    expect(coast.meaning).toBe('saving can stop, the full amount is saved');
  });

  it('says what each other amount leaves to spend a month, and that Barista needs part-time work too', () => {
    const { input, output } = at();
    const meaning = Object.fromEntries(resultRows(input, output).map((row) => [row.type, row.meaning]));
    expect(meaning.regular).toBe('retire on $3,333 a month');
    expect(meaning.barista).toBe('part-time work plus $1,667 a month');
  });
});

describe('growthFinding, the heading over the chart', () => {
  it('names the amount today, what is added a year, the target and the age', () => {
    expect(finding()).toBe('$50,000 plus $24,000 a year could reach $1,000,000 by age 54');
  });

  it('names only what there is', () => {
    expect(finding({ currentNetWorth: 0 })).toMatch(/^\$24,000 a year could reach \$1,000,000 by age \d+$/);
    expect(finding({ savingsRate: 0, currentNetWorth: 500_000 })).toMatch(/^\$500,000 could reach \$1,000,000 by age \d+$/);
  });

  it('says the target is already covered', () => {
    expect(finding({ currentNetWorth: 2_000_000 })).toBe('$2,000,000 already covers the $1,000,000 needed');
  });

  it('says how far short it stays', () => {
    expect(finding(OUT_OF_REACH)).toMatch(/^\$50,000 plus \$600 a year could come to \$[\d,]+ by age \d+, short of \$10,000,000$/);
  });
});

describe('chartRange', () => {
  it.each([{}, OUT_OF_REACH, { currentAge: 70 }, { currentNetWorth: 2_000_000 }] as Partial<FIREInput>[])('%o: at most six ticks on each axis, inside the timeline, covering every age reached', (change) => {
    const { output } = at(change);
    const { ages, ticks, top, amountTicks } = chartRange(output);
    expect(ages[0]).toBe(output.timeline[0].age);
    expect(ages[1]).toBeLessThanOrEqual(80);
    expect(ticks.length).toBeLessThanOrEqual(6);
    for (const tick of ticks) expect(tick >= ages[0] && tick <= ages[1], String(tick)).toBe(true);
    expect(amountTicks.length).toBeLessThanOrEqual(6);
    expect(amountTicks[amountTicks.length - 1]).toBe(top);
    for (const result of Object.values(output.results)) if (result.reachAge !== null) expect(result.reachAge).toBeLessThanOrEqual(ages[1]);
  });
});
