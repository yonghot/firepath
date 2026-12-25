// Run locally, never at build time: node scripts/swr-backtest-build.mjs <ie_data.xls> <Fed H.15 "Monthly Averages" csv> <BLS CUUR0000SA0 csv> <xlsx module dir> <out.json>
// The Shiller workbook is read from disk and not committed (redistribution terms unconfirmed, ledger row shiller-redistribution-terms).
import fs from 'node:fs';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { buildRealReturns, toAnnualReturns, runGrid, bondFactor, firstUnpaidWithdrawal, maxSustainableRate, untouchedGrowth } from '../src/lib/data/swr-backtest-engine.ts';

const [xlsPath, gsPath, cpiPath, xlsxDir, outPath] = process.argv.slice(2);
const XLSX = createRequire(import.meta.url)(xlsxDir);
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const GENERATED_ON = '2026-12-25';
const FED_10_YEAR = 'RIFLGFCY10_N.M';

const sheet = XLSX.utils.sheet_to_json(XLSX.readFile(xlsPath).Sheets['Data'], { header: 1, raw: true });
const rows = [];
const shiller = [];
for (const r of sheet) {
  if (typeof r[0] !== 'number' || typeof r[1] !== 'number') continue;
  const y = Math.floor(r[0] + 1e-9);
  const m = Math.round((r[0] - y) * 100);
  if (typeof r[2] !== 'number' || typeof r[4] !== 'number' || typeof r[6] !== 'number') break;
  rows.push({ y, m, price: r[1], dividend: r[2], cpi: r[4], gs10: r[6] });
  shiller.push({ bond: typeof r[17] === 'number' ? r[17] : null, realTrPrice: typeof r[9] === 'number' ? r[9] : null });
}
const N = rows.length;
const monthly = buildRealReturns(rows);
const annual = toAnnualReturns(rows, monthly);
const idx = (y, m) => (y - rows[0].y) * 12 + (m - rows[0].m);
const mLabel = (i) => `${rows[i].y}-${String(rows[i].m).padStart(2, '0')}`;
const yi = (y) => annual.years.indexOf(y);

const checks = {};
let coverage;
{
  let maxd = 0;
  // Shiller's bond column in row t holds the return from month t to month t + 1.
  for (let t = 1; t < N; t++) if (shiller[t - 1].bond != null) { maxd = Math.max(maxd, Math.abs(bondFactor(rows[t - 1].gs10 / 100, rows[t].gs10 / 100) - shiller[t - 1].bond)); }
  const a = idx(1925, 12);
  const b = idx(1995, 12);
  let mine = 1;
  for (let t = a + 1; t <= b; t++) mine *= 1 + monthly.stock[t];
  checks.stockRealTotalReturnGrowth1925_12To1995_12 = { computed: mine, shillerColumn: shiller[b].realTrPrice / shiller[a].realTrPrice };
  checks.bondMonthlyFactorMaxAbsDiffVsShillerColumn = maxd;
  const rd = (p, name) => {
    const lines = fs.readFileSync(p, 'utf8').trim().split(/\r?\n/).map((l) => l.replaceAll('"', '').split(','));
    const col = lines.find((x) => x.includes(name)).indexOf(name);
    return new Map(lines.filter((x) => /^\d{4}-\d{2}/.test(x[0]) && x[col] !== '' && Number.isFinite(+x[col])).map((x) => [x[0].slice(0, 7), +x[col]]));
  };
  const gs = rd(gsPath, FED_10_YEAR);
  const cp = rd(cpiPath, 'CUUR0000SA0');
  coverage = [gs, cp].map((m) => `${[...m.keys()][0]} to ${[...m.keys()].at(-1)}`);
  let mg = 0, ng = 0, mc = 0, nc = 0, mcMonth = '';
  for (const d of rows) {
    const k = `${d.y}-${String(d.m).padStart(2, '0')}`;
    if (gs.has(k)) { mg = Math.max(mg, Math.abs(gs.get(k) - d.gs10)); ng++; }
    if (cp.has(k)) { const diff = Math.abs(cp.get(k) / d.cpi - 1); if (diff > mc) { mc = diff; mcMonth = k; } nc++; }
  }
  checks.tenYearVsFed = { months: ng, maxAbsDiffPctPoints: mg };
  checks.cpiVsBls = { months: nc, maxRelDiff: mc, maxRelDiffMonth: mcMonth };
}

const rates = [];
for (let r = 3; r <= 5.0001; r += 0.25) rates.push(+r.toFixed(2));
const HORIZONS = [30, 40, 50, 60];
const ALLOCS = [100, 75, 50, 25];

const variants = [];
const out = [];
function emit(id, frequency, returns, ppy, lo, hi, firstLabel, lastLabel, label, horizons, allocs, rs, withSuccess) {
  variants.push({ id, frequency, firstReturn: firstLabel, lastReturn: lastLabel });
  for (const H of horizons) for (const a of allocs) {
    const g = runGrid(returns, ppy, lo, hi, H, a / 100, rs);
    if (withSuccess) {
      rs.forEach((r, i) => out.push({ variant: id, kind: 'success', horizonYears: H, stocksPct: a, ratePct: r, windows: g.windows, successes: g.successes[i], successPct: +((100 * g.successes[i]) / g.windows).toFixed(2) }));
    }
    out.push({ variant: id, kind: 'safemax', horizonYears: H, stocksPct: a, windows: g.windows, nonOverlappingWindows: Math.floor((hi - lo + 1) / (H * ppy)), safemaxPct: g.safemaxPct, safemaxExactPct: +g.safemaxExactPct.toFixed(4), worstStart: label(g.worstStart) });
  }
}
const aLabel = (s) => String(annual.years[s]);
emit('monthly_1871-2026', 'monthly', monthly, 12, 1, N - 1, mLabel(1), mLabel(N - 1), mLabel, HORIZONS, ALLOCS, rates, true);
emit('annual_1926-1992', 'annual', annual, 1, yi(1926), yi(1992), '1926', '1992', aLabel, [30], [100, 75, 60, 50, 25], [4], true);
emit('annual_1926-1995', 'annual', annual, 1, yi(1926), yi(1995), '1926', '1995', aLabel, [30], ALLOCS, [3, 4, 5], true);
emit('monthly_1926-1992', 'monthly', monthly, 12, idx(1926, 1), idx(1992, 12), '1926-01', '1992-12', mLabel, [30], [100, 75, 60, 50, 25], [4], true);
emit('monthly_1926-1995', 'monthly', monthly, 12, idx(1926, 1), idx(1995, 12), '1926-01', '1995-12', mLabel, [30], ALLOCS, [3, 4, 5], true);

