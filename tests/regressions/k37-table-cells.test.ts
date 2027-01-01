import { describe, expect, it, vi } from 'vitest';
import { formatCurrencyFull as money } from '@/lib/utils/format';
import { SOURCE_LEDGER, ledgerNumber, ledgerRead } from '@/lib/data/source-ledger';
import { ageRatio } from '@/lib/engine/age-rating';
import { methodLabel } from '@/lib/seo/source-log';
import market from '@/lib/data/marketplace-premiums.json';
import raw from '@/lib/data/swr-backtest.json';
import { preloadPages, renderPage } from './helpers/render-pages';
import { inWords } from './helpers/swr-fixture';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

const ROUTES = ['/', '/fire-types', '/fire-statistics', '/fire-guide', '/healthcare-bridge', '/poverty-guidelines-2027', '/guide', '/safe-withdrawal-rate-backtest', '/methodology'];
await preloadPages(ROUTES);

// The poverty guideline steps, worked out again from the published index and thresholds.
const SIZES = [1, 2, 3, 4, 5, 6, 7, 8];
const household = (n: number) => (n === 1 ? '1 person' : `${n} people`);
const official = (n: number) => 15_960 + (n - 1) * 5_680;
const INDEX_2026 = [325.252, 326.785, 330.213, 333.02, 335.123, 333.952, 333.918, 334.98, 336.94, 337.511, 336.04, 336.04];
const PRICES = INDEX_2026.reduce((a, b) => a + b, 0) / 12 / 321.943;
const FOUR_2027 = Math.ceil((32_970 * PRICES) / 50) * 50;
const STEP_2027 = Math.round(((55_850 - 16_330) * PRICES) / 7 / 20) * 20;
const estimated = (n: number) => FOUR_2027 + (n - 4) * STEP_2027;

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

// Worked out here from the inputs the pages state, not read from the calculator's engine.
const BASE = { savingsRate: 0.3, annualExpenses: 40_000, expectedReturn: 0.07, safeWithdrawalRate: 0.04, currentNetWorth: 50_000 };
const [AGE, RETIRE_AT, INCOME, INFLATION] = [30, 65, 80_000, 0.03];
const seedAt = (years: number, nominal = BASE.expectedReturn, target = 1_000_000) => target / ((1 + nominal) / (1 + INFLATION)) ** years;
function firstAge(need: (age: number) => number, x = BASE): number | null {
  let balance = x.currentNetWorth;
  for (let age = AGE; age <= 80; age++) {
    if (balance >= need(age)) return age;
    balance = balance * ((1 + x.expectedReturn) / (1 + INFLATION)) + INCOME * x.savingsRate;
  }
  return null;
}
const regularAge = (o: Partial<typeof BASE> = {}) => {
  const x = { ...BASE, ...o };
  return firstAge(() => x.annualExpenses / x.safeWithdrawalRate, x);
};
const TYPES = [
  ['Lean', 0.6],
  ['Regular', 1],
  ['Fat', 1.5],
  ['Barista', 0.5],
] as const;
const targetOf = (multiplier: number, rate = BASE.safeWithdrawalRate) => (BASE.annualExpenses * multiplier) / rate;
const pct0 = (x: number) => `${Math.round(x * 100)}%`;
const pct1 = (x: number) => `${(x * 100).toFixed(1)}%`;
const pct2 = (part: number, whole: number) => `${((part / whole) * 100).toFixed(2)}%`;
const longDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });

/** The type rows in page order: Coast sits before Barista. */
const inPageOrder = (row: (label: string, multiplier: number) => Cell[], coast: Cell[]): Rule => {
  const rows: Rule = TYPES.map(([label, multiplier]) => row(label, multiplier));
  rows.splice(3, 0, coast);
  return rows;
};
const monthlyAmount = (target: number) => money(Math.round((target * BASE.safeWithdrawalRate) / 12));

