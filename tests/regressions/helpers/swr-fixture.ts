import { buildRealReturns, firstUnpaidWithdrawal, maxSustainableRate, runGrid, untouchedGrowth, type MonthRow, type RealReturns } from '@/lib/data/swr-backtest-engine';
import { MAIN_VARIANT, type BacktestDataset, type CoastHistoryRow, type FailedStarts, type SafemaxRow, type ShortestRun, type SuccessRow } from '@/lib/data/swr-backtest';

export function syntheticRows(months: number): MonthRow[] {
  let seed = 12345;
  const next = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  const rows: MonthRow[] = [];
  let price = 100;
  let cpi = 10;
  let gs10 = 4;
  for (let i = 0; i < months; i++) {
    price *= 1 + (next() - 0.5) * 0.16;
    cpi *= 1 + 0.001 + next() * 0.004;
    gs10 = Math.max(0.5, gs10 + (next() - 0.5) * 0.6);
    rows.push({ y: 1900 + Math.floor(i / 12), m: (i % 12) + 1, price, dividend: price * 0.03, cpi, gs10 });
  }
  return rows;
}

export const FIXTURE_HORIZONS = [5, 8];
export const FIXTURE_ALLOCATIONS = [100, 75, 50, 25];
export const FIXTURE_RATES = [8, 10, 12, 14, 16, 20];

export const FIXTURE_FIXED_RATE = 12;
export const FIXTURE_BY_START = { horizonYears: 8, stocks: [75, 50] };
export const FIXTURE_COAST = { nominalReturn: 0.07, inflation: 0.03, retireAt: 65, fromAges: [57, 60] };

const label = (rows: MonthRow[], i: number) => `${rows[i].y}-${String(rows[i].m).padStart(2, '0')}`;
const startsFor = (rows: MonthRow[], years: number) => Array.from({ length: rows.length - 1 - years * 12 + 1 }, (_, i) => i + 1);

function fixtureFixedRate(rows: MonthRow[], returns: RealReturns): BacktestDataset['fixedRate'] {
  const failedStarts: FailedStarts[] = [];
  const soonest: ShortestRun[] = [];
  const last = rows.length - 1;
  for (const a of FIXTURE_ALLOCATIONS) {
    for (const h of FIXTURE_HORIZONS) {
      const failed = startsFor(rows, h).filter((s) => firstUnpaidWithdrawal(returns, s, h * 12, 12, a / 100, FIXTURE_FIXED_RATE) !== null);
      const years = new Map<number, number>();
      for (const s of failed) years.set(rows[s].y, (years.get(rows[s].y) ?? 0) + 1);
      failedStarts.push({ horizonYears: h, stocksPct: a, failures: failed.length, years: [...years].map(([year, months]) => ({ year, months })) });
    }
    const runs = startsFor(rows, 0)
      .slice(0, last)
      .map((s) => ({ s, n: firstUnpaidWithdrawal(returns, s, last - s + 1, 12, a / 100, FIXTURE_FIXED_RATE) }))
      .filter((r): r is { s: number; n: number } => r.n !== null);
    const best = runs.reduce((m, r) => (r.n < m.n ? r : m));
    soonest.push({ stocksPct: a, unpaidWithdrawal: best.n, start: label(rows, best.s) });
  }
  return { ratePct: FIXTURE_FIXED_RATE, failedStarts, soonest };
}

function fixtureCoast(rows: MonthRow[], returns: RealReturns): BacktestDataset['coast'] {
  const real = (1 + FIXTURE_COAST.nominalReturn) / (1 + FIXTURE_COAST.inflation) - 1;
  const out: CoastHistoryRow[] = [];
  for (const fromAge of FIXTURE_COAST.fromAges) {
    const years = FIXTURE_COAST.retireAt - fromAge;
    const needed = (1 + real) ** years;
    for (const stocksPct of [100, 75, 50]) {
      const growth = startsFor(rows, years).map((s) => untouchedGrowth(returns, s, years * 12, stocksPct / 100));
      const least = growth.indexOf(Math.min(...growth));
      const reached = growth.filter((g) => g >= needed).length;
      out.push({
        fromAge,
        years,
        stocksPct,
        windows: growth.length,
        nonOverlappingWindows: Math.floor((rows.length - 1) / (years * 12)),
        reached,
        reachedPct: +((100 * reached) / growth.length).toFixed(2),
        leastPctOfTarget: +((100 * growth[least]) / needed).toFixed(1),
        leastStart: label(rows, least + 1),
      });
    }
  }
  return { ...FIXTURE_COAST, realReturnPct: +(100 * real).toFixed(4), rows: out };
}

