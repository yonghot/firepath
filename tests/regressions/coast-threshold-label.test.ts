import { describe, expect, it, vi } from 'vitest';
import { calculateFIRE } from '@/lib/engine/fire-calculator';
import { coastThresholdAtAge } from '@/lib/engine/coast-threshold';
import { calculateFIRETargets } from '@/lib/engine/fire-targets';
import { DEFAULT_INPUT } from '@/constants/fire-defaults';
import { resultRows } from '@/lib/engine/result-view';
import { formatCurrencyFull } from '@/lib/utils/format';
import { preloadPages, renderPage } from './helpers/render-pages';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

await preloadPages(['/fire-types']);

const { results } = calculateFIRE(DEFAULT_INPUT);
const reachAge = results.coast.reachAge!;
const threshold = Math.round(coastThresholdAtAge(DEFAULT_INPUT, reachAge));
const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

const coastRow = (input = DEFAULT_INPUT) => resultRows(input, calculateFIRE(input)).find((row) => row.type === 'coast')!;

describe('X-W1: the Coast row says what its amount means: the threshold at the Coast-ready age, or the seed today', () => {
  it('when an age is reached, the amount is the threshold at that age, not the seed today', () => {
    const row = coastRow();
    expect(row.age).toBe(reachAge);
    expect(row.amountText).toBe(formatCurrencyFull(threshold));
    expect(row.amount).not.toBe(Math.round(results.coast.targetAmount));
    expect(row.meaning).toBe(`saving can stop, work goes on until ${DEFAULT_INPUT.retirementAge}`);
  });

  it('when no age is reached, the amount is the seed needed today and the row says so', () => {
    const none = { ...DEFAULT_INPUT, currentNetWorth: 0, savingsRate: 0 };
    const row = coastRow(none);
    expect(row.age).toBeNull();
    expect(row.amount).toBe(Math.round(calculateFIRE(none).results.coast.targetAmount));
    expect(row.meaning).toBe('amount needed today to stop saving');
  });

  it('the threshold at the Coast-ready age is higher than the seed today and is derived from the engine formula', () => {
    expect(threshold).toBeGreaterThan(results.coast.targetAmount);
    const real = (1 + DEFAULT_INPUT.expectedReturn) / (1 + DEFAULT_INPUT.inflation) - 1;
    expect(threshold).toBe(
      Math.round(results.regular.targetAmount / Math.pow(1 + real, DEFAULT_INPUT.retirementAge - reachAge)),
    );
  });

  it('/fire-types prints the same threshold', async () => {
    const page = text(await renderPage('/fire-types'));
    expect(page).toContain(`Coast-ready at age ${reachAge}: net worth of at least ${formatCurrencyFull(threshold)}`);
  });
});

describe('RG-1: a target retirement age that is not above the current age', () => {
  const { regular } = calculateFIRETargets(DEFAULT_INPUT.annualExpenses, DEFAULT_INPUT.safeWithdrawalRate);
  const coastOf = (change: Partial<typeof DEFAULT_INPUT>) => {
    const input = { ...DEFAULT_INPUT, ...change };
    return { coast: calculateFIRE(input).results.coast, row: coastRow(input) };
  };

  it.each([65, 68])('at %i the seed is the whole Regular target, never more or less', (currentAge) => {
    const enough = coastOf({ currentAge, currentNetWorth: regular });
    expect(enough.coast).toMatchObject({ targetAmount: regular, reachAge: currentAge, yearsToReach: 0 });
    expect(enough.row).toMatchObject({ ageText: String(currentAge), amountText: formatCurrencyFull(regular) });
    const short = coastOf({ currentAge, currentNetWorth: regular - 1000 });
    expect(short.coast).toMatchObject({ targetAmount: regular, reachAge: null, yearsToReach: null });
    expect(short.row).toMatchObject({ ageText: 'Not yet', amountText: formatCurrencyFull(regular) });
  });

  it('before that age an unreached seed says how far it was looked for, not 80+', () => {
    const { coast, row } = coastOf({ currentNetWorth: 0, savingsRate: 0 });
    expect(coast.reachAge).toBeNull();
    expect(row.ageText).toBe('Not before 65');
  });
});
