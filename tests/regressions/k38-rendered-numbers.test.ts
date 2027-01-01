import { describe, expect, it, vi } from 'vitest';
import { SOURCE_LEDGER } from '@/lib/data/source-ledger';
import { calculateFIRE } from '@/lib/engine/fire-calculator';
import { HEALTHCARE_EXAMPLE, calculateHealthcareBridge } from '@/lib/engine/healthcare-bridge';
import { DEFAULT_INPUT, FIRE_MULTIPLIERS } from '@/constants/fire-defaults';
import { coastThresholdAtAge } from '@/lib/engine/coast-threshold';
import { SWR_BACKTEST, ratesOf } from '@/lib/data/swr-backtest';
import { buildFireStatisticsDataset } from '@/lib/seo/statistics';
import { regularReachSensitivity } from '@/lib/seo/reach-sensitivity';
import { CREDIT_LIMIT_PCT, bridgeScenarios, incomeRows, premiumRows, statePremiumRows } from '@/lib/seo/healthcare-facts';
import * as guidelines from '@/lib/data/poverty-guidelines';
import { swrTargetTable, coastSeedGrid, regularReachGrid, yearsBySavingsRate } from '@/lib/seo/scenario-tables';
import { PAGE_LOADERS, preloadPages, renderPage } from './helpers/render-pages';
import { GET as llms } from '@/app/llms.txt/route';
import { GET as dataJson } from '@/app/data.json/route';
import { GET as dataCsv } from '@/app/data.csv/route';
import { GET as backtestCsv } from '@/app/swr-backtest.csv/route';
import { GET as updatesXml } from '@/app/updates.xml/route';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

await preloadPages();

