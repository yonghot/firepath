import Link from 'next/link';
import { ArticleSection } from '@/components/common/article-section';
import { ChartFigure } from '@/components/common/chart-figure';
import { DataTable } from '@/components/common/data-table';
import { DEFAULT_INPUT } from '@/constants/fire-defaults';
import { SWR_BACKTEST, int, pct2 } from '@/lib/data/swr-backtest';
import { COAST_CHART_STOCKS, coastHistoryChart } from '@/lib/seo/charts';
import { OVER_INCOME } from '@/lib/seo/scenario-tables';
import type { FireStatisticsDataset } from '@/lib/seo/statistics';
import { formatCurrencyFull } from '@/lib/utils/format';

export const SCENARIO_HEADINGS = {
  swr: 'How much do you need at each withdrawal rate?',
  coast: 'How much do you need for Coast FIRE?',
  history: 'How often has money grown fast enough for Coast FIRE?',
  reach: 'At what age would you reach Regular FIRE?',
} as const;

const usd = formatCurrencyFull;
const percent = (fraction: number, digits = 0) => `${(fraction * 100).toFixed(digits)}%`;

interface ScenarioProps {
  dataset: FireStatisticsDataset;
}

/** The first answer of the page, shown as its lead. */
export function ScenarioAnswer({ dataset }: ScenarioProps) {
  const regular = (swr: number) => usd(dataset.swrTargets.find((r) => r.swr === swr)!.targets.regular);
  const [low] = dataset.swrTargets;
  return (
    <p>
      If you spend {usd(DEFAULT_INPUT.annualExpenses)} a year, Regular FIRE needs {regular(DEFAULT_INPUT.safeWithdrawalRate)} at{' '}
      {percent(DEFAULT_INPUT.safeWithdrawalRate)} and {regular(low.swr)} at {percent(low.swr)}. The Coast FIRE amount depends on how long the
      money has to grow.
    </p>
  );
}

export function TargetsByRate({ dataset }: ScenarioProps) {
  return (
    <ArticleSection id="swr-grid-heading" heading={SCENARIO_HEADINGS.swr}>
      <p>A lower rate needs a larger portfolio, because you take out a smaller share each year.</p>
      <DataTable
        caption="FIRE targets by withdrawal rate"
        headers={['Withdrawal rate', 'Barista', 'Lean', 'Regular', 'Fat']}
        rows={dataset.swrTargets.map(({ swr, targets }) => {
          const cells = [percent(swr, 2), usd(targets.barista), usd(targets.lean), usd(targets.regular), usd(targets.fat)];
          return swr === DEFAULT_INPUT.safeWithdrawalRate
            ? cells.map((cell, i) => (
                <span key={i} className="font-semibold">
                  {cell}
                </span>
              ))
            : cells;
        })}
      />
      <p>
        The <Link href="/safe-withdrawal-rate-backtest" className="underline underline-offset-4 hover:text-primary">Safe Withdrawal Rate Backtest</Link> shows how
        often each of these rates lasted 30 to 60 years in U.S. data.
      </p>
    </ArticleSection>
  );
}

export function CoastAmounts({ dataset }: ScenarioProps) {
  const grid = dataset.coastSeedGrid;
  const column = grid.columns.findIndex((c) => c.nominalReturn === DEFAULT_INPUT.expectedReturn);
  const longest = grid.rows.find((r) => r.startAge === DEFAULT_INPUT.currentAge)!;
  const [shortest] = grid.rows;
  return (
    <ArticleSection id="coast-grid-heading" heading={SCENARIO_HEADINGS.coast}>
      <p>
        At a {percent(grid.columns[column].nominalReturn)} return and {percent(grid.inflation)} inflation, {usd(longest.seeds[column])} grows into
        the {usd(grid.regularTarget)} Regular target in {longest.yearsToRetirement} years. With {shortest.yearsToRetirement} years left you need{' '}
        {usd(shortest.seeds[column])}.
      </p>
      <DataTable
        caption="Coast FIRE seed by years to retirement and nominal return"
        headers={['Years until you retire', ...grid.columns.map((c) => `${percent(c.nominalReturn)} return (${percent(c.realReturn, 2)} after inflation)`)]}
        rows={grid.rows.map((row) => [`${row.yearsToRetirement} years`, ...row.seeds.map(usd)])}
      />
      <p>
        Coast FIRE seed = Regular FIRE target ÷ (1 + return after inflation)^years. Count the years to your own retirement age: someone who is 40
        and plans to stop at 65 uses the 25-year row.
      </p>
    </ArticleSection>
  );
}

