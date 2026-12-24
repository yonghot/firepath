import { describe, expect, it, vi } from 'vitest';
import { calculateFIRE } from '@/lib/engine/fire-calculator';
import { calculateHealthcareBridge } from '@/lib/engine/healthcare-bridge';
import { DEFAULT_INPUT } from '@/constants/fire-defaults';
import { formatCurrencyFull as money } from '@/lib/utils/format';
import { SOURCE_LEDGER, ledgerRead } from '@/lib/data/source-ledger';
import { methodLabel } from '@/lib/seo/source-log';
import raw from '@/lib/data/swr-backtest.json';
import { preloadPages, renderPage } from './helpers/render-pages';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

const ROUTES = ['/', '/fire-types', '/fire-statistics', '/fire-guide', '/healthcare-bridge', '/guide', '/safe-withdrawal-rate-backtest', '/methodology'];
await preloadPages(ROUTES);

type Cell = string | null | ((actual: string) => boolean);
type Rule = Cell[][];

const decode = (v: string) => v.replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ');
const strip = (h: string) => decode(h.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

interface ParsedTable {
  caption: string;
  rows: string[][];
}

function parseTables(html: string): ParsedTable[] {
  return (html.match(/<table[\s\S]*?<\/table>/g) ?? []).map((table) => {
    const caption = /<caption[^>]*>([\s\S]*?)<\/caption>/.exec(table);
    const body = table.replace(/<thead[\s\S]*?<\/thead>/, '');
    const rows = [...body.matchAll(/<tr[\s\S]*?<\/tr>/g)].map((tr) => [...tr[0].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map((c) => strip(c[1])));
    return { caption: caption ? strip(caption[1]) : '(no caption)', rows };
  });
}

export function mismatches(actual: string[][], rule: Rule): string[] {
  const out: string[] = [];
  if (actual.length !== rule.length) out.push(`row count ${actual.length} != ${rule.length}`);
  rule.forEach((expectedRow, r) => {
    const row = actual[r];
    if (!row) return;
    if (row.length !== expectedRow.length) out.push(`row ${r}: ${row.length} cells != ${expectedRow.length}`);
    expectedRow.forEach((cell, c) => {
      const value = row[c] ?? '';
      if (cell === null) {
        if (value === '') out.push(`row ${r} col ${c}: empty text-only cell`);
      } else if (typeof cell === 'function') {
        if (!cell(value)) out.push(`row ${r} col ${c}: predicate failed on "${value}"`);
      } else if (value !== cell) out.push(`row ${r} col ${c}: "${value}" != "${cell}"`);
    });
  });
  return out;
}

const run = (o: Partial<typeof DEFAULT_INPUT> = {}) => calculateFIRE({ ...DEFAULT_INPUT, ...o }).results;
const age = (a: number | null) => (a === null ? '80+' : String(a));
const monthly = (target: number, swr: number) => `${money(Math.round((target * swr) / 12))}/mo`;
const D = run();
const SWR = DEFAULT_INPUT.safeWithdrawalRate;
const TYPES = [
  ['lean', 'Lean', 0.6],
  ['regular', 'Regular', 1.0],
  ['fat', 'Fat', 1.5],
  ['barista', 'Barista', 0.5],
] as const;
const pct0 = (x: number) => `${Math.round(x * 100)}%`;
const longDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });

function typeTable(suffix: string): Rule {
  const rows: Rule = TYPES.slice(0, 3).map(([, label, mult]) => {
    const target = (DEFAULT_INPUT.annualExpenses * mult) / SWR;
    return [`${label}${suffix}`, pct0(mult), money(target), monthly(target, SWR)];
  });
  const regular = (DEFAULT_INPUT.annualExpenses * 1.0) / SWR;
  rows.push([`Coast${suffix} (seed needed today)`, null, money(D.coast.targetAmount), `${monthly(regular, SWR)} at retirement`]);
  const barista = (DEFAULT_INPUT.annualExpenses * 0.5) / SWR;
  rows.push([`Barista${suffix}`, '50%', money(barista), monthly(barista, SWR)]);
  return rows;
}

