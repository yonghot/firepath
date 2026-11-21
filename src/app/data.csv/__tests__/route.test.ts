/**
 * GET /data.csv — unit tests (부속P CODE-04 acceptance criteria)
 *
 * "working ... /data.csv exports containing the same figures" as
 * /fire-statistics and /data.json.
 */

import { describe, it, expect } from 'vitest';
import { GET } from '../route';
import { CSV_TABLES, DATA_CSV_HEADER } from '@/lib/seo/data-csv';
import { buildFireStatisticsDataset } from '@/lib/seo/statistics';
import { FIRE_TYPES } from '@/constants/fire-colors';

describe('GET /data.csv', () => {
  it('returns 200 with text/csv content-type', async () => {
    const res = GET();
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/csv');
  });

  it('body is valid CSV with a header row and one row per retirement-age x FIRE-type pair plus the three grid tables', async () => {
    const res = GET();
    const body = await res.text();
    const lines = body.trim().split('\n');
    const dataset = buildFireStatisticsDataset();

    expect(lines[0]).toBe(DATA_CSV_HEADER.join(','));
    const count = (table: string) => lines.slice(1).filter((l) => l.split(',')[4] === table).length;
    expect(count(CSV_TABLES.scenarios)).toBe(dataset.scenarios.length * FIRE_TYPES.length);
    expect(count(CSV_TABLES.swr)).toBe(dataset.swrTargets.length * 4);
    expect(count(CSV_TABLES.coastGrid)).toBe(dataset.coastSeedGrid.rows.length * dataset.coastSeedGrid.columns.length);
    expect(count(CSV_TABLES.reachGrid)).toBe(dataset.regularReachGrid.rows.length * dataset.regularReachGrid.savingsRates.length);
    expect(lines.length - 1).toBe(count(CSV_TABLES.scenarios) + count(CSV_TABLES.swr) + count(CSV_TABLES.coastGrid) + count(CSV_TABLES.reachGrid));
  });

  it('every row value traces to buildFireStatisticsDataset() — never a fabricated figure', async () => {
    const res = GET();
    const body = await res.text();
    const [, ...rows] = body.trim().split('\n');
    const dataset = buildFireStatisticsDataset();

    const parsed = rows.map((line) => line.split(',')).filter((r) => r[4] === CSV_TABLES.scenarios);
    for (const scenario of dataset.scenarios) {
      for (const type of FIRE_TYPES) {
        const match = parsed.find(
          ([age, fireType]) => Number(age) === scenario.retirementAge && fireType === type
        );
        expect(match).toBeDefined();
        expect(Number(match![2])).toBe(scenario.targets[type]);
        expect(match!.at(-1)).toBe(dataset.lastUpdated);
        expect(match![3]).toBe(type === 'coast' ? 'Seed needed today (the Regular FIRE target discounted to today)' : 'Target amount');
      }
    }
  });
});