/** The home result rows: youngest age first, and Coast holds the amount needed at its age, to the nearest thousand. */
function resultRule(): Rule {
  const rows = TYPES.map(([label, multiplier]) => {
    const spend = `${monthlyAmount(targetOf(multiplier))} a month`;
    const meaning = label === 'Barista' ? `part-time work plus ${spend}` : `retire on ${spend}`;
    return { age: firstAge(() => targetOf(multiplier))!, amount: targetOf(multiplier), text: `${label} ${meaning}` };
  });
  const coastAge = firstAge((age) => seedAt(RETIRE_AT - age))!;
  rows.push({ age: coastAge, amount: Math.round(seedAt(RETIRE_AT - coastAge)), text: `Coast saving can stop, work goes on until ${RETIRE_AT}` });
  return rows.sort((a, b) => a.age - b.age || a.amount - b.amount).map((r) => [r.text, String(r.age), money(r.amount)]);
}

type RawRow = { variant: string; kind: string; horizonYears: number; stocksPct: number; ratePct?: number; windows: number; successes?: number; successPct?: number; safemaxPct?: number; worstStart?: string; nonOverlappingWindows?: number };
const rawRows = raw.rows as unknown as RawRow[];
const MAIN = 'monthly_1871-2026';
const MIXES = [100, 75, 50, 25];
const HORIZONS = [30, 40, 50, 60];
const successRow = (variant: string, years: number, stocks: number, rate: number) =>
  rawRows.find((r) => r.variant === variant && r.kind === 'success' && r.horizonYears === years && r.stocksPct === stocks && r.ratePct === rate)!;
const safemaxRow = (variant: string, years: number, stocks: number) =>
  rawRows.find((r) => r.variant === variant && r.kind === 'safemax' && r.horizonYears === years && r.stocksPct === stocks)!;
const lasted = (variant: string, years: number, stocks: number, rate: number) => {
  const r = successRow(variant, years, stocks, rate);
  return pct2(r.successes!, r.windows);
};
const dataMonths = raw.span.dataMonths;
const startMonths = (years: number) => dataMonths - 12 * years;

function successRule(variant: string, horizon: number): Rule {
  const rates = [...new Set(rawRows.filter((r) => r.variant === variant && r.kind === 'success' && r.horizonYears === horizon).map((r) => r.ratePct!))].sort((a, b) => a - b);
  return rates.map((rate) => [`${rate.toFixed(2)}%`, ...MIXES.map((s) => lasted(variant, horizon, s, rate).replace('100.00%', '100%'))]);
}

const months = (n: number) => `${Math.floor((n - 1) / 12) + 1871}-${String(((n - 1) % 12) + 1).padStart(2, '0')}`;

/** "1929 to 1930 (13), 1965 to 1969 (19)": runs of neighbouring years with the start months that failed in them. */
function yearRuns(years: { year: number; months: number }[]): string {
  return years
    .filter(({ year }) => !years.some((y) => y.year === year - 1))
    .map(({ year: first }) => {
      let last = first;
      while (years.some((y) => y.year === last + 1)) last++;
      const count = years.filter((y) => y.year >= first && y.year <= last).reduce((sum, y) => sum + y.months, 0);
      return `${first === last ? first : `${first} to ${last}`} (${count})`;
    })
    .join(', ');
}

const premium = ledgerNumber('cms-2027-bronze-premium');
const EXAMPLE = { retireAt: 50, firstYear: 8700, growth: 1.05 };
const yearly = (monthly: number) => money(Math.round((monthly * 12) / 100) * 100);

