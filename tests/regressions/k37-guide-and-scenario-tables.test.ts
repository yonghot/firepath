import { describe, expect, it, vi } from 'vitest';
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

await preloadPages(['/fire-statistics']);

const decode = (v: string) => v.replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ');
const strip = (h: string) => decode(h.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

// The cells of the page's own tables are recomputed in k37-table-cells.
describe('K37 /fire-statistics: the page, data.json, data.csv and the JSON-LD agree', () => {
  it('the Coast table names the return after inflation of each column', async () => {
    const text = strip(await renderPage('/fire-statistics'));
    for (const nominal of [0.05, 0.06, 0.07, 0.08, 0.09]) {
      expect(text).toContain(`${(nominal * 100).toFixed(0)}% return (${(((1 + nominal) / 1.03 - 1) * 100).toFixed(2)}% after inflation)`);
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
      expect(Number(hit[col('target_amount_usd')])).toBe(s.targets.fat);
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
        expect(hit[col('reach_age')]).toBe(String(row.reachAges[i]));
      });
    }

    const html = await renderPage('/fire-statistics');
    const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])).find((n) => n['@type'] === 'Dataset');
    const headings = [...html.matchAll(/<h2 id="(?:swr|coast|reach)-grid-heading"[^>]*>([\s\S]*?)<\/h2>/g)].map((m) => strip(m[1]));
    expect(ld.variableMeasured).toEqual(headings);
  });

  it('links the backtest', async () => {
    expect(await renderPage('/fire-statistics')).toContain('href="/safe-withdrawal-rate-backtest"');
  });
});
