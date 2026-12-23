// Erasable TypeScript only: scripts/swr-backtest-build.mjs imports this file through Node type stripping.

export interface MonthRow {
  y: number;
  m: number;
  price: number;
  dividend: number;
  cpi: number;
  gs10: number;
}

export interface RealReturns {
  stock: number[];
  bond: number[];
}

export interface GridResult {
  windows: number;
  successes: number[];
  safemaxPct: number;
  safemaxExactPct: number;
  worstStart: number;
}

const BOND_PERIODS = 2 * (10 - 1 / 12);

export function bondFactor(previousYield: number, currentYield: number): number {
  const coupon = previousYield;
  const i = currentYield / 2;
  const price =
    i === 0
      ? 1 + (coupon / 2) * BOND_PERIODS
      : ((coupon / 2) * (1 - Math.pow(1 + i, -BOND_PERIODS))) / i + Math.pow(1 + i, -BOND_PERIODS);
  return price + coupon / 12;
}

export function assertContiguousMonths(rows: readonly MonthRow[]): void {
  for (let i = 1; i < rows.length; i++) {
    const prev = rows[i - 1];
    const expected = prev.m === 12 ? [prev.y + 1, 1] : [prev.y, prev.m + 1];
    if (rows[i].y !== expected[0] || rows[i].m !== expected[1]) throw new Error(`gap at ${rows[i].y}.${rows[i].m}`);
  }
}

export function buildRealReturns(rows: readonly MonthRow[]): RealReturns {
  assertContiguousMonths(rows);
  const stock = new Array<number>(rows.length).fill(NaN);
  const bond = new Array<number>(rows.length).fill(NaN);
  for (let t = 1; t < rows.length; t++) {
    const a = rows[t - 1];
    const b = rows[t];
    const inflation = b.cpi / a.cpi;
    stock[t] = (b.price + b.dividend / 12) / a.price / inflation - 1;
    bond[t] = bondFactor(a.gs10 / 100, b.gs10 / 100) / inflation - 1;
  }
  return { stock, bond };
}

export function toAnnualReturns(rows: readonly MonthRow[], monthly: RealReturns): RealReturns & { years: number[] } {
  const stock: number[] = [];
  const bond: number[] = [];
  const years: number[] = [];
  const firstYear = rows[0].y;
  const lastYear = rows[rows.length - 1].y;
  const index = (y: number, m: number) => (y - firstYear) * 12 + (m - rows[0].m);
  for (let y = firstYear; y <= lastYear; y++) {
    const a = index(y, 1);
    const z = index(y, 12);
    if (a < 1 || z >= rows.length) continue;
    let cs = 1;
    let cb = 1;
    for (let t = a; t <= z; t++) {
      cs *= 1 + monthly.stock[t];
      cb *= 1 + monthly.bond[t];
    }
    stock.push(cs - 1);
    bond.push(cb - 1);
    years.push(y);
  }
  return { stock, bond, years };
}

export function windowSucceeds(
  r: RealReturns,
  start: number,
  periods: number,
  periodsPerYear: number,
  stockShare: number,
  ratePct: number,
): boolean {
  const withdrawal = ratePct / 100 / periodsPerYear;
  let balance = 1;
  for (let k = 0; k < periods; k++) {
    balance -= withdrawal;
    if (balance <= 0) return false;
    balance *= 1 + stockShare * r.stock[start + k] + (1 - stockShare) * r.bond[start + k];
  }
  return true;
}

/** Number of the withdrawal the portfolio could not pay in full, or null when it paid them all. */
export function firstUnpaidWithdrawal(
  r: RealReturns,
  start: number,
  periods: number,
  periodsPerYear: number,
  stockShare: number,
  ratePct: number,
): number | null {
  const withdrawal = ratePct / 100 / periodsPerYear;
  let balance = 1;
  for (let k = 0; k < periods; k++) {
    balance -= withdrawal;
    if (balance <= 0) return k + 1;
    balance *= 1 + stockShare * r.stock[start + k] + (1 - stockShare) * r.bond[start + k];
  }
  return null;
}

/** What 1 invested at the start is worth after the window, after inflation, with nothing added or withdrawn. */
export function untouchedGrowth(r: RealReturns, start: number, periods: number, stockShare: number): number {
  let balance = 1;
  for (let k = 0; k < periods; k++) balance *= 1 + stockShare * r.stock[start + k] + (1 - stockShare) * r.bond[start + k];
  return balance;
}

export function maxSustainableRate(
  r: RealReturns,
  start: number,
  periods: number,
  periodsPerYear: number,
  stockShare: number,
): number {
  let lo = 0;
  let hi = 0.25;
  for (let i = 0; i < 50; i++) {
    const mid = (lo + hi) / 2;
    if (windowSucceeds(r, start, periods, periodsPerYear, stockShare, mid * 100)) lo = mid;
    else hi = mid;
  }
  return lo;
}

export function runGrid(
  r: RealReturns,
  periodsPerYear: number,
  firstIndex: number,
  lastIndex: number,
  horizonYears: number,
  stockShare: number,
  ratesPct: readonly number[],
): GridResult {
  const periods = horizonYears * periodsPerYear;
  const starts: number[] = [];
  for (let s = firstIndex; s + periods - 1 <= lastIndex; s++) starts.push(s);
  const successes = ratesPct.map((rate) => starts.filter((s) => windowSucceeds(r, s, periods, periodsPerYear, stockShare, rate)).length);
  let min = Infinity;
  let worst = -1;
  for (const s of starts) {
    const m = maxSustainableRate(r, s, periods, periodsPerYear, stockShare);
    if (m < min) {
      min = m;
      worst = s;
    }
  }
  return {
    windows: starts.length,
    successes,
    safemaxPct: Math.floor(min * 1e4) / 1e2,
    safemaxExactPct: min * 100,
    worstStart: worst,
  };
}
