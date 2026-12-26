import { FIRE_LABELS } from '@/constants/fire-colors';
import { DEFAULT_INPUT } from '@/constants/fire-defaults';
import { MAIN_VARIANT, SWR_BACKTEST, int, pct2, safemaxCell, startRange } from '@/lib/data/swr-backtest';
import { calculateFIRE } from '@/lib/engine/fire-calculator';
import { HEALTHCARE_EXAMPLE } from '@/lib/engine/healthcare-bridge';
import { bridgeScenarios } from '@/lib/seo/healthcare-facts';
import { yearsBySavingsRate } from '@/lib/seo/scenario-tables';
import { formatCurrencyFull } from '@/lib/utils/format';

export const CHART_SIZE = { width: 1200, height: 630 } as const;

export interface ChartBar {
  label: string;
  value: number;
  text: string;
  /** Drawn in gray: not comparable with the other bars. */
  aside?: boolean;
}

export interface Chart {
  file: string;
  title: string;
  subtitle: string;
  /** One sentence with what the chart shows and its figures. */
  alt: string;
  caption: string;
  /** Left footer inside the image. */
  source: string;
  unit: 'usd' | 'pct' | 'years';
  body:
    | { kind: 'bars'; bars: ChartBar[] }
    | {
        kind: 'lines';
        /** Year, with the month as a fraction, of the first value; one value per month. */
        from: number;
        lines: readonly { name: string; values: readonly number[] }[];
        reference: { value: number; label: string };
        axis: string;
      };
}

export const chartPath = (chart: Pick<Chart, 'file'>): string => `/charts/${chart.file}`;

export const chartImage = (chart: Chart) => ({ url: chartPath(chart), ...CHART_SIZE, alt: chart.alt });

const listed = (xs: readonly string[]): string => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const monthName = (label: string): string => {
  const [year, month] = label.split('-').map(Number);
  return `${MONTHS[month - 1]} ${year}`;
};

export function longRetirementChart(): Chart {
  const { horizonYears, firstStart, series } = SWR_BACKTEST.highestRateByStart;
  const range = startRange(SWR_BACKTEST, MAIN_VARIANT, horizonYears);
  const rule = SWR_BACKTEST.fixedRate.ratePct;
  const [year, month] = firstStart.split('-').map(Number);
  const lowest = series.map(({ stocksPct }) => {
    const cell = safemaxCell(SWR_BACKTEST, MAIN_VARIANT, horizonYears, stocksPct);
    return `${pct2(cell.safemaxPct)} with ${stocksPct}% stocks (${monthName(cell.worstStart)})`;
  });
  return {
    file: `${rule}-percent-rule-${horizonYears}-year-retirement-backtest.png`,
    title: `Highest withdrawal rate that lasted ${horizonYears} years`,
    subtitle: `By the month retirement began, ${range.first.slice(0, 4)} to ${range.last.slice(0, 4)}`,
    alt: `Line chart of the highest first-year withdrawal rate that lasted ${horizonYears} years for each retirement start month from ${monthName(range.first)} to ${monthName(range.last)}. The lowest points are ${listed(lowest)}. A dashed line marks ${rule}%.`,
    caption: `Highest first-year withdrawal rate that lasted ${horizonYears} years, by start month. Withdrawals rise with inflation; the rest of the money is in 10-year Treasury bonds. FIREPath backtest of ${int(series[0].ratePct.length)} start months, data through ${monthName(SWR_BACKTEST.span.lastDataMonth)}.`,
    source: 'FIREPath backtest of Shiller data',
    unit: 'pct',
    body: {
      kind: 'lines',
      from: year + (month - 1) / 12,
      lines: series.map(({ stocksPct, ratePct }) => ({ name: `${stocksPct}% stocks, ${100 - stocksPct}% bonds`, values: ratePct })),
      reference: { value: rule, label: `${rule}%` },
      axis: 'Year retirement began',
    },
  };
}

export function fireTypesChart(): Chart {
  const { results } = calculateFIRE(DEFAULT_INPUT);
  const order = ['barista', 'lean', 'regular', 'fat'] as const;
  const spending = `${formatCurrencyFull(DEFAULT_INPUT.annualExpenses)} a year of spending and a ${DEFAULT_INPUT.safeWithdrawalRate * 100}% withdrawal rate`;
  const coast = `Coast FIRE (needed today at age ${DEFAULT_INPUT.currentAge})`;
  const amount = (type: keyof typeof results) => formatCurrencyFull(results[type].targetAmount);
  return {
    file: 'fire-types-target-amounts.png',
    title: `Fat FIRE needs ${results.fat.targetAmount / results.lean.targetAmount} times as much as Lean FIRE`,
    subtitle: `At ${spending}`,
    alt: `Bar chart of the target for each FIRE type at ${spending}: ${listed(order.map((t) => `${FIRE_LABELS[t]} ${amount(t)}`))}. Coast FIRE needs ${amount('coast')} today at age ${DEFAULT_INPUT.currentAge}, which grows to the Regular FIRE target by ${DEFAULT_INPUT.retirementAge}.`,
    caption: `Targets at ${spending}. The Coast FIRE bar is what a ${DEFAULT_INPUT.currentAge}-year-old needs today to reach the Regular FIRE target by ${DEFAULT_INPUT.retirementAge} with no further saving.`,
    source: 'FIREPath calculator, default inputs',
    unit: 'usd',
    body: {
      kind: 'bars',
      bars: [
        ...order.map((t) => ({ label: FIRE_LABELS[t], value: results[t].targetAmount, text: amount(t) })),
        { label: coast, value: results.coast.targetAmount, text: amount('coast'), aside: true },
      ],
    },
  };
}