export function fixtureDataset(rows: MonthRow[]): BacktestDataset {
  const returns = buildRealReturns(rows);
  const out: (SuccessRow | SafemaxRow)[] = [];
  for (const h of FIXTURE_HORIZONS)
    for (const a of FIXTURE_ALLOCATIONS) {
      const g = runGrid(returns, 12, 1, rows.length - 1, h, a / 100, FIXTURE_RATES);
      FIXTURE_RATES.forEach((r, i) =>
        out.push({ variant: MAIN_VARIANT, kind: 'success', horizonYears: h, stocksPct: a, ratePct: r, windows: g.windows, successes: g.successes[i], successPct: +((100 * g.successes[i]) / g.windows).toFixed(2) }),
      );
      out.push({
        variant: MAIN_VARIANT,
        kind: 'safemax',
        horizonYears: h,
        stocksPct: a,
        windows: g.windows,
        nonOverlappingWindows: Math.floor((rows.length - 1) / (h * 12)),
        safemaxPct: g.safemaxPct,
        safemaxExactPct: +g.safemaxExactPct.toFixed(4),
        worstStart: label(rows, g.worstStart),
      });
    }
  return {
    generatedOn: '2026-11-22',
    span: { firstDataMonth: label(rows, 0), lastDataMonth: label(rows, rows.length - 1), dataMonths: rows.length },
    sources: [],
    checks: {},
    variants: [{ id: MAIN_VARIANT, frequency: 'monthly', firstReturn: label(rows, 1), lastReturn: label(rows, rows.length - 1) }],
    rows: out,
    fixedRate: fixtureFixedRate(rows, returns),
    highestRateByStart: {
      horizonYears: FIXTURE_BY_START.horizonYears,
      firstStart: label(rows, 1),
      series: FIXTURE_BY_START.stocks.map((stocksPct) => ({
        stocksPct,
        ratePct: startsFor(rows, FIXTURE_BY_START.horizonYears).map(
          (s) => Math.floor(maxSustainableRate(returns, s, FIXTURE_BY_START.horizonYears * 12, 12, stocksPct / 100) * 1e4) / 1e2,
        ),
      })),
    },
    coast: fixtureCoast(rows, returns),
  };
}

/** Growth factors month by month, computed without the engine; index 0 is unused. */
export function independentGrowth(rows: MonthRow[], stocksPct: number): number[] {
  const bondPeriods = 2 * (10 - 1 / 12);
  const growth: number[] = [NaN];
  for (let t = 1; t < rows.length; t++) {
    const inflation = rows[t].cpi / rows[t - 1].cpi;
    const stockReal = (rows[t].price + rows[t].dividend / 12) / rows[t - 1].price / inflation;
    const c = rows[t - 1].gs10 / 100;
    const i = rows[t].gs10 / 200;
    const v = Math.exp(-bondPeriods * Math.log(1 + i));
    const bondReal = ((c / 2) * ((1 - v) / i) + v + c / 12) / inflation;
    growth.push((stocksPct / 100) * stockReal + (1 - stocksPct / 100) * bondReal);
  }
  return growth;
}

export interface IndependentCell {
  successes: number;
  windows: number;
  safemaxPct: number;
  worstStart: number;
}

// Independent recomputation: per-window closed form. With g_k the growth factor of month k and G_j its running product,
// a start survives at withdrawal w (a fraction of the initial balance per month) exactly when w < 1 / sum_{j<n} (1 / G_j).
export function independentCell(rows: MonthRow[], horizonYears: number, stocksPct: number, ratesPct: number[]): IndependentCell & { bySuccess: number[] } {
  const n = horizonYears * 12;
  const growth = independentGrowth(rows, stocksPct);
  const maxMonthly: number[] = [];
  for (let s = 1; s + n - 1 <= rows.length - 1; s++) {
    let g = 1;
    let discountSum = 0;
    for (let k = 0; k < n; k++) {
      discountSum += 1 / g;
      g *= growth[s + k];
    }
    maxMonthly.push(1 / discountSum);
  }
  let min = Infinity;
  let worst = 0;
  maxMonthly.forEach((w, idx) => {
    if (w < min) {
      min = w;
      worst = idx + 1;
    }
  });
  return {
    windows: maxMonthly.length,
    successes: 0,
    bySuccess: ratesPct.map((r) => maxMonthly.filter((w) => r / 100 / 12 < w).length),
    safemaxPct: Math.floor(min * 12 * 1e4) / 1e2,
    worstStart: worst,
  };
}

/** "1929-10" as "October 1929"; a bare year stays as it is. */
export const inWords = (label: string) => {
  const [year, month] = label.split('-').map(Number);
  return month ? `${new Date(Date.UTC(year, month - 1, 1)).toLocaleString('en-US', { month: 'long', timeZone: 'UTC' })} ${year}` : label;
};