type RawRow = { variant: string; kind: string; horizonYears: number; stocksPct: number; ratePct?: number; windows: number; successes?: number; successPct?: number; safemaxPct?: number; worstStart?: string; nonOverlappingWindows?: number };
const rawRows = raw.rows as unknown as RawRow[];
const MAIN = 'monthly_1871-2026';
const successFmt = (r: RawRow) => `${(r.successes! / r.windows * 100).toFixed(2)}% ${r.successes!.toLocaleString('en-US')}/${r.windows.toLocaleString('en-US')}`;

function successRule(variant: string, horizon: number, stocks: number[]): Rule {
  const rates = [...new Set(rawRows.filter((r) => r.variant === variant && r.kind === 'success' && r.horizonYears === horizon).map((r) => r.ratePct!))].sort((a, b) => a - b);
  return rates.map((rate) => [
    `${rate.toFixed(2)}%`,
    ...stocks.map((s) => successFmt(rawRows.find((r) => r.variant === variant && r.kind === 'success' && r.horizonYears === horizon && r.stocksPct === s && r.ratePct === rate)!)),
  ]);
}

const months = (n: number) => `${Math.floor((n - 1) / 12) + 1871}-${String(((n - 1) % 12) + 1).padStart(2, '0')}`;
const dataMonths = raw.span.dataMonths;

function guideSourceRows(ids: string[]): Rule {
  return ids.map((id) => {
    const row = SOURCE_LEDGER.find((x) => x.id === id)!;
    return [row.claim, longDate(row.retrievedOn), methodLabel(row.method), row.valueRead];
  });
}