const decode = (v: string) =>
  v.replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const visible = (h: string) =>
  decode(h.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');

const NUMBER = /\d[\d,]*(?:\.\d+)?/g;

const PLAIN_NUMBER = /\d+(?:\.\d+)?/g;

function numbersIn(text: string): number[] {
  const spaced = [...text.matchAll(NUMBER)].map((m) => Number(m[0].replace(/,/g, '')));
  const plain = [...text.matchAll(PLAIN_NUMBER)].map((m) => Number(m[0]));
  return [...spaced, ...plain].filter((n) => Number.isFinite(n));
}

function addAll(pool: Set<number>, values: Iterable<number>): void {
  for (const n of values) {
    pool.add(n);
    pool.add(Math.round(n));
    pool.add(Math.round(n * 10) / 10);
    pool.add(Math.round(n * 100) / 100);
    pool.add(Math.round(n * 10000) / 100);
    pool.add(Math.round(n * 1000) / 10);
    pool.add(Math.round(n * 100));
    pool.add(Math.round(n * 100000) / 1000);
    if (n >= 1000) pool.add(Math.round(n / 1000) * 1000);
  }
}

function povertyLines(): number[] {
  const { HOUSEHOLD_SIZES, guidelineFor, BACK_TEST } = guidelines;
  const sets = [guidelines.OFFICIAL_2026, guidelines.OFFICIAL_2026_ALASKA, guidelines.OFFICIAL_2026_HAWAII];
  const estimates = [guidelines.ESTIMATE_2027, guidelines.ESTIMATE_2027_ALASKA, guidelines.ESTIMATE_2027_HAWAII];
  return [...sets, ...estimates].flatMap((g) => [
    ...HOUSEHOLD_SIZES.flatMap((n) => [1, 1.38, 4].map((times) => guidelineFor(g, n) * times)),
    g.step,
    g.step * 4,
  ]).concat(HOUSEHOLD_SIZES.flatMap((n) => guidelines.CHART_PERCENTS.map((pct) => (guidelineFor(guidelines.OFFICIAL_2026, n) * pct) / 100)), BACK_TEST[1].published.one * BACK_TEST[0].priceFactor, 20, 50);
}

function pooled(): Set<number> {
  const pool = new Set<number>();
  const sources: unknown[] = [
    SOURCE_LEDGER,
    calculateFIRE(DEFAULT_INPUT),
    DEFAULT_INPUT,
    FIRE_MULTIPLIERS,
    SWR_BACKTEST,
    buildFireStatisticsDataset(),
    regularReachSensitivity(),
    swrTargetTable(),
    coastSeedGrid(),
    regularReachGrid(),
    yearsBySavingsRate(),
    HEALTHCARE_EXAMPLE,
    calculateHealthcareBridge(HEALTHCARE_EXAMPLE),
    CREDIT_LIMIT_PCT,
    bridgeScenarios(),
    incomeRows(),
    premiumRows(),
    statePremiumRows(),
    guidelines.BACK_TEST,
    povertyLines(),
  ];
  for (const s of sources) addAll(pool, numbersIn(JSON.stringify(s)));
  for (const m of JSON.stringify(SOURCE_LEDGER).matchAll(/(\d{2})½/g)) addAll(pool, [Number(m[1]) + 0.5]);
  for (let age = 20; age <= 80; age++) addAll(pool, [coastThresholdAtAge(DEFAULT_INPUT, age)]);
  addAll(pool, [coastThresholdAtAge({ ...DEFAULT_INPUT, annualExpenses: 1000 }, DEFAULT_INPUT.currentAge)]);
  for (let i = 1; i <= 9; i++) addAll(pool, [DEFAULT_INPUT.annualIncome * (i / 10), DEFAULT_INPUT.annualExpenses * (i / 10)]);
  addAll(pool, [incomeRows()[0].creditLimit - DEFAULT_INPUT.annualExpenses * FIRE_MULTIPLIERS.fat]);
  const rates = ratesOf();
  for (let i = 1; i < rates.length; i++) addAll(pool, [rates[i] - rates[i - 1]]);
  return pool;
}

const POOL = pooled();

export interface Figure {
  kind: 'dollar' | 'percent' | 'age' | 'range' | 'half-year';
  text: string;
  value: number;
}

export function figuresIn(text: string): Figure[] {
  const out: Figure[] = [];
  for (const m of text.matchAll(/\$\s?(\d[\d,]*(?:\.\d+)?)(\s?(?:million|billion|[kKM])\b)?/g)) {
    const base = Number(m[1].replace(/,/g, ''));
    const unit = (m[2] ?? '').trim().toLowerCase();
    const value = unit === 'million' || unit === 'm' ? base * 1e6 : unit === 'billion' ? base * 1e9 : unit === 'k' ? base * 1e3 : base;
    out.push({ kind: 'dollar', text: m[0], value });
  }
  for (const m of text.matchAll(/(\d+(?:\.\d+)?)\s?%/g)) out.push({ kind: 'percent', text: m[0], value: Number(m[1]) });
  for (const m of text.matchAll(/\bages?\s(\d{2})\b/gi)) out.push({ kind: 'age', text: m[0], value: Number(m[1]) });
  for (const m of text.matchAll(/\b(\d{1,2})\s?[-–]\s?(\d{1,2})\+?\s(?:months|years)\b/g)) {
    out.push({ kind: 'range', text: m[0], value: Number(m[1]) });
    out.push({ kind: 'range', text: m[0], value: Number(m[2]) });
  }
  for (const m of text.matchAll(/\b(\d{2})½/g)) out.push({ kind: 'half-year', text: m[0], value: Number(m[1]) + 0.5 });
  return out;
}

const ALLOWED_STRUCTURAL = new Set<number>([0, 1, 2, 3, 4, 5, 10, 25, 50, 100, 150]);

export function unsourcedFigures(text: string, pool: Set<number> = POOL): string[] {
  return figuresIn(text)
    .filter((f) => !pool.has(f.value) && !ALLOWED_STRUCTURAL.has(f.value))
    .map((f) => `${f.kind}: ${f.text}`);
}

async function corpus(): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const p of Object.keys(PAGE_LOADERS)) {
    if (['/privacy', '/terms', '/embed-this', '/contact', '/premium'].includes(p)) continue;
    out[p] = visible(await renderPage(p));
  }
  out['/llms.txt'] = await llms().text();
  out['/data.json'] = await dataJson().text();
  out['/data.csv'] = await dataCsv().text();
  out['/swr-backtest.csv'] = await backtestCsv().text();
  out['/updates.xml'] = decode(await updatesXml().text());
  return out;
}

const all = await corpus();

describe('K38: every dollar amount, percentage, age and month range printed on a page comes from the ledger or from the engine and backtest tables', () => {
  it('positive control: COBRA months, age 62, 59½ and an invented amount are flagged', () => {
    expect(unsourcedFigures('COBRA (18-36 months)', new Set())).toEqual(['range: 18-36 months', 'range: 18-36 months']);
    expect(unsourcedFigures('claim before age 62 or 59½', new Set())).toEqual(['age: age 62', 'half-year: 59½']);
    expect(unsourcedFigures('costs $91,731 and 13.7%', new Set())).toEqual(['dollar: $91,731', 'percent: 13.7%']);
  });

  for (const [path, text] of Object.entries(all)) {
    it(path, () => {
      expect([...new Set(unsourcedFigures(text))]).toEqual([]);
    });
  }
});
