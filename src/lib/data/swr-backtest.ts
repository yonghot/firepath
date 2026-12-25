import raw from './swr-backtest.json';

export interface SuccessRow {
  variant: string;
  kind: 'success';
  horizonYears: number;
  stocksPct: number;
  ratePct: number;
  windows: number;
  successes: number;
  successPct: number;
}

export interface SafemaxRow {
  variant: string;
  kind: 'safemax';
  horizonYears: number;
  stocksPct: number;
  windows: number;
  nonOverlappingWindows: number;
  safemaxPct: number;
  safemaxExactPct: number;
  worstStart: string;
}

export interface BacktestVariant {
  id: string;
  frequency: 'monthly' | 'annual';
  firstReturn: string;
  lastReturn: string;
}

export interface BacktestSource {
  id: string;
  series: string;
  url: string;
  retrievedOn: string;
  method: string;
  sha256: string;
  coverage: string;
}

export interface StartYear {
  year: number;
  months: number;
}

export interface FailedStarts {
  horizonYears: number;
  stocksPct: number;
  failures: number;
  years: StartYear[];
}

export interface ShortestRun {
  stocksPct: number;
  unpaidWithdrawal: number;
  start: string;
}

export interface CoastHistoryRow {
  fromAge: number;
  years: number;
  stocksPct: number;
  windows: number;
  nonOverlappingWindows: number;
  reached: number;
  reachedPct: number;
  leastPctOfTarget: number;
  leastStart: string;
}

export interface BacktestDataset {
  generatedOn: string;
  span: { firstDataMonth: string; lastDataMonth: string; dataMonths: number };
  sources: BacktestSource[];
  checks: Record<string, unknown>;
  variants: BacktestVariant[];
  rows: (SuccessRow | SafemaxRow)[];
  fixedRate: { ratePct: number; failedStarts: FailedStarts[]; soonest: ShortestRun[] };
  highestRateByStart: { horizonYears: number; firstStart: string; series: { stocksPct: number; ratePct: number[] }[] };
  coast: { nominalReturn: number; inflation: number; retireAt: number; fromAges: number[]; realReturnPct: number; rows: CoastHistoryRow[] };
}

export const SWR_BACKTEST = raw as unknown as BacktestDataset;
export const MAIN_VARIANT = 'monthly_1871-2026';
export const SAME_WINDOW_VARIANTS = ['annual_1926-1995', 'monthly_1926-1995', 'annual_1926-1992', 'monthly_1926-1992'] as const;

export function variantRows<K extends 'success' | 'safemax'>(
  variant: string,
  kind: K,
  data: BacktestDataset = SWR_BACKTEST,
): (K extends 'success' ? SuccessRow : SafemaxRow)[] {
  return data.rows.filter((r) => r.variant === variant && r.kind === kind) as never;
}

const uniqueSorted = (values: number[], desc = false) => [...new Set(values)].sort((a, b) => (desc ? b - a : a - b));

export function horizonsOf(data: BacktestDataset = SWR_BACKTEST, variant = MAIN_VARIANT): number[] {
  return uniqueSorted(variantRows(variant, 'success', data).map((r) => r.horizonYears));
}
export function allocationsOf(data: BacktestDataset = SWR_BACKTEST, variant = MAIN_VARIANT): number[] {
  return uniqueSorted(variantRows(variant, 'success', data).map((r) => r.stocksPct), true);
}
export function ratesOf(data: BacktestDataset = SWR_BACKTEST, variant = MAIN_VARIANT): number[] {
  return uniqueSorted(variantRows(variant, 'success', data).map((r) => r.ratePct));
}

export function successCell(data: BacktestDataset, variant: string, horizon: number, stocks: number, rate: number): SuccessRow {
  const row = variantRows(variant, 'success', data).find((r) => r.horizonYears === horizon && r.stocksPct === stocks && r.ratePct === rate);
  if (!row) throw new Error(`swr backtest: no success cell ${variant} ${horizon}y ${stocks}% ${rate}`);
  return row;
}

export function safemaxCell(data: BacktestDataset, variant: string, horizon: number, stocks: number): SafemaxRow {
  const row = variantRows(variant, 'safemax', data).find((r) => r.horizonYears === horizon && r.stocksPct === stocks);
  if (!row) throw new Error(`swr backtest: no safemax cell ${variant} ${horizon}y ${stocks}%`);
  return row;
}

const monthNumber = (label: string): number => {
  const [y, m] = label.split('-').map(Number);
  return y * 12 + (m - 1);
};
const monthLabel = (n: number): string => `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, '0')}`;