const FIXED_RATE = 4;
const DETAIL_HORIZONS = [30, 40];
const BY_START = { horizonYears: 40, stocks: [75, 50] };
const LAST = N - 1;
const startsOf = (years) => Array.from({ length: LAST - years * 12 + 1 }, (_, i) => i + 1);
const failedStarts = [];
const soonest = [];
for (const a of ALLOCS) {
  for (const H of DETAIL_HORIZONS) {
    const failed = startsOf(H).filter((s) => firstUnpaidWithdrawal(monthly, s, H * 12, 12, a / 100, FIXED_RATE) !== null);
    const byYear = new Map();
    for (const s of failed) byYear.set(rows[s].y, (byYear.get(rows[s].y) ?? 0) + 1);
    failedStarts.push({ horizonYears: H, stocksPct: a, failures: failed.length, years: [...byYear].map(([year, months]) => ({ year, months })) });
  }
  let best = null;
  for (let s = 1; s <= LAST; s++) {
    const paid = firstUnpaidWithdrawal(monthly, s, LAST - s + 1, 12, a / 100, FIXED_RATE);
    if (paid !== null && (best === null || paid < best.unpaidWithdrawal)) best = { unpaidWithdrawal: paid, start: mLabel(s) };
  }
  soonest.push({ stocksPct: a, ...best });
}

const byStart = {
  horizonYears: BY_START.horizonYears,
  firstStart: mLabel(1),
  series: BY_START.stocks.map((a) => ({
    stocksPct: a,
    ratePct: startsOf(BY_START.horizonYears).map((s) => Math.floor(maxSustainableRate(monthly, s, BY_START.horizonYears * 12, 12, a / 100) * 1e4) / 1e2),
  })),
};

const COAST = { nominalReturn: 0.07, inflation: 0.03, retireAt: 65, fromAges: [30, 35, 40, 45, 50, 55] };
const realReturn = (1 + COAST.nominalReturn) / (1 + COAST.inflation) - 1;
const coastRows = [];
for (const from of COAST.fromAges) {
  const years = COAST.retireAt - from;
  const needed = Math.pow(1 + realReturn, years);
  for (const a of [100, 75, 50]) {
    const starts = startsOf(years);
    const growth = starts.map((s) => untouchedGrowth(monthly, s, years * 12, a / 100));
    const reached = growth.filter((g) => g >= needed).length;
    const least = growth.reduce((m, g, i) => (g < growth[m] ? i : m), 0);
    coastRows.push({
      fromAge: from,
      years,
      stocksPct: a,
      windows: starts.length,
      nonOverlappingWindows: Math.floor(LAST / (years * 12)),
      reached,
      reachedPct: +((100 * reached) / starts.length).toFixed(2),
      leastPctOfTarget: +((100 * growth[least]) / needed).toFixed(1),
      leastStart: mLabel(starts[least]),
    });
  }
}

const src = (id, series, url, retrievedOn, method, p, coverage) => ({ id, series, url, retrievedOn, method, sha256: sha(p), coverage });
const data = {
  generatedOn: GENERATED_ON,
  span: { firstDataMonth: `${rows[0].y}-${String(rows[0].m).padStart(2, '0')}`, lastDataMonth: mLabel(N - 1), dataMonths: N },
  sources: [
    src('shiller-ie-data', 'Robert J. Shiller, U.S. stock market data (ie_data.xls): S&P Composite price, dividend, CPI, 10-year rate', 'https://shillerdata.com/', '2026-11-22', 'read-xls', xlsPath, `${rows[0].y}-01 to ${mLabel(N - 1)} (rows with price, dividend, CPI and rate present)`),
    src('fed-h15-crosscheck', 'Federal Reserve H.15, market yield on 10-year Treasury securities at constant maturity, monthly (cross-check only)', 'https://www.federalreserve.gov/releases/h15/', '2026-12-25', 'read-csv', gsPath, coverage[0]),
    src('bls-cpi-u-crosscheck', 'BLS CPI-U, all items, not seasonally adjusted, series CUUR0000SA0 (cross-check only)', 'https://data.bls.gov/timeseries/CUUR0000SA0', '2026-12-25', 'read-text', cpiPath, coverage[1]),
  ],
  checks,
  variants,
  rows: out,
  fixedRate: { ratePct: FIXED_RATE, failedStarts, soonest },
  highestRateByStart: byStart,
  coast: { ...COAST, realReturnPct: +(100 * realReturn).toFixed(4), rows: coastRows },
};
const inline = (text) => text.replace(/\[[\s\d.,]+\]/g, (list) => list.replace(/\s+/g, '')).replace(/\{\s+"year": (\d+),\s+"months": (\d+)\s+\}/g, '{ "year": $1, "months": $2 }');
fs.writeFileSync(outPath, inline(JSON.stringify(data, null, 1)) + '\n');
console.log('ok', N, out.length);
