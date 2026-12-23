import { describe, expect, it } from 'vitest';
import { getPageLastModified } from '@/lib/content-pages';
import { calculateFIRE } from '@/lib/engine/fire-calculator';
import { DEFAULT_INPUT } from '@/constants/fire-defaults';
import { FIRE_TYPES } from '@/constants/fire-colors';
import { coastSeedGrid, regularReachGrid, swrTargetTable } from '@/lib/seo/scenario-tables';
import { buildFireStatisticsDataset } from '@/lib/seo/statistics';

describe('the dataset behind /fire-statistics, /data.json and /data.csv', () => {
  const dataset = buildFireStatisticsDataset();

  it('holds the engine target of each type and says what the Coast amount is', () => {
    const { results } = calculateFIRE(DEFAULT_INPUT);
    expect(dataset.fireTypes.map((r) => r.type)).toEqual([...FIRE_TYPES]);
    for (const row of dataset.fireTypes) {
      expect(row.targetAmount, row.type).toBe(results[row.type].targetAmount);
      expect(row.targetMeaning, row.type).toMatch(row.type === 'coast' ? /^Seed needed today/ : /^Target amount$/);
    }
    expect(Object.fromEntries(dataset.fireTypes.map((r) => [r.type, r.multiplier]))).toEqual({
      lean: 0.6,
      regular: 1,
      fat: 1.5,
      barista: 0.5,
      coast: 'discounted seed',
    });
  });

  it('holds the three tables of the page', () => {
    expect(dataset.swrTargets).toEqual(swrTargetTable());
    expect(dataset.coastSeedGrid).toEqual(coastSeedGrid());
    expect(dataset.regularReachGrid).toEqual(regularReachGrid());
  });

  it('is dated by the page', () => {
    expect(dataset.lastUpdated).toBe(getPageLastModified('/fire-statistics'));
  });
});

describe('the savings table', () => {
  const grid = regularReachGrid();

  it('gives no age where saving and spending together pass the income', () => {
    for (const row of grid.rows) {
      grid.savingsRates.forEach((rate, i) => {
        const fits = row.annualExpenses + grid.annualIncome * rate <= grid.annualIncome;
        expect(row.reachAges[i] === 'over income', `${row.annualExpenses} at ${rate}`).toBe(!fits);
      });
    }
    expect(grid.rows.flatMap((r) => r.reachAges)).toContain('over income');
  });

  it('gives the year-by-year age elsewhere', () => {
    const real = 1.07 / 1.03 - 1;
    for (const row of grid.rows) {
      grid.savingsRates.forEach((rate, i) => {
        if (row.reachAges[i] === 'over income') return;
        let balance = 50_000;
        let age = 30;
        while (age <= 80 && balance < row.annualExpenses / 0.04) {
          balance = balance * (1 + real) + 80_000 * rate;
          age += 1;
        }
        expect(row.reachAges[i], `${row.annualExpenses} at ${rate}`).toBe(age > 80 ? '80+' : age);
      });
    }
  });
});