const RULES: Record<string, Record<string, Rule>> = {
  '/': { 'Data breakdown for How much do you need to retire early (FIRE)?': typeTable('') },
  '/fire-types': { 'Data breakdown for How much do you need to retire early with each FIRE type?': typeTable(' FIRE') },
  '/fire-statistics': {
    'Expense-multiple FIRE targets ranked highest to lowest at default inputs': [...TYPES]
      .map(([, label, mult]) => ({ label, mult, target: (DEFAULT_INPUT.annualExpenses * mult) / SWR }))
      .sort((a, b) => b.target - a.target)
      .map((t, i) => [String(i + 1), `${t.label} FIRE`, pct0(t.mult), money(t.target), monthly(t.target, SWR)]),
    'Coast FIRE seed needed today at default inputs': [['Coast FIRE (seed needed today)', null, money(D.coast.targetAmount), `${monthly(1_000_000, SWR)} at retirement`]],
    'Coast FIRE threshold by age at default inputs': [30, 35, 40, 45, 50, 55, 60].map((a) => [`Age ${a}`, money(run({ currentAge: a }).coast.targetAmount)]),
    'FIRE targets across 5 retirement-age scenarios': [40, 45, 50, 55, 60].map((a) => {
      const r = run({ retirementAge: a });
      return [`Age ${a}`, money(r.lean.targetAmount), money(r.regular.targetAmount), money(r.fat.targetAmount), money(r.coast.targetAmount), money(r.barista.targetAmount)];
    }),
    'Expense-multiple FIRE targets by withdrawal rate': [3, 3.25, 3.5, 3.75, 4, 4.25, 4.5, 4.75, 5].map((s) => {
      const r = run({ safeWithdrawalRate: s / 100 });
      return [`${s.toFixed(2)}%`, money(r.barista.targetAmount), money(r.lean.targetAmount), money(r.regular.targetAmount), money(r.fat.targetAmount)];
    }),
    'Coast FIRE seed by years to retirement and nominal return': [10, 15, 20, 25, 30, 35, 40].map((y) => [
      `${y} years (age ${DEFAULT_INPUT.retirementAge - y})`,
      ...[0.05, 0.06, 0.07, 0.08, 0.09].map((nom) => money(1_000_000 / Math.pow((1 + nom) / 1.03, y))),
    ]),
    'Regular FIRE reach age by annual expenses and savings rate': [30000, 40000, 50000, 60000].map((e) => [
      money(e),
      ...[0.1, 0.2, 0.3, 0.4, 0.5, 0.6].map((s) => age(run({ annualExpenses: e, savingsRate: s }).regular.reachAge)),
    ]),
  },
  '/fire-guide': {
    "Regular FIRE reach age by savings rate, calculated with this calculator's formulas at default age 30, $80,000/yr income, and $40,000/yr expenses.": [0.1, 0.2, 0.3, 0.4, 0.5, 0.6].map((s) => {
      const reach = run({ savingsRate: s }).regular.reachAge as number;
      return [`${(s * 100).toFixed(1)}%`, `${money(80000 * s)}/yr`, String(reach), `${reach - DEFAULT_INPUT.currentAge} yrs`];
    }),
    'Regular FIRE reach age when one input changes and the others stay at the defaults.': (
      [
        ['Savings rate', 'savingsRate', [0.1, 0.3, 0.6], (v: number) => `${(v * 100).toFixed(1)}%`, 0.3],
        ['Annual expenses', 'annualExpenses', [30000, 40000, 50000], (v: number) => money(v), 40000],
        ['Nominal return', 'expectedReturn', [0.05, 0.07, 0.09], (v: number) => `${(v * 100).toFixed(1)}%`, 0.07],
        ['Safe withdrawal rate', 'safeWithdrawalRate', [0.03, 0.04, 0.05], (v: number) => `${(v * 100).toFixed(1)}%`, 0.04],
        ['Current net worth', 'currentNetWorth', [0, 50000, 150000], (v: number) => money(v), 50000],
      ] as const
    ).flatMap(([label, key, values, fmt, base]) =>
      values.map((v) => [label, `${fmt(v)}${v === base ? ' (default)' : ''}`, age(run({ [key]: v }).regular.reachAge)]),
    ),
  },
  '/healthcare-bridge': {
    'Data breakdown for How much do you need to retire early with a healthcare bridge before Medicare?': [45, 50, 55, 60, 64].map((a) => {
      const years = 65 - a;
      const total = Math.round(7200 * ((Math.pow(1.05, years) - 1) / 0.05));
      const engine = calculateHealthcareBridge({ currentAge: 30, retirementAge: a, annualPremium: 7200, annualGrowthRate: 0.05 });
      expect(engine.ok && engine.result.totalEstimatedCost).toBe(total);
      return [`Retire at ${a}`, `${years} yrs`, money(total), '65'];
    }),
  },
  '/guide': {
    'What has to be true for each FIRE type at default inputs': [
      ...TYPES.slice(0, 3).map(([key, label, mult]) => [`${label} FIRE`, (c: string) => c.includes(pct0(mult)) && c.includes(money(DEFAULT_INPUT.annualExpenses * mult)), `Target: ${money((DEFAULT_INPUT.annualExpenses * mult) / SWR)}`, age(D[key].reachAge)] as Cell[]),
      ['Barista FIRE', (c: string) => c.includes('50%') && c.includes(money(20000)), `Target: ${money(500000)}`, age(D.barista.reachAge)] as Cell[],
      ['Coast FIRE', (c: string) => c.includes(`${((1.07 / 1.03 - 1) * 100).toFixed(2)}% real return`), `Seed at age 30: ${money(1_000_000 / Math.pow(1.07 / 1.03, 35))}`, age(D.coast.reachAge)] as Cell[],
    ],
    'Coast FIRE threshold by age at default inputs': [30, 35, 40, 45, 50].map((a) => {
      const seed = 1_000_000 / Math.pow(1.07 / 1.03, 65 - a);
      return [`Age ${a}`, money(seed), `${((seed / 1_000_000) * 100).toFixed(1)}%`];
    }),
    'Regular FIRE reach age when one input changes by one step': (
      [
        ['Savings rate', 'savingsRate', 0.2, 0.3, 0.4, (v: number) => `${(v * 100).toFixed(1)}%`],
        ['Annual income', 'annualIncome', 70000, 80000, 90000, money],
        ['Annual expenses', 'annualExpenses', 35000, 40000, 45000, money],
        ['Nominal return', 'expectedReturn', 0.06, 0.07, 0.08, (v: number) => `${(v * 100).toFixed(1)}%`],
        ['Safe withdrawal rate', 'safeWithdrawalRate', 0.035, 0.04, 0.045, (v: number) => `${(v * 100).toFixed(2)}%`],
        ['Current net worth', 'currentNetWorth', 0, 50000, 100000, money],
      ] as const
    ).map(([label, key, lo, mid, hi, fmt]) => {
      const base = run().regular.reachAge as number;
      const cell = (v: number) => {
        const reach = run({ [key]: v }).regular.reachAge as number;
        const diff = reach === base ? 'baseline' : `${reach > base ? '+' : '-'}${Math.abs(reach - base)} yr`;
        return `${fmt(v)}: age ${reach} (${diff})`;
      };
      return [label, cell(lo), cell(mid), cell(hi)];
    }),
    'Regular FIRE target': [
      ['Annual expenses', money(40000)],
      ['Multiplier', '1.00'],
      ['Withdrawal rate', '4.00%'],
      [null, money(40000 / 0.04)],
    ],
    'Coast FIRE seed at age 30': [
      [null, '7.00% / 3.00%'],
      [null, `${((1.07 / 1.03 - 1) * 100).toFixed(4)}%`],
      [null, '35'],
      [null, Math.pow(1.07 / 1.03, 35).toFixed(4)],
      [null, money(1_000_000)],
      [null, money(1_000_000 / Math.pow(1.07 / 1.03, 35))],
    ],
    'Healthcare bridge when retiring at 50': [
      [null, money(7200)],
      [null, '5.00%'],
      [null, '15'],
      [null, ((Math.pow(1.05, 15) - 1) / 0.05).toFixed(4)],
      [null, money(7200 * ((Math.pow(1.05, 15) - 1) / 0.05))],
    ],
    'Highest withdrawal rate with no failed start month by horizon and stock share': [30, 40, 50, 60].map((h) => [
      `${h} years`,
      ...[100, 75, 50, 25].map((s) => `${rawRows.find((r) => r.variant === MAIN && r.kind === 'safemax' && r.horizonYears === h && r.stocksPct === s)!.safemaxPct!.toFixed(2)}%`),
    ]),
    'Source checks behind the data on this page': guideSourceRows([
      'shiller-ie-data',
      'fred-cpiaucns-crosscheck',
      'fred-gs10-crosscheck',
      'nyu-histretsp',
      'medicare-gov-start',
      'ussc-426-ssa-226',
    ]),
  },
  '/safe-withdrawal-rate-backtest': {
    ...Object.fromEntries(
      [30, 40, 50, 60].map((h) => [`Historical success rate by withdrawal rate and stock/bond mix over ${h} years`, successRule(MAIN, h, [100, 75, 50, 25])]),
    ),
    'Highest withdrawal rate with no failed start date, by horizon and stock/bond mix': [30, 40, 50, 60].map((h) => [
      `${h} years`,
      ...[100, 75, 50, 25].map((s) => {
        const r = rawRows.find((x) => x.variant === MAIN && x.kind === 'safemax' && x.horizonYears === h && x.stocksPct === s)!;
        return `${r.safemaxPct!.toFixed(2)}% worst start ${r.worstStart}`;
      }),
    ]),
    'Data series, retrieval date, method and file checksum': (raw.sources as { series: string; coverage: string; retrievedOn: string; method: string; sha256: string }[]).map((s) => [`${s.series} ${s.coverage}`, longDate(s.retrievedOn), methodLabel(s.method), s.sha256]),
    'Start months tested and non-overlapping windows by horizon': [30, 40, 50, 60].map((h) => {
      const windows = dataMonths - 1 - 12 * h + 1;
      return [`${h} years`, windows.toLocaleString('en-US'), months(2), months(1 + windows), String(Math.floor((dataMonths - 1) / (12 * h)))];
    }),
    'FIREPath recomputation, returns 1926 to 1995, annual start dates': successRule('annual_1926-1995', 30, [100, 75, 50, 25]),
    'FIREPath recomputation, returns 1926-01 to 1995-12, monthly start dates': successRule('monthly_1926-1995', 30, [100, 75, 50, 25]),
    'FIREPath recomputation of the highest withdrawal rate with no failed start date, returns 1926 to 1992, 30 years': ['annual_1926-1992', 'monthly_1926-1992'].map((variant) => [
      variant.startsWith('annual') ? 'Calendar-year' : 'Monthly',
      ...[100, 75, 60, 50, 25].map((s) => {
        const r = rawRows.find((x) => x.variant === variant && x.kind === 'safemax' && x.horizonYears === 30 && x.stocksPct === s)!;
        return `${r.safemaxPct!.toFixed(2)}% worst start ${r.worstStart}`;
      }),
    ]),
  },
  '/methodology': {
    'Default assumptions, their basis and source checks': [
      ['Safe withdrawal rate', pct0(SWR), null, (c: string) => { const r = rawRows.find((x) => x.variant === MAIN && x.kind === 'success' && x.horizonYears === 30 && x.stocksPct === 50 && x.ratePct === 4)!; return c.includes(`${r.successes!.toLocaleString('en-US')} of ${r.windows.toLocaleString('en-US')}`) && c.includes(`(${((r.successes! / r.windows) * 100).toFixed(2)}%)`); }],
      ['Expected return (nominal)', pct0(DEFAULT_INPUT.expectedReturn), null, (c: string) => c.includes(longDate(ledgerRead('nyu-histretsp').retrievedOn))],
      [
        'Inflation',
        pct0(DEFAULT_INPUT.inflation),
        null,
        (c: string) => c.includes(`${ledgerRead('fred-cpiaucns-cagr-1913-2026').value}%`) && c.includes(`${ledgerRead('fed-longer-run-inflation-goal').value}%`),
      ],
    ],
    'Source check log': [...SOURCE_LEDGER]
      .map((row, index) => ({ row, index }))
      .sort((a, b) => (a.row.retrievedOn === b.row.retrievedOn ? a.index - b.index : a.row.retrievedOn < b.row.retrievedOn ? 1 : -1))
      .map(({ row }) => [
        longDate(row.retrievedOn),
        row.claim,
        new URL(row.sourceUrl).hostname,
        methodLabel(row.method),
        row.method.startsWith('read-') ? row.valueRead.replace(/\s+/g, ' ') : `Not read. ${row.valueRead.replace(/\s+/g, ' ')}`,
      ]),
  },
};