export function CoastHistory() {
  const { coast, span } = SWR_BACKTEST;
  const stocks = [...new Set(coast.rows.map((r) => r.stocksPct))];
  const at = (age: number, share: number) => coast.rows.find((r) => r.fromAge === age && r.stocksPct === share)!;
  const first = coast.fromAges[0];
  const last = coast.fromAges[coast.fromAges.length - 1];
  const long = at(first, COAST_CHART_STOCKS);
  const short = at(last, COAST_CHART_STOCKS);
  return (
    <ArticleSection id="coast-history-heading" heading={SCENARIO_HEADINGS.history}>
      <p>
        Often, if the money has decades to grow. Coast FIRE counts on {pct2(coast.realReturnPct)} a year after inflation. With{' '}
        {COAST_CHART_STOCKS}% stocks, money left alone for {long.years} years grew at least that fast from {pct2(long.reachedPct)} of start months
        since {span.firstDataMonth.slice(0, 4)}, and for {short.years} years from {pct2(short.reachedPct)}.
      </p>
      <ChartFigure chart={coastHistoryChart()} />
      <DataTable
        caption="How often a Coast FIRE amount reached its target by 65, by age and stock share"
        headers={['Age now', 'Years to grow', ...stocks.map((s) => `${s}% stocks`), `Worst result, ${COAST_CHART_STOCKS}% stocks`]}
        rows={coast.fromAges.map((age) => [
          String(age),
          String(at(age, stocks[0]).years),
          ...stocks.map((s) => pct2(at(age, s).reachedPct)),
          `${at(age, COAST_CHART_STOCKS).leastPctOfTarget.toFixed(1)}% of the target`,
        ])}
      />
      <p>
        The rest of the money is in 10-year Treasury bonds, and the mix is rebalanced monthly. Fees and taxes are left out. The start months overlap: the{' '}
        {int(long.windows)} periods of {long.years} years hold {long.nonOverlappingWindows} that share no month.
      </p>
    </ArticleSection>
  );
}

export function ReachAges({ dataset }: ScenarioProps) {
  const { annualIncome, rows, savingsRates } = dataset.regularReachGrid;
  const { annualExpenses, savingsRate, currentAge, currentNetWorth, expectedReturn, inflation, safeWithdrawalRate } = DEFAULT_INPUT;
  const at = rows.find((r) => r.annualExpenses === annualExpenses)!.reachAges[savingsRates.findIndex((r) => r === savingsRate)];
  return (
    <ArticleSection id="reach-grid-heading" heading={SCENARIO_HEADINGS.reach}>
      <p>
        At {at}, if you are {currentAge} now, earn {usd(annualIncome)} before tax, have {usd(currentNetWorth)} invested, spend{' '}
        {usd(annualExpenses)} a year and save {percent(savingsRate)} of your income at the end of each year. The return is{' '}
        {percent(expectedReturn)}, inflation {percent(inflation)} and the withdrawal rate {percent(safeWithdrawalRate)}. The table changes the
        spending and the savings rate.
      </p>
      <DataTable
        caption="Age at which the Regular FIRE target is reached, by yearly spending and savings rate"
        headers={['Yearly spending', ...savingsRates.map((r) => `${percent(r)} saved`)]}
        rows={rows.map((row) => [usd(row.annualExpenses), ...row.reachAges.map((age) => (age === OVER_INCOME ? '—' : String(age)))])}
      />
      <p>
        A dash marks a mix where saving and spending together come to over {usd(annualIncome)}. The table does not take tax out, so a mix that
        uses all or nearly all of the income, such as {usd(annualExpenses)} spent with {percent(1 - annualExpenses / annualIncome)} saved,
        could not be done in practice.
        {rows.some((r) => r.reachAges.includes('80+')) ? ' 80+ means the target is not reached by 80.' : ''}
      </p>
    </ArticleSection>
  );
}
