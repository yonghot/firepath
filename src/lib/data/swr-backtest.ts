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

export interface BacktestDataset {
  generatedOn: string;
  span: { firstDataMonth: string; lastDataMonth: string; dataMonths: number };
  sources: BacktestSource[];
  checks: Record<string, unknown>;
  variants: BacktestVariant[];
  rows: (SuccessRow | SafemaxRow)[];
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

export function backtestTitle(data: BacktestDataset = SWR_BACKTEST): string {
  return `Safe Withdrawal Rate Backtest: U.S. Data From ${data.span.firstDataMonth.slice(0, 4)}`;
}

export function backtestDescription(data: BacktestDataset = SWR_BACKTEST): string {
  const rates = ratesOf(data);
  const h = horizonsOf(data);
  const a = allocationsOf(data);
  const list = (xs: number[]) => `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;
  return `Historical success rates for withdrawal rates of ${rates[0].toFixed(2)}% to ${rates[rates.length - 1].toFixed(2)}% over ${list(h)} years at ${list(a)}% stocks, from U.S. monthly data ${data.span.firstDataMonth.slice(0, 4)} to ${data.span.lastDataMonth.slice(0, 4)}, with CSV download.`;
}

export function backtestLead(data: BacktestDataset = SWR_BACKTEST): string {
  const horizon = horizonsOf(data)[0];
  const stocks = 50;
  const rate = 4;
  const cell = successCell(data, MAIN_VARIANT, horizon, stocks, rate);
  const range = startRange(data, MAIN_VARIANT, horizon);
  return `At a ${rate.toFixed(2)}% withdrawal rate over ${horizon} years with ${stocks}% stocks, ${int(cell.successes)} of ${int(cell.windows)} historical monthly start dates from ${range.first} to ${range.last} succeeded (${pct2(cell.successPct)}).`;
}

export const CSV_HEADER = [
  'variant',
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
  'first_return_month',
  'last_return_month',
  'generated_on',
] as const;

export function backtestCsvRows(data: BacktestDataset = SWR_BACKTEST): string[][] {
  return data.rows.map((r) => {
    const v = data.variants.find((x) => x.id === r.variant)!;
    const common = [r.variant, r.kind === 'success' ? 'success_rate' : 'safemax', String(r.horizonYears), String(r.stocksPct), String(100 - r.stocksPct)];
    const tail = [v.firstReturn, v.lastReturn, data.generatedOn];
    return r.kind === 'success'
      ? [...common, String(r.ratePct), String(r.windows), String(r.successes), String(r.successPct), '', '', '', ...tail]
      : [...common, '', String(r.windows), '', '', String(r.safemaxPct), String(r.nonOverlappingWindows), r.worstStart, ...tail];
  });
}

export function backtestCsv(data: BacktestDataset = SWR_BACKTEST): string {
  return `${[CSV_HEADER.join(','), ...backtestCsvRows(data).map((row) => row.join(','))].join('\n')}\n`;
}

export function backtestFacts(data: BacktestDataset = SWR_BACKTEST): string[] {
  const horizons = horizonsOf(data);
  const allocations = allocationsOf(data);
  const rates = ratesOf(data);
  const short = horizons[0];
  const long = horizons[horizons.length - 1];
  const balanced = safemaxCell(data, MAIN_VARIANT, short, 50);
  const longBalanced = safemaxCell(data, MAIN_VARIANT, long, 50);
  const cells = variantRows(MAIN_VARIANT, 'success', data).length;
  return [
    `${cells} success-rate cells: ${horizons.length} horizons (${horizons.join('/')} years) x ${allocations.length} stock shares (${allocations.join('/')}%) x ${rates.length} withdrawal rates (${rates[0].toFixed(2)}% to ${rates[rates.length - 1].toFixed(2)}%)`,
    `Highest withdrawal rate with no failed start date at 50% stocks: ${pct2(balanced.safemaxPct)} over ${short} years, ${pct2(longBalanced.safemaxPct)} over ${long} years`,
    `${int(balanced.windows)} monthly start dates tested for ${short} years and ${int(longBalanced.windows)} for ${long} years, which hold ${balanced.nonOverlappingWindows} and ${longBalanced.nonOverlappingWindows} non-overlapping windows`,
    `Computed from U.S. monthly data ${data.span.firstDataMonth} to ${data.span.lastDataMonth} (Shiller, cross-checked against FRED), downloadable as CSV`,
  ];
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
