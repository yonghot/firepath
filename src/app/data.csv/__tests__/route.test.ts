import { describe, it, expect } from 'vitest';
import { GET } from '../route';
import { CSV_TABLES, DATA_CSV_HEADER } from '@/lib/seo/data-csv';
import { buildFireStatisticsDataset } from '@/lib/seo/statistics';

describe('GET /data.csv', () => {
  it('returns 200 with text/csv content-type', async () => {
    const res = GET();
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/csv');
  });

  it('body is valid CSV with a header row and one row per cell of the three tables', async () => {
    const res = GET();
    const body = await res.text();
    const lines = body.trim().split('\n');
    const dataset = buildFireStatisticsDataset();

    expect(lines[0]).toBe(DATA_CSV_HEADER.join(','));
    const count = (table: string) => lines.slice(1).filter((l) => l.split(',')[4] === table).length;
    expect(count(CSV_TABLES.swr)).toBe(dataset.swrTargets.length * 4);
    expect(count(CSV_TABLES.coastGrid)).toBe(dataset.coastSeedGrid.rows.length * dataset.coastSeedGrid.columns.length);
    expect(count(CSV_TABLES.reachGrid)).toBe(dataset.regularReachGrid.rows.length * dataset.regularReachGrid.savingsRates.length);
    expect(lines.length - 1).toBe(count(CSV_TABLES.swr) + count(CSV_TABLES.coastGrid) + count(CSV_TABLES.reachGrid));
  });

  it('every row value traces to buildFireStatisticsDataset() — never a fabricated figure', async () => {
    const res = GET();
    const body = await res.text();
    const [, ...rows] = body.trim().split('\n');
    const dataset = buildFireStatisticsDataset();

    const parsed = rows.map((line) => Object.fromEntries(line.split(',').map((v, i) => [DATA_CSV_HEADER[i], v])));
    const table = (name: string) => parsed.filter((r) => r.table === name);
    for (const { swr, targets } of dataset.swrTargets) {
      for (const [type, amount] of Object.entries(targets)) {
        const match = table(CSV_TABLES.swr).filter((r) => r.fire_type === type && r.swr_pct === (swr * 100).toFixed(2));
        expect(match.map((r) => [Number(r.target_amount_usd), r.amount_meaning])).toEqual([[amount, 'Target amount']]);
      }
    }
    const { rows: seeds, columns } = dataset.coastSeedGrid;
    for (const row of seeds) {
      columns.forEach((column, i) => {
        const match = table(CSV_TABLES.coastGrid).filter(
          (r) => Number(r.years_to_retirement) === row.yearsToRetirement && r.nominal_return_pct === (column.nominalReturn * 100).toFixed(2),
        );
        expect(match.map((r) => Number(r.target_amount_usd))).toEqual([row.seeds[i]]);
        expect(match[0].amount_meaning).toBe('Seed needed today (the Regular FIRE target discounted to today)');
      });
    }
    for (const row of dataset.regularReachGrid.rows) {
      dataset.regularReachGrid.savingsRates.forEach((rate, i) => {
        const match = table(CSV_TABLES.reachGrid).filter((r) => Number(r.annual_expenses_usd) === row.annualExpenses && r.savings_rate_pct === (rate * 100).toFixed(0));
        expect(match.map((r) => r.reach_age)).toEqual([String(row.reachAges[i])]);
      });
    }
    for (const r of parsed) expect(r.last_updated).toBe(dataset.lastUpdated);
  });
});