export function startRange(data: BacktestDataset, variant: string, horizon: number): { first: string; last: string } {
  const v = data.variants.find((x) => x.id === variant);
  if (!v) throw new Error(`swr backtest: unknown variant ${variant}`);
  if (v.frequency === 'annual') return { first: v.firstReturn, last: String(Number(v.lastReturn) - horizon + 1) };
  return { first: v.firstReturn, last: monthLabel(monthNumber(v.lastReturn) - horizon * 12 + 1) };
}

export const pct2 = (n: number): string => `${n.toFixed(2)}%`;
export const int = (n: number): string => n.toLocaleString('en-US');
export const stocksLabel = (stocks: number): string => `${stocks}/${100 - stocks}`;

const listed = (xs: readonly (string | number)[]): string =>
  xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;

export function backtestTitle(data: BacktestDataset = SWR_BACKTEST): string {
  const h = horizonsOf(data);
  return `Safe Withdrawal Rate Backtest: ${data.fixedRate.ratePct}% Rule, ${h[0]} to ${h[h.length - 1]} Years`;
}

export function backtestDescription(data: BacktestDataset = SWR_BACKTEST): string {
  const rates = ratesOf(data);
  return `How often the ${data.fixedRate.ratePct}% rule and other rates from ${rates[0].toFixed(2)}% to ${rates[rates.length - 1].toFixed(2)}% lasted ${listed(horizonsOf(data))} years in U.S. data since ${data.span.firstDataMonth.slice(0, 4)}, by stock share, with a CSV.`;
}

export const monthName = (label: string): string =>
  label.length === 4
    ? label
    : new Date(`${label}-01T00:00:00Z`).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });

/** The page's answer in plain words, then the count behind it. */
export function backtestAnswer(data: BacktestDataset = SWR_BACKTEST): { answer: string; count: string } {
  const [horizon] = horizonsOf(data);
  const { ratePct } = data.fixedRate;
  const stocks = 50;
  const cell = successCell(data, MAIN_VARIANT, horizon, stocks, ratePct);
  const range = startRange(data, MAIN_VARIANT, horizon);
  return {
    answer: `In past U.S. data, spending ${ratePct}% of your starting savings a year, adjusted for inflation, lasted ${horizon} years about ${Math.round(cell.successPct)} times in 100.`,
    count: `That is ${int(cell.successes)} of ${int(cell.windows)} start months from ${monthName(range.first)} to ${monthName(range.last)} (${pct2(cell.successPct)}), with ${stocks}% in stocks and ${100 - stocks}% in Treasury bonds. The data run from ${monthName(data.span.firstDataMonth)} to ${monthName(data.span.lastDataMonth)}.`,
  };
}

export function backtestLead(data: BacktestDataset = SWR_BACKTEST): string {
  const horizon = horizonsOf(data)[0];
  const stocks = 50;
  const rate = 4;
  const cell = successCell(data, MAIN_VARIANT, horizon, stocks, rate);
  const range = startRange(data, MAIN_VARIANT, horizon);
  return `At a ${rate.toFixed(2)}% withdrawal rate over ${horizon} years with ${stocks}% stocks, ${int(cell.successes)} of ${int(cell.windows)} historical monthly start dates from ${range.first} to ${range.last} succeeded (${pct2(cell.successPct)}).`;
}

export interface YearSpan {
  first: number;
  last: number;
  months: number;
}

export function yearSpans(years: readonly StartYear[]): YearSpan[] {
  const spans: YearSpan[] = [];
  for (const { year, months } of years) {
    const open = spans[spans.length - 1];
    if (open && year === open.last + 1) {
      open.last = year;
      open.months += months;
    } else spans.push({ first: year, last: year, months });
  }
  return spans;
}

export const spanText = ({ first, last, months }: YearSpan): string =>
  `${first === last ? first : `${first} to ${last}`} (${months})`;

export function failedStarts(data: BacktestDataset, horizon: number, stocks: number): FailedStarts {
  const row = data.fixedRate.failedStarts.find((r) => r.horizonYears === horizon && r.stocksPct === stocks);
  if (!row) throw new Error(`swr backtest: no failed starts for ${horizon}y ${stocks}%`);
  return row;
}

export function shortestRun(data: BacktestDataset, stocks: number): ShortestRun {
  const row = data.fixedRate.soonest.find((r) => r.stocksPct === stocks);
  if (!row) throw new Error(`swr backtest: no shortest run for ${stocks}%`);
  return row;
}

const counted = (n: number, unit: string): string => `${n} ${unit}${n === 1 ? '' : 's'}`;

/** How long the withdrawals were paid in full: "16 years 6 months". */
export function paidFor(run: ShortestRun): string {
  const months = run.unpaidWithdrawal - 1;
  return [months >= 12 ? counted(Math.floor(months / 12), 'year') : '', months % 12 ? counted(months % 12, 'month') : '']
    .filter(Boolean)
    .join(' ');
}

