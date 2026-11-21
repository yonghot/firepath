import { describe, expect, it } from 'vitest';
import { SAME_WINDOW_VARIANTS, SWR_BACKTEST, safemaxCell, successCell, variantRows } from '@/lib/data/swr-backtest';
import { bondFactor, buildRealReturns, runGrid, windowSucceeds } from '@/lib/data/swr-backtest-engine';
import { ledgerRow } from '@/lib/data/source-ledger';
import { fixtureDataset, syntheticRows } from './helpers/swr-fixture';

describe('engine behaves analytically', () => {
  const flat = (months: number) => ({
    stock: [NaN, ...new Array<number>(months - 1).fill(0)],
    bond: [NaN, ...new Array<number>(months - 1).fill(0)],
  });

  it('with zero real return a start succeeds exactly when the rate is below 100 / horizon years', () => {
    const r = flat(12 * 31 + 1);
    expect(windowSucceeds(r, 1, 360, 12, 0.5, 3.3)).toBe(true);
    expect(windowSucceeds(r, 1, 360, 12, 0.5, 100 / 30 + 0.01)).toBe(false);
    expect(windowSucceeds(r, 1, 360, 12, 0.5, 100 / 30 - 0.01)).toBe(true);
    const g = runGrid(r, 12, 1, 12 * 31, 30, 0.5, [3, 3.25, 3.5]);
    expect(g.successes).toEqual([g.windows, g.windows, 0]);
    expect(g.safemaxPct).toBeCloseTo(3.33, 2);
  });

  it('a par bond with an unchanged yield returns the coupon rate of one month', () => {
    expect(bondFactor(0.04, 0.04) - 1).toBeCloseTo(0.04 / 12, 4);
  });

  it('real returns divide out CPI growth', () => {
    const rows = [
      { y: 2000, m: 1, price: 100, dividend: 0, cpi: 100, gs10: 5 },
      { y: 2000, m: 2, price: 110, dividend: 0, cpi: 110, gs10: 5 },
    ];
    expect(buildRealReturns(rows).stock[1]).toBeCloseTo(0, 12);
  });

  it('is deterministic over a synthetic series', () => {
    expect(JSON.stringify(fixtureDataset(syntheticRows(120)))).toBe(JSON.stringify(fixtureDataset(syntheticRows(120))));
  });
});

describe('same-window recomputation rows (earlier-study windows, our numbers only)', () => {
  it('cover the 1926-1995 and 1926-1992 windows at 30 years with the stated grids', () => {
    for (const id of ['annual_1926-1995', 'monthly_1926-1995'])
      for (const a of [100, 75, 50, 25]) for (const r of [3, 4, 5]) expect(successCell(SWR_BACKTEST, id, 30, a, r).windows, id).toBeGreaterThan(0);
    for (const id of ['annual_1926-1992', 'monthly_1926-1992'])
      for (const a of [100, 75, 60, 50, 25]) expect(safemaxCell(SWR_BACKTEST, id, 30, a).safemaxPct, id).toBeGreaterThan(2);
    expect(SAME_WINDOW_VARIANTS).toHaveLength(4);
  });

  it('record the committed recomputation values', () => {
    expect(successCell(SWR_BACKTEST, 'annual_1926-1995', 30, 50, 4)).toMatchObject({ successes: 39, windows: 41, successPct: 95.12 });
    expect(successCell(SWR_BACKTEST, 'annual_1926-1995', 30, 25, 4)).toMatchObject({ windows: 41, successPct: 68.29 });
    expect(safemaxCell(SWR_BACKTEST, 'annual_1926-1992', 30, 50)).toMatchObject({ safemaxPct: 4.08, worstStart: '1962', windows: 38 });
    expect(safemaxCell(SWR_BACKTEST, 'monthly_1926-1992', 30, 50).safemaxPct).toBe(4.05);
  });

  it('the study tables are not stored: the Trinity table is a not-read ledger row and rows hold only our own fields', () => {
    expect(ledgerRow('aaii-1998-table-1').method).toBe('not-read');
    expect(Object.keys(variantRows('annual_1926-1995', 'success')[0]).sort()).toEqual([
      'horizonYears',
      'kind',
      'ratePct',
      'stocksPct',
      'successPct',
      'successes',
      'variant',
      'windows',
    ]);
  });
});