export function insuranceChart(): Chart {
  const rows = bridgeScenarios();
  const example = rows.find((r) => r.retirementAge === HEALTHCARE_EXAMPLE.retirementAge)!;
  const plan = `a plan that costs ${formatCurrencyFull(HEALTHCARE_EXAMPLE.annualPremium)} a year at ${HEALTHCARE_EXAMPLE.retirementAge}`;
  const growth = `${HEALTHCARE_EXAMPLE.annualGrowthRate * 100}%`;
  return {
    file: 'health-insurance-cost-before-medicare-by-retirement-age.png',
    title: `Retiring at ${example.retirementAge} costs ${formatCurrencyFull(example.total)} in premiums before Medicare`,
    subtitle: `Total from retirement to 65, for ${plan}`,
    alt: `Bar chart of total health insurance premiums from retirement to age 65 for ${plan}: ${listed(rows.map((r) => `${formatCurrencyFull(r.total)} when retiring at ${r.retirementAge}`))}.`,
    caption: `Total premiums from retirement to 65 for ${plan}, before any Marketplace savings. Prices rise with age, as in the federal price-by-age table, and by an assumed ${growth} a year.`,
    source: 'FIREPath estimate, federal price-by-age table (CMS)',
    unit: 'usd',
    body: {
      kind: 'bars',
      bars: rows.map((r) => ({ label: `Retire at ${r.retirementAge}`, value: r.total, text: formatCurrencyFull(r.total) })),
    },
  };
}

export const COAST_CHART_STOCKS = 75;

export function coastHistoryChart(): Chart {
  const { coast } = SWR_BACKTEST;
  const rows = coast.rows.filter((r) => r.stocksPct === COAST_CHART_STOCKS);
  const goal = `a Coast FIRE amount reached the Regular FIRE target by ${coast.retireAt}`;
  return {
    file: 'coast-fire-seed-historical-success.png',
    title: `From age ${rows[0].fromAge}, Coast FIRE reached its target ${Math.round(rows[0].reachedPct)}% of the time`,
    subtitle: `Share of start months since 1871, ${COAST_CHART_STOCKS}% stocks and ${100 - COAST_CHART_STOCKS}% Treasury bonds`,
    alt: `Bar chart of how often ${goal} in U.S. data since 1871 with ${COAST_CHART_STOCKS}% stocks: ${listed(rows.map((r) => `${pct2(r.reachedPct)} of start months from age ${r.fromAge}`))}.`,
    caption: `Share of start months in which ${goal}, with ${COAST_CHART_STOCKS}% stocks and no further saving. The amount assumes a ${pct2(coast.realReturnPct)} yearly return after inflation. FIREPath backtest.`,
    source: 'FIREPath backtest of Shiller data',
    unit: 'pct',
    body: {
      kind: 'bars',
      bars: rows.map((r) => ({ label: `From age ${r.fromAge} (${r.years} years)`, value: r.reachedPct, text: pct2(r.reachedPct) })),
    },
  };
}

const share = (rate: number): string => `${Math.round(rate * 100)}%`;

export function savingsRateChart(): Chart {
  const rows = yearsBySavingsRate();
  const yearsAt = (rate: number) => rows.find((r) => r.savingsRate === rate)!.years;
  const terms = `a ${share(DEFAULT_INPUT.expectedReturn)} yearly return, ${share(DEFAULT_INPUT.inflation)} inflation and a ${share(DEFAULT_INPUT.safeWithdrawalRate)} withdrawal rate`;
  return {
    file: 'years-to-fire-by-savings-rate.png',
    title: `Saving 50% instead of 20% reaches FIRE ${yearsAt(0.2) - yearsAt(0.5)} years sooner`,
    subtitle: 'Starting from zero, spending all take-home pay that is not saved',
    alt: `Bar chart of the years needed to reach Regular FIRE from zero savings, spending the take-home pay that is not saved: ${listed(rows.map((r) => `${r.years} years when saving ${share(r.savingsRate)} of take-home pay`))}.`,
    caption: `Years to the Regular FIRE target starting from zero, when all take-home pay that is not saved is spent. The answer is the same at any income. Assumes ${terms}.`,
    source: `FIREPath calculator, ${share(DEFAULT_INPUT.expectedReturn)} return, ${share(DEFAULT_INPUT.inflation)} inflation`,
    unit: 'years',
    body: { kind: 'bars', bars: rows.map((r) => ({ label: `Saving ${share(r.savingsRate)}`, value: r.years, text: `${r.years} years` })) },
  };
}

export const allCharts = (): Map<string, Chart> =>
  new Map([longRetirementChart(), fireTypesChart(), insuranceChart(), coastHistoryChart(), savingsRateChart()].map((c) => [c.file, c]));

export function axisTicks(max: number, steps: readonly number[] = [1, 2, 2.5, 5, 10]): number[] {
  const rough = max / 4;
  const unit = 10 ** Math.floor(Math.log10(rough));
  const step = steps.map((m) => m * unit).find((s) => s >= rough)!;
  const ticks = [0];
  while (ticks[ticks.length - 1] < max) ticks.push(ticks.length * step);
  return ticks;
}