describe('K37 every table cell on the data routes regenerates from the engine, the dataset or the ledger', () => {
  for (const route of ROUTES) {
    it(`${route}: every table has a rule and every cell matches its recomputation`, async () => {
      const tables = parseTables(await renderPage(route));
      const rules = RULES[route] ?? {};
      expect(tables.map((t) => t.caption).sort(), `${route} tables without a rule or rules without a table`).toEqual(Object.keys(rules).sort());
      for (const table of tables) expect(mismatches(table.rows, rules[table.caption]), `${route}: ${table.caption}`).toEqual([]);
    });
  }

  it('a mutated cell, a mutated multiplier and a missing row are detected', () => {
    const rule = RULES['/fire-types'][Object.keys(RULES['/fire-types'])[0]];
    const good = rule.map((row) => row.map((cell) => (typeof cell === 'string' ? cell : 'text')));
    expect(mismatches(good, rule)).toEqual([]);
    const cellMutated = good.map((row) => [...row]);
    cellMutated[0][2] = '$601,000';
    expect(mismatches(cellMutated, rule)).toHaveLength(1);
    const multiplierMutated = good.map((row) => [...row]);
    multiplierMutated[2][1] = '155%';
    expect(mismatches(multiplierMutated, rule)).toHaveLength(1);
    expect(mismatches(good.slice(1), rule).length).toBeGreaterThan(0);
    const emptyTextOnly = good.map((row) => [...row]);
    emptyTextOnly[3][1] = '';
    expect(mismatches(emptyTextOnly, rule)).toHaveLength(1);
  });
});