export function longRetirementHeading(data: BacktestDataset = SWR_BACKTEST): string {
  return `Does the ${data.fixedRate.ratePct}% rule hold for a ${data.highestRateByStart.horizonYears}-year retirement?`;
}

export function longRetirementAnswer(data: BacktestDataset = SWR_BACKTEST): string {
  const { ratePct } = data.fixedRate;
  const { horizonYears, series } = data.highestRateByStart;
  const [a, b] = series.map(({ stocksPct }) => ({
    stocksPct,
    cell: successCell(data, MAIN_VARIANT, horizonYears, stocksPct, ratePct),
    highest: safemaxCell(data, MAIN_VARIANT, horizonYears, stocksPct).safemaxPct,
  }));
  const always = a.cell.successes === a.cell.windows && b.cell.successes === b.cell.windows;
  return (
    `${always ? 'Yes, from every start month tested.' : 'Not from every start month.'} With ${a.stocksPct}% stocks, a ${ratePct}% first-year withdrawal that then rises with inflation lasted ${horizonYears} years from ${int(a.cell.successes)} of ${int(a.cell.windows)} start months (${pct2(a.cell.successPct)}). ` +
    `With ${b.stocksPct}% stocks it lasted from ${int(b.cell.successes)} (${pct2(b.cell.successPct)}). ` +
    `The highest rate that lasted from all of them was ${pct2(a.highest)} with ${a.stocksPct}% stocks and ${pct2(b.highest)} with ${b.stocksPct}%.`
  );
}

/** Success of the fixed rate at one stock share over every horizon, for pages that link here. */
export function fixedRateByHorizon(stocks: number, data: BacktestDataset = SWR_BACKTEST): string {
  const { ratePct } = data.fixedRate;
  const cells = horizonsOf(data).map((h) => {
    const c = successCell(data, MAIN_VARIANT, h, stocks, ratePct);
    return `${h} years from ${pct2(c.successPct)}`;
  });
  return `With ${stocks}% stocks, a ${ratePct}% first-year withdrawal that then rises with inflation lasted ${listed(cells)} of start months since ${data.span.firstDataMonth.slice(0, 4)}`;
}

export const CSV_HEADER = [
  'variant',
  'withdrawal_frequency',
  'record_type',
  'horizon_years',
  'stocks_pct',
  'bonds_pct',
  'withdrawal_rate_pct',
  'start_windows',
  'successful_windows',
  'success_rate_pct',
  'safemax_pct',
  'non_overlapping_windows',
  'worst_start',
  'first_return_period',
  'last_return_period',
  'generated_on',
] as const;

export function backtestCsvRows(data: BacktestDataset = SWR_BACKTEST): string[][] {
  return data.rows.map((r) => {
    const v = data.variants.find((x) => x.id === r.variant)!;
    const common = [r.variant, v.frequency, r.kind === 'success' ? 'success_rate' : 'safemax', String(r.horizonYears), String(r.stocksPct), String(100 - r.stocksPct)];
    const tail = [v.firstReturn, v.lastReturn, data.generatedOn];
    return r.kind === 'success'
      ? [...common, String(r.ratePct), String(r.windows), String(r.successes), String(r.successPct), '', '', '', ...tail]
      : [...common, '', String(r.windows), '', '', String(r.safemaxPct), String(r.nonOverlappingWindows), r.worstStart, ...tail];
  });
}

export function backtestCsv(data: BacktestDataset = SWR_BACKTEST): string {
  return `${[CSV_HEADER.join(','), ...backtestCsvRows(data).map((row) => row.join(','))].join('\n')}\n`;
}

export function backtestCardDescription(data: BacktestDataset = SWR_BACKTEST): string {
  const h = horizonsOf(data);
  return `Historical success rates and highest withdrawal rates over ${h[0]} to ${h[h.length - 1]} years from U.S. data since ${data.span.firstDataMonth.slice(0, 4)}, with CSV download.`;
}

export function backtestSafemaxLine(data: BacktestDataset = SWR_BACKTEST): string {
  const h = horizonsOf(data);
  const a = safemaxCell(data, MAIN_VARIANT, h[0], 50);
  const b = safemaxCell(data, MAIN_VARIANT, h[h.length - 1], 50);
  return `In the FIREPath backtest of U.S. monthly data since ${data.span.firstDataMonth.slice(0, 4)}, the highest withdrawal rate with no failed start date at 50% stocks is ${pct2(a.safemaxPct)} over ${h[0]} years and ${pct2(b.safemaxPct)} over ${h[h.length - 1]} years.`;
}
