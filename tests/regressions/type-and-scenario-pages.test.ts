import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SWR_BACKTEST } from '@/lib/data/swr-backtest';
import { ledgerNumber } from '@/lib/data/source-ledger';
import { preloadPages, renderPage } from './helpers/render-pages';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

await preloadPages(['/', '/fire-types', '/fire-statistics']);

const decode = (value: string) =>
  value.replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ');
const visibleText = (html: string) =>
  decode(html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');
const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;

// Worked out here from the stated inputs, not read from the engine.
const SPENDING = 40_000;
const RATE = 0.04;
const REAL = 1.07 / 1.03 - 1;
const SAVED = 80_000 * 0.3;
const TARGET = { lean: 600_000, regular: 1_000_000, fat: 1_500_000, barista: 500_000 };
const seedAt = (age: number) => TARGET.regular / (1 + REAL) ** (65 - age);
function firstAge(enough: (balance: number, age: number) => boolean): number {
  let balance = 50_000;
  for (let age = 30; age <= 80; age++) {
    if (enough(balance, age)) return age;
    balance = balance * (1 + REAL) + SAVED;
  }
  throw new Error('not reached');
}
const typeSection = (html: string, type: string) => visibleText(html.match(new RegExp(`<section id="${type}"[\\s\\S]*?</section>`))![0]);

describe('/fire-types says what the formulas give', () => {
  it('the first answer names the five amounts', async () => {
    const text = visibleText(await renderPage('/fire-types'));
    expect(TARGET.regular).toBe(SPENDING / RATE);
    expect(text).toContain(
      `If you spend ${usd(SPENDING)} a year and withdraw 4%, Regular FIRE needs ${usd(TARGET.regular)}, Lean FIRE ${usd(TARGET.lean)}, Fat FIRE ${usd(TARGET.fat)} and Barista FIRE ${usd(TARGET.barista)}. Coast FIRE needs ${usd(seedAt(30))} today for a 30-year-old who retires at 65.`,
    );
  });

  it('the table gives share, target and the age reached for each type', async () => {
    const text = visibleText(await renderPage('/fire-types'));
    for (const [type, name, share] of [['lean', 'Lean FIRE', '60%'], ['regular', 'Regular FIRE', '100%'], ['fat', 'Fat FIRE', '150%'], ['barista', 'Barista FIRE', '50%']] as const) {
      expect(text).toContain(`${name} ${share} ${usd(TARGET[type])} Age ${firstAge((b) => b >= TARGET[type])}`);
    }
    expect(text).toContain(`Coast FIRE (seed needed today) discounted seed ${usd(seedAt(30))} Coast-ready at age ${firstAge((b, age) => b >= seedAt(age))}`);
  });

  it('the table comes before the type sections and each name in it jumps to its section', async () => {
    const html = await renderPage('/fire-types');
    const table = html.match(/<table[\s\S]*?<\/table>/)![0];
    expect([...table.matchAll(/<a href="#([a-z]+)"/g)].map((m) => m[1])).toEqual(['lean', 'regular', 'fat', 'coast', 'barista']);
    expect(html.indexOf(table)).toBeLessThan(html.indexOf('<section id="lean"'));
    expect((html.match(/<table\b/g) ?? []).length).toBe(1);
  });

  it('the shares cannot be changed, and the answer about them lists the four', async () => {
    const text = visibleText(await renderPage('/fire-types'));
    expect(text).toContain("The shares (Lean FIRE 60%, Regular FIRE 100%, Fat FIRE 150%, Barista FIRE 50%) are FIREPath's own modelling choices and are fixed.");
  });

  it('the Regular section gives the multiple of spending at three rates', async () => {
    expect(typeSection(await renderPage('/fire-types'), 'regular')).toContain('25× yearly spending at 4%, 28.6× at 3.5% and 33.3× at 3%');
  });

  it('the Lean and Fat sections place their budgets on the right side of the 2027 income lines', async () => {
    const html = await renderPage('/fire-types');
    const line = ledgerNumber('hhs-2026-poverty-line-1');
    const medicaid = Math.round(line * 1.38);
    const limit = line * 4;
    expect(TARGET.lean * RATE).toBeGreaterThan(medicaid);
    expect(TARGET.lean * RATE).toBeLessThan(limit);
    expect(typeSection(html, 'lean')).toContain(`an income of ${usd(TARGET.lean * RATE)} is above ${usd(medicaid)}`);
    expect(TARGET.fat * RATE).toBeLessThan(limit);
    expect(typeSection(html, 'fat')).toContain(`For 2027 that is ${usd(limit)}`);
    expect(typeSection(html, 'fat')).toContain(`A Fat FIRE budget of ${usd(TARGET.fat * RATE)} is ${usd(limit - TARGET.fat * RATE)} under it. Tax on withdrawals`);
  });

  it('the Coast section quotes the backtest for 35 years at the default return', async () => {
    const rows = SWR_BACKTEST.coast.rows.filter((r) => r.fromAge === 30);
    const share = (stocks: number) => `${rows.find((r) => r.stocksPct === stocks)!.reachedPct.toFixed(2)}%`;
    expect(SWR_BACKTEST.coast.realReturnPct).toBeCloseTo(REAL * 100, 3);
    const text = typeSection(await renderPage('/fire-types'), 'coast');
    expect(text).toContain(`${share(75)} of start months with 75% stocks and ${share(50)} with 50%`);
    const ready = firstAge((b, age) => b >= seedAt(age));
    expect(text).toContain(`Coast-ready at age ${ready}: net worth of at least ${usd(seedAt(ready))}`);
  });
});

describe('/fire-statistics says what its tables show', () => {
  it('in the sentence above each table', async () => {
    const text = visibleText(await renderPage('/fire-statistics'));
    expect(text).toContain(`Regular FIRE needs ${usd(SPENDING / 0.04)} at 4% and ${usd(SPENDING / 0.03)} at 3%`);
    expect(text).toContain(`${usd(seedAt(30))} grows into the ${usd(TARGET.regular)} Regular target in 35 years. With 10 years left you need ${usd(seedAt(55))}`);
    expect(text).toContain(`At ${firstAge((b) => b >= TARGET.regular)}, if you are 30 now, earn $80,000 before tax, have $50,000 invested, spend $40,000 a year and save 30%`);
  });

  it('and no longer ranks the types or restates differences between them', async () => {
    const text = visibleText(await renderPage('/fire-statistics'));
    expect(text).not.toMatch(/\branked\b|\bspread\b|times the (Lean|Regular|Barista) FIRE target|each extra \$/i);
  });
});

describe('amounts on the rewritten pages are computed, not typed', () => {
  const stripComments = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  it.each([
    'src/app/(main)/fire-types/page.tsx',
    'src/app/(main)/fire-statistics/page.tsx',
    'src/app/(main)/fire-statistics/scenario-grids.tsx',
    'src/app/(main)/fire-guide/page.tsx',
    'src/app/(main)/fire-guide/sections.tsx',
    'src/app/(main)/guide/page.tsx',
    'src/app/(main)/healthcare-bridge/page.tsx',
    'src/app/(main)/healthcare-bridge/facts.tsx',
    'src/app/(main)/methodology/page.tsx',
    'src/app/data.json/route.ts',
    'src/lib/seo/statistics.ts',
    'src/lib/seo/guide-answers.ts',
    'src/lib/seo/charts.ts',
    'src/lib/content-pages.ts',
    'src/lib/next-steps.ts',
  ])('%s has no literal dollar figure', (file) => {
    expect(stripComments(readFileSync(join(__dirname, '..', '..', file), 'utf8')).match(/\$\d[\d,.]*/g) ?? []).toEqual([]);
  });

  it('the example in the home answer is right', async () => {
    const text = visibleText(await renderPage('/'));
    expect(text).toContain('if you spend $40,000/year with a 4% SWR, you need $1,000,000');
    expect(40_000 / 0.04).toBe(1_000_000);
  });
});
