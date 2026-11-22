import { describe, expect, it, vi } from 'vitest';
import { calculateFIRE } from '@/lib/engine/fire-calculator';
import { calculateHealthcareBridge } from '@/lib/engine/healthcare-bridge';
import { DEFAULT_INPUT } from '@/constants/fire-defaults';
import { formatCurrencyFull as money } from '@/lib/utils/format';
import raw from '@/lib/data/swr-backtest.json';
import { GET as getDataJson } from '@/app/data.json/route';
import { GET as getDataCsv } from '@/app/data.csv/route';
import { CSV_TABLES, DATA_CSV_HEADER } from '@/lib/seo/data-csv';
import { buildFireStatisticsDataset } from '@/lib/seo/statistics';
import { preloadPages, renderPage } from './helpers/render-pages';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

await preloadPages(['/guide', '/fire-statistics']);

const decode = (v: string) => v.replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ');
const strip = (h: string) => decode(h.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

function tableByCaption(html: string, caption: string): string[][] {
  const m = [...html.matchAll(/<table[\s\S]*?<\/table>/g)].map((x) => x[0]).find((t) => t.includes(`>${caption}</caption>`));
  if (!m) throw new Error(`no table with caption ${caption}`);
  const body = m.slice(m.indexOf('<tbody>'));
  return [...body.matchAll(/<tr[\s\S]*?<\/tr>/g)].map((tr) => [...tr[0].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map((c) => strip(c[1])));
}

const run = (o: Partial<typeof DEFAULT_INPUT>) => calculateFIRE({ ...DEFAULT_INPUT, ...o }).results;
const age = (a: number | null) => (a === null ? '80+' : String(a));
const D = run({});

describe('K37 /guide tables recompute from independent engine calls', () => {
  it('decision criteria amounts and reach ages', async () => {
    const rows = tableByCaption(await renderPage('/guide'), 'What has to be true for each FIRE type at default inputs');
    const expected: [string, string, number | null][] = [
      ['Lean FIRE', `Target: ${money(D.lean.targetAmount)}`, D.lean.reachAge],
      ['Regular FIRE', `Target: ${money(D.regular.targetAmount)}`, D.regular.reachAge],
      ['Fat FIRE', `Target: ${money(D.fat.targetAmount)}`, D.fat.reachAge],
      ['Barista FIRE', `Target: ${money(D.barista.targetAmount)}`, D.barista.reachAge],
      ['Coast FIRE', `Seed at age ${DEFAULT_INPUT.currentAge}: ${money(D.coast.targetAmount)}`, D.coast.reachAge],
    ];
    expect(rows.length).toBe(5);
    expected.forEach(([label, amount, reach], i) => {
      expect(rows[i][0]).toBe(label);
      expect(rows[i][2]).toBe(amount);
      expect(rows[i][3]).toBe(age(reach));
    });
    expect(rows[0][1]).toContain(money(DEFAULT_INPUT.annualExpenses * 0.6));
    expect(rows[3][1]).toContain(money(DEFAULT_INPUT.annualExpenses * 0.5));
  });

  it('Coast threshold by age equals the engine seed for a person of that age', async () => {
    const rows = tableByCaption(await renderPage('/guide'), 'Coast FIRE threshold by age at default inputs');
    expect(rows.map((r) => r[0])).toEqual(['Age 30', 'Age 35', 'Age 40', 'Age 45', 'Age 50']);
    for (const r of rows) {
      const a = Number(r[0].slice(4));
      const seed = run({ currentAge: a }).coast.targetAmount;
      expect(r[1]).toBe(money(seed));
      expect(r[2]).toBe(`${((seed / D.regular.targetAmount) * 100).toFixed(1)}%`);
    }
  });

  it('one-step sensitivity cells equal engine reach ages and differences', async () => {
    const rows = tableByCaption(await renderPage('/guide'), 'Regular FIRE reach age when one input changes by one step');
    const specs: [string, keyof typeof DEFAULT_INPUT, number, number][] = [
      ['Savings rate', 'savingsRate', 0.2, 0.4],
      ['Annual income', 'annualIncome', 70000, 90000],
      ['Annual expenses', 'annualExpenses', 35000, 45000],
      ['Nominal return', 'expectedReturn', 0.06, 0.08],
      ['Safe withdrawal rate', 'safeWithdrawalRate', 0.035, 0.045],
      ['Current net worth', 'currentNetWorth', 0, 100000],
    ];
    const base = D.regular.reachAge;
    expect(rows.length).toBe(specs.length);
    specs.forEach(([label, key, lo, hi], i) => {
      expect(rows[i][0]).toBe(label);
      for (const [col, value] of [[1, lo], [3, hi]] as const) {
        const reach = run({ [key]: value }).regular.reachAge;
        const diff = reach === null || base === null ? 'n/a' : reach === base ? 'baseline' : `${reach > base ? '+' : '-'}${Math.abs(reach - base)} yr`;
        expect(rows[i][col].endsWith(`: age ${age(reach)} (${diff})`)).toBe(true);
      }
      expect(rows[i][2].endsWith(`: age ${age(base)} (baseline)`)).toBe(true);
    });
  });

  it('worked calculations carry the closed-form intermediates', async () => {
    const text = strip(await renderPage('/guide'));
    const real = 1.07 / 1.03 - 1;
    const factor = Math.pow(1 + real, 35);
    expect(text).toContain(`${(real * 100).toFixed(4)}%`);
    expect(text).toContain(factor.toFixed(4));
    expect(text).toContain(money(1_000_000 / factor));
    expect(money(1_000_000 / factor)).toBe(money(D.coast.targetAmount));
    const sum = (Math.pow(1.05, 15) - 1) / 0.05;
    expect(text).toContain(sum.toFixed(4));
    expect(text).toContain(money(7200 * sum));
    const b = calculateHealthcareBridge({ currentAge: 30, retirementAge: 50, annualPremium: 7200, annualGrowthRate: 0.05 });
    expect(b.ok && b.result.totalEstimatedCost).toBe(Math.round(7200 * sum));
    expect(text).toContain(money((40000 * 1.0) / 0.04));
  });

  it('SAFEMAX cells equal the committed dataset rows', async () => {
    const rows = tableByCaption(await renderPage('/guide'), 'Highest withdrawal rate with no failed start month by horizon and stock share');
    const rowsRaw = (raw.rows as { variant: string; kind: string; horizonYears: number; stocksPct: number; safemaxPct?: number }[]).filter(
      (r) => r.variant === 'monthly_1871-2026' && r.kind === 'safemax',
    );
    expect(rows.length).toBe(4);
    const stocks = [100, 75, 50, 25];
    for (const r of rows) {
      const h = Number(r[0].split(' ')[0]);
      stocks.forEach((s, i) => {
        const cell = rowsRaw.find((x) => x.horizonYears === h && x.stocksPct === s)!;
        expect(r[i + 1]).toBe(`${cell.safemaxPct!.toFixed(2)}%`);
      });
    }
  });

  it('main text carries at least 900 words and the sources table lists date and method per row', async () => {
    const html = await renderPage('/guide');
    expect(strip(html.slice(html.indexOf('criteria-heading'))).split(' ').length).toBeGreaterThanOrEqual(900);
    const rows = tableByCaption(html, 'Source checks behind the data on this page');
    expect(rows.length).toBe(6);
    for (const r of rows) {
      expect(r[1]).toMatch(/^[A-Z][a-z]+ \d{1,2}, \d{4}$/);
      expect(r[2]).toMatch(/^read from the /);
    }
  });
});

describe('K37 /fire-statistics grids recompute and match data.json, data.csv and JSON-LD', () => {
  it('target by withdrawal rate equals engine targets', async () => {
    const rows = tableByCaption(await renderPage('/fire-statistics'), 'Expense-multiple FIRE targets by withdrawal rate');
    expect(rows.length).toBe(9);
    for (const r of rows) {
      const swr = Number(r[0].replace('%', '')) / 100;
      const res = run({ safeWithdrawalRate: swr });
      expect(r.slice(1)).toEqual([res.barista, res.lean, res.regular, res.fat].map((x) => money(x.targetAmount)));
    }
    expect(rows[4][0]).toBe('4.00%');
    expect(rows[4][3]).toBe(money(D.regular.targetAmount));
  });

  it('Coast seed grid equals engine seeds and shows the Fisher real return', async () => {
    const html = await renderPage('/fire-statistics');
    const rows = tableByCaption(html, 'Coast FIRE seed by years to retirement and nominal return');
    expect(rows.length).toBe(7);
    const returns = [0.05, 0.06, 0.07, 0.08, 0.09];
    for (const r of rows) {
      const years = Number(r[0].split(' ')[0]);
      returns.forEach((nom, i) => {
        const input = { currentAge: DEFAULT_INPUT.retirementAge - years, expectedReturn: nom };
        expect(r[i + 1]).toBe(money(run(input).coast.targetAmount));
        expect(r[i + 1]).toBe(money(1_000_000 / Math.pow((1 + nom) / 1.03, years)));
      });
    }
    const text = strip(html);
    expect(text).toContain('Real return = (1 + nominal return) / (1 + inflation) - 1');
    for (const nom of returns) expect(text).toContain(`${(nom * 100).toFixed(0)}% nominal (${(((1 + nom) / 1.03 - 1) * 100).toFixed(3)}% real)`);
  });

  it('Regular reach-age grid equals engine reach ages', async () => {
    const rows = tableByCaption(await renderPage('/fire-statistics'), 'Regular FIRE reach age by annual expenses and savings rate');
    expect(rows.length).toBe(4);
    for (const r of rows) {
      const expenses = Number(r[0].replace(/[$,]/g, ''));
      [0.1, 0.2, 0.3, 0.4, 0.5, 0.6].forEach((rate, i) => {
        expect(r[i + 1]).toBe(age(run({ annualExpenses: expenses, savingsRate: rate }).regular.reachAge));
      });
    }
  });

  it('data.json, data.csv and the Dataset JSON-LD carry the same cells', async () => {
    const dataset = buildFireStatisticsDataset();
    const json = await getDataJson().json();
    expect(json.swrTargets).toEqual(dataset.swrTargets);
    expect(json.coastSeedGrid).toEqual(dataset.coastSeedGrid);
    expect(json.regularReachGrid).toEqual(dataset.regularReachGrid);

    const lines = (await getDataCsv().text()).trim().split('\n');
    expect(lines[0]).toBe(DATA_CSV_HEADER.join(','));
    const col = (name: (typeof DATA_CSV_HEADER)[number]) => DATA_CSV_HEADER.indexOf(name);
    const rows = lines.slice(1).map((l) => l.split(','));
    const of = (t: string) => rows.filter((r) => r[col('table')] === t);
    for (const s of dataset.swrTargets) {
      const hit = of(CSV_TABLES.swr).find((r) => r[col('fire_type')] === 'fat' && r[col('swr_pct')] === (s.swr * 100).toFixed(2))!;
      expect(Number(hit[col('target_amount_usd')])).toBe(run({ safeWithdrawalRate: s.swr }).fat.targetAmount);
    }
    for (const row of dataset.coastSeedGrid.rows) {
      row.seeds.forEach((seed, i) => {
        const nom = dataset.coastSeedGrid.columns[i].nominalReturn * 100;
        const hit = of(CSV_TABLES.coastGrid).find(
          (r) => Number(r[col('years_to_retirement')]) === row.yearsToRetirement && r[col('nominal_return_pct')] === nom.toFixed(2),
        )!;
        expect(Number(hit[col('target_amount_usd')])).toBe(seed);
      });
    }
    for (const row of dataset.regularReachGrid.rows) {
      dataset.regularReachGrid.savingsRates.forEach((rate, i) => {
        const hit = of(CSV_TABLES.reachGrid).find(
          (r) => Number(r[col('annual_expenses_usd')]) === row.annualExpenses && r[col('savings_rate_pct')] === (rate * 100).toFixed(0),
        )!;
        expect(hit[col('reach_age')]).toBe(age(row.reachAges[i]));
      });
    }

    const html = await renderPage('/fire-statistics');
    const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])).find((n) => n['@type'] === 'Dataset');
    const headings = [...html.matchAll(/<h2 id="(?:swr|coast|reach)-grid-heading"[^>]*>([\s\S]*?)<\/h2>/g)].map((m) => strip(m[1]));
    expect(ld.variableMeasured).toEqual(headings);
  });

  it('the page links the backtest, no sentence ranks Coast and the findings carry no causal wording', async () => {
    const html = await renderPage('/fire-statistics');
    expect(html).toContain('href="/safe-withdrawal-rate-backtest"');
    const ranked = html.slice(html.indexOf('ranked-table-heading'), html.indexOf('coast-seed-heading'));
    expect(ranked).not.toMatch(/Coast/);
    for (const f of buildFireStatisticsDataset().findings) expect(f).not.toMatch(/because|since|lowest|highest|most|largest/i);
  });
});