const RULES: Record<string, Record<string, Rule>> = {
  '/': {
    'The age this scenario reaches each FIRE type, and the amount it needs by then': resultRule(),
    'Data breakdown for How much do you need to retire early (FIRE)?': inPageOrder(
      (label, m) => [`${label} (${pct0(m)})`, money(targetOf(m)), monthlyAmount(targetOf(m))],
      [`Coast (needed today, at ${AGE})`, money(seedAt(RETIRE_AT - AGE)), `${monthlyAmount(targetOf(1))} from age ${RETIRE_AT}`],
    ),
  },
  '/fire-types': {
    'Data breakdown for How much do you need to retire early with each FIRE type?': inPageOrder(
      (label, m) => [`${label} FIRE`, pct0(m), money(targetOf(m)), `Age ${firstAge(() => targetOf(m))}`],
      ['Coast FIRE (seed needed today)', 'discounted seed', money(seedAt(RETIRE_AT - AGE)), `Coast-ready at age ${firstAge((age) => seedAt(RETIRE_AT - age))}`],
    ),
  },
  '/fire-statistics': {
    'FIRE targets by withdrawal rate': [3, 3.25, 3.5, 3.75, 4, 4.25, 4.5, 4.75, 5].map((rate) => [
      `${rate.toFixed(2)}%`,
      ...[0.5, 0.6, 1, 1.5].map((m) => money(targetOf(m, rate / 100))),
    ]),
    'Coast FIRE seed by years to retirement and nominal return': [10, 15, 20, 25, 30, 35, 40].map((years) => [
      `${years} years`,
      ...[0.05, 0.06, 0.07, 0.08, 0.09].map((nominal) => money(seedAt(years, nominal))),
    ]),
    'How often a Coast FIRE amount reached its target by 65, by age and stock share': [30, 35, 40, 45, 50, 55].map((age) => {
      const at = (stocks: number) => raw.coast.rows.find((r) => r.fromAge === age && r.stocksPct === stocks)!;
      expect(at(75).windows).toBe(startMonths(RETIRE_AT - age));
      return [String(age), String(RETIRE_AT - age), ...[100, 75, 50].map((s) => pct2(at(s).reached, at(s).windows)), `${at(75).leastPctOfTarget.toFixed(1)}% of the target`];
    }),
    'Age at which the Regular FIRE target is reached, by yearly spending and savings rate': [30_000, 40_000, 50_000, 60_000].map((annualExpenses) => [
      money(annualExpenses),
      ...[0.1, 0.2, 0.3, 0.4, 0.5, 0.6].map((savingsRate) =>
        annualExpenses + INCOME * savingsRate > INCOME ? '—' : String(regularAge({ annualExpenses, savingsRate }) ?? '80+'),
      ),
    ]),
  },
  '/fire-guide': {
    'How often a 4% withdrawal lasted, and the highest rate that lasted from every start month': HORIZONS.map((h) => [
      String(h),
      ...[75, 50].map((s) => lasted(MAIN, h, s, 4)),
      ...[75, 50].map((s) => `${safemaxRow(MAIN, h, s).safemaxPct!.toFixed(2)}%`),
    ]),
    'Age at which the Regular FIRE target is reached when one input changes': (
      [
        ['Savings rate', 'savingsRate', [0.2, 0.3, 0.4], pct1],
        ['Annual expenses', 'annualExpenses', [30_000, 40_000, 50_000], money],
        ['Nominal return', 'expectedReturn', [0.05, 0.07, 0.09], pct1],
        ['Safe withdrawal rate', 'safeWithdrawalRate', [0.03, 0.04, 0.05], pct1],
        ['Current net worth', 'currentNetWorth', [0, 50_000, 150_000], money],
      ] as const
    ).flatMap(([label, key, values, format]) =>
      values.map((v) => [label, `${format(v)}${v === BASE[key] ? ' default' : ''}`, String(regularAge({ [key]: v }) ?? 'After 80')]),
    ),
    '2027 contribution limits by account and the extra amount by age': [
      ['401(k), 403(b), governmental 457(b), TSP', '$25,500', '$8,500 from 50, or $11,750 at 60 to 63'],
      ['IRA', '$7,500', '$1,100 from 50'],
      ['HSA, with an HSA health plan for one person', '$4,500', '$1,000 from 55'],
      ['HSA, with an HSA health plan for a family', '$9,000', '$1,000 from 55'],
    ],
  },
  '/healthcare-bridge': {
    'Example premiums from retirement to Medicare at 65, by the age you retire': [45, 50, 55, 60, 64].map((from) => {
      const perYear = Array.from({ length: 65 - from }, (_, i) => (EXAMPLE.firstYear * ageRatio(from + i) * EXAMPLE.growth ** i) / ageRatio(EXAMPLE.retireAt));
      return [String(from), money(perYear[0]), String(65 - from), money(perYear.reduce((a, b) => a + b, 0))];
    }),
    '2027 average Marketplace premium per month by age in 29 states, before savings': [40, 45, 50, 55, 60, 64].map((age) => [
      String(age),
      ...[premium, ledgerNumber('cms-2027-benchmark-premium')].map((at40) => money((at40 * ageRatio(age)) / ageRatio(40))),
    ]),
    '2027 average yearly premium of the lowest-cost bronze plan by state, before savings': market.states.map((s) => [s.state, yearly(s.bronze50), yearly(s.bronze60)]),
    'Yearly household income lines for 2027 Marketplace savings, 48 states and D.C.': [1, 2, 3, 4].map((people) => {
      const line = ledgerNumber(`hhs-2026-poverty-line-${people}`);
      return [people === 1 ? '1 person' : `${people} people`, money(line), money(line * 1.38), money(line * 4)];
    }),
  },
  '/poverty-guidelines-2027': {
    'Yearly poverty guideline by household size, 48 states and D.C.': SIZES.map((n) => [household(n), money(official(n)), money(estimated(n))]),
    '125%, 130% and 150% of the 2026 poverty guideline, per year, 48 states and D.C.': SIZES.map((n) => [String(n), ...[125, 130, 150].map((pct) => money((official(n) * pct) / 100))]),
    '185%, 200% and 250% of the 2026 poverty guideline, per year, 48 states and D.C.': SIZES.map((n) => [String(n), ...[185, 200, 250].map((pct) => money((official(n) * pct) / 100))]),
    'Federal income limits tied to the poverty guideline': [
      ['Affidavit of support (Form I-864)', '125%', 'First day of the second month after the notice is printed'],
      ['SNAP (food stamps), before deductions', '130%', 'October 1, 2027'],
      ['Free school meals', '130%', 'July 1, 2027'],
      ['Medicaid for adults, if your state expanded it', '138%', 'When your state starts using them'],
      ['Extra Help with Medicare drug costs', '150%', 'The rule names no day'],
      ['Reduced-price school meals', '185%', 'July 1, 2027'],
      ['WIC', '185%', 'By July 1, 2027'],
      ['Weatherization help', '200%', 'The rule names no day'],
      ['Extra savings on Silver Marketplace plans', '250%', 'Plans for 2028'],
      ['Premium tax credit for Marketplace plans', '400%', 'Plans for 2028'],
    ],
    '138% of the yearly poverty guideline, 48 states and D.C.': SIZES.map((n) => [household(n), money(official(n) * 1.38), money(estimated(n) * 1.38)]),
    'Yearly income at 400% of the poverty line, 48 states and D.C.': SIZES.map((n) => [household(n), money(official(n) * 4), money(estimated(n) * 4)]),
    'Poverty guideline notices, 2020 to 2026': [
      ['2026', 'January 13, 2026', 'January 15, 2026, 91 FR 1797'],
      ['2025', 'January 15, 2025', 'January 17, 2025, 90 FR 5917'],
      ['2024', 'January 11, 2024', 'January 17, 2024, 89 FR 2961'],
      ['2023', 'January 12, 2023', 'January 19, 2023, 88 FR 3424'],
      ['2022', 'January 12, 2022', 'January 21, 2022, 87 FR 3315'],
      ['2021', 'January 13, 2021', 'February 1, 2021, 86 FR 7732'],
      ['2020', 'January 14, 2020', 'January 17, 2020, 85 FR 3060'],
    ],
    'Our steps against the published guidelines, one person and four people': [
      ['2026', '$15,960 and $33,000', '$15,960 and $33,000'],
      ['2025', '$15,650 and $32,150', '$15,650 and $32,150'],
      ['2024', '$15,060 and $31,200', '$15,060 and $31,200'],
    ],
    'Yearly poverty guideline and the 2027 savings line, Alaska and Hawaii': [
      ['Alaska, 1 person', '$19,950', '$20,790', '$79,800'],
      ['Alaska, 4 people', '$41,250', '$42,690', '$165,000'],
      ['Alaska, each person more', '$7,100', '$7,300', '$28,400'],
      ['Hawaii, 1 person', '$18,360', '$19,120', '$73,440'],
      ['Hawaii, 4 people', '$37,950', '$39,280', '$151,800'],
      ['Hawaii, each person more', '$6,530', '$6,720', '$26,120'],
    ],
  },
  '/safe-withdrawal-rate-backtest': {
    ...Object.fromEntries(
      HORIZONS.map((h) => [`Historical success rate by withdrawal rate and stock/bond mix over ${h} years`, successRule(MAIN, h)]),
    ),
    'Start years in which a 4% withdrawal ran out of money, by stock/bond mix': MIXES.map((stocks) => {
      const shortest = raw.fixedRate.soonest.find((r) => r.stocksPct === stocks)!;
      const paid = shortest.unpaidWithdrawal - 1;
      return [
        `${stocks}/${100 - stocks}`,
        ...[30, 40].map((h) => {
          const { windows, successes } = successRow(MAIN, h, stocks, 4);
          const { years } = raw.fixedRate.failedStarts.find((r) => r.horizonYears === h && r.stocksPct === stocks)!;
          expect(years.reduce((sum, y) => sum + y.months, 0), `${h} years, ${stocks}% stocks`).toBe(windows - successes!);
          return `${windows - successes!} start months ${yearRuns(years)}`;
        }),
        `${Math.floor(paid / 12)} years${paid % 12 ? ` ${paid % 12} month${paid % 12 === 1 ? '' : 's'}` : ''} from ${inWords(shortest.start)}`,
      ];
    }),
    'Highest withdrawal rate with no failed start date, by horizon and stock/bond mix': HORIZONS.map((h) => [
      `${h} years`,
      ...MIXES.map((s) => `${safemaxRow(MAIN, h, s).safemaxPct!.toFixed(2)}% worst start ${inWords(safemaxRow(MAIN, h, s).worstStart!)}`),
    ]),
    'Data series, retrieval date, method and file checksum': (raw.sources as { series: string; coverage: string; retrievedOn: string; method: string; sha256: string }[]).map((s) => [`${s.series} ${s.coverage.replace(/\d{4}-\d{2}/g, inWords)}`, longDate(s.retrievedOn), methodLabel(s.method), s.sha256]),
    'Start months tested and non-overlapping windows by horizon': HORIZONS.map((h) => [
      `${h} years`,
      startMonths(h).toLocaleString('en-US'),
      inWords(months(2)),
      inWords(months(1 + startMonths(h))),
      String(Math.floor((dataMonths - 1) / (12 * h))),
    ]),
    'FIREPath recomputation, returns 1926 to 1995, annual start dates': successRule('annual_1926-1995', 30),
    'FIREPath recomputation, returns January 1926 to December 1995, monthly start dates': successRule('monthly_1926-1995', 30),
    'FIREPath recomputation of the highest withdrawal rate with no failed start date, returns 1926 to 1992, 30 years': ['annual_1926-1992', 'monthly_1926-1992'].map((variant) => [
      variant.startsWith('annual') ? 'Calendar-year' : 'Monthly',
      ...[100, 75, 60, 50, 25].map((s) => `${safemaxRow(variant, 30, s).safemaxPct!.toFixed(2)}% worst start ${inWords(safemaxRow(variant, 30, s).worstStart!)}`),
    ]),
  },
  '/methodology': {
    'Default assumptions, their basis and source checks': [
      ['Safe withdrawal rate', '4.0%', null, `FIREPath backtest: with 75% stocks, 4% lasted 30 years from ${lasted(MAIN, 30, 75, 4)} of start months and 60 years from ${lasted(MAIN, 60, 75, 4)}.`],
      ['Expected return (nominal)', '7.0%', null, (c: string) => c.includes(longDate(ledgerRead('nyu-histretsp').retrievedOn))],
      [
        'Inflation',
        '3.0%',
        null,
        (c: string) => c.includes(`${ledgerRead('bls-cpi-u-cagr-1913-2026').value}%`) && c.includes(`${ledgerRead('fed-longer-run-inflation-goal').value}%`),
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
