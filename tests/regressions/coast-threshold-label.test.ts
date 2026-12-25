import { describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { calculateFIRE } from '@/lib/engine/fire-calculator';
import { coastThresholdAtAge } from '@/lib/engine/coast-threshold';
import { calculateFIRETargets } from '@/lib/engine/fire-targets';
import { DEFAULT_INPUT } from '@/constants/fire-defaults';
import { FIRE_COLORS } from '@/constants/fire-colors';
import { FIREResultCards } from '@/components/features/calculator/fire-result-cards';
import { formatCurrency, formatCurrencyFull } from '@/lib/utils/format';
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

describe('X-W1: the Coast card separates the seed today from the threshold at the Coast-ready age', () => {
  it('the result cards show the threshold at the Coast-ready age next to the seed', () => {
    const html = renderToStaticMarkup(createElement(FIREResultCards, { results, input: DEFAULT_INPUT }));
    expect(text(html)).toContain(`Threshold at age ${reachAge} ${formatCurrency(threshold)}`);
    expect(text(html)).toContain(`Seed needed today ${formatCurrency(results.coast.targetAmount)}`);
    expect(FIRE_COLORS.coast).toBeTruthy();
  });

  it('without the input the card shows no threshold row', () => {
    expect(text(renderToStaticMarkup(createElement(FIREResultCards, { results })))).not.toContain('Threshold at age');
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
  const cards = (change: Partial<typeof DEFAULT_INPUT>) => {
    const input = { ...DEFAULT_INPUT, ...change };
    const output = calculateFIRE(input);
    return { coast: output.results.coast, page: text(renderToStaticMarkup(createElement(FIREResultCards, { results: output.results, input }))) };
  };

  it.each([65, 68])('at %i the seed is the whole Regular target, never more or less', (currentAge) => {
    const enough = cards({ currentAge, currentNetWorth: regular });
    expect(enough.coast).toMatchObject({ targetAmount: regular, reachAge: currentAge, yearsToReach: 0 });
    expect(enough.page).toContain(`Threshold at age ${currentAge} ${formatCurrency(regular)}`);
    const short = cards({ currentAge, currentNetWorth: regular - 1000 });
    expect(short.coast).toMatchObject({ targetAmount: regular, reachAge: null, yearsToReach: null });
    expect(short.page).toMatch(/Coast-ready at age\s+Not yet/);
  });

  it('before that age an unreached seed says how far it was looked for, not 80+', () => {
    const { coast, page } = cards({ currentNetWorth: 0, savingsRate: 0 });
    expect(coast.reachAge).toBeNull();
    expect(page).toMatch(/Coast-ready at age\s+Not before 65/);
  });
});
