import Link from 'next/link';
import { formatCurrencyFull } from '@/lib/utils/format';
import { DEFAULT_INPUT } from '@/constants/fire-defaults';
import type { FireStatisticsDataset } from '@/lib/seo/statistics';

const TH = 'text-left font-semibold py-2 px-3 text-xs uppercase tracking-wide text-muted-foreground';
const TD = 'py-2 px-3 tabular-nums';
const WRAP = 'overflow-x-auto rounded-xl border bg-card';

export const SCENARIO_GRID_HEADINGS = {
  swr: 'Target amount by withdrawal rate',
  coast: 'Coast FIRE seed by years to retirement and return',
  reach: 'Regular FIRE reach age by expenses and savings rate',
} as const;

const pct = (fraction: number, digits: number) => `${(fraction * 100).toFixed(digits)}%`;

export function ScenarioGrids({ dataset, backtestLine }: { dataset: FireStatisticsDataset; backtestLine: string }) {
  const grid = dataset.coastSeedGrid;
  const reach = dataset.regularReachGrid;
  return (
    <>
      <section aria-labelledby="swr-grid-heading" className="space-y-3">
        <h2 id="swr-grid-heading" className="text-2xl font-bold">
          {SCENARIO_GRID_HEADINGS.swr}
        </h2>
        <p className="text-sm text-muted-foreground">
          Target = annual expenses x multiplier / withdrawal rate, at {formatCurrencyFull(DEFAULT_INPUT.annualExpenses)}/yr expenses. Coast FIRE is not
          an expense multiple and appears in the next table.
        </p>
        <div className={WRAP}>
          <table className="w-full text-sm border-collapse">
            <caption className="sr-only">Expense-multiple FIRE targets by withdrawal rate</caption>
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className={TH}>Withdrawal rate</th>
                <th scope="col" className={TH}>Barista</th>
                <th scope="col" className={TH}>Lean</th>
                <th scope="col" className={TH}>Regular</th>
                <th scope="col" className={TH}>Fat</th>
              </tr>
            </thead>
            <tbody>
              {dataset.swrTargets.map((row) => (
                <tr key={row.swr} className="border-b border-border/60">
                  <th scope="row" className="text-left font-medium py-2 px-3 tabular-nums">{pct(row.swr, 2)}</th>
                  <td className={TD}>{formatCurrencyFull(row.targets.barista)}</td>
                  <td className={TD}>{formatCurrencyFull(row.targets.lean)}</td>
                  <td className={TD}>{formatCurrencyFull(row.targets.regular)}</td>
                  <td className={TD}>{formatCurrencyFull(row.targets.fat)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="coast-grid-heading" className="space-y-3">
        <h2 id="coast-grid-heading" className="text-2xl font-bold">
          {SCENARIO_GRID_HEADINGS.coast}
        </h2>
        <p className="text-sm text-muted-foreground">
          Seed = Regular FIRE target ({formatCurrencyFull(grid.regularTarget)}) / (1 + real return)^years. Real return = (1 + nominal return) / (1 + inflation) - 1, with
          inflation at {pct(grid.inflation, 1)} and retirement at age {grid.retirementAge}.
        </p>
        <div className={WRAP}>
          <table className="w-full text-sm border-collapse">
            <caption className="sr-only">Coast FIRE seed by years to retirement and nominal return</caption>
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className={TH}>Years to retirement</th>
                {grid.columns.map((c) => (
                  <th key={c.nominalReturn} scope="col" className={TH}>
                    {pct(c.nominalReturn, 0)} nominal ({pct(c.realReturn, 3)} real)
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {grid.rows.map((row) => (
                <tr key={row.yearsToRetirement} className="border-b border-border/60">
                  <th scope="row" className="text-left font-medium py-2 px-3 tabular-nums">
                    {row.yearsToRetirement} years (age {row.startAge})
                  </th>
                  {row.seeds.map((seed, i) => (
                    <td key={grid.columns[i].nominalReturn} className={TD}>{formatCurrencyFull(seed)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="reach-grid-heading" className="space-y-3">
        <h2 id="reach-grid-heading" className="text-2xl font-bold">
          {SCENARIO_GRID_HEADINGS.reach}
        </h2>
        <p className="text-sm text-muted-foreground">
          First age at which projected net worth reaches the Regular FIRE target, at {formatCurrencyFull(reach.annualIncome)}/yr income and the other
          default inputs. 80+ means the target is not reached through age 80; a cell showing 80 means it is reached at age 80.
        </p>
        <div className={WRAP}>
          <table className="w-full text-sm border-collapse">
            <caption className="sr-only">Regular FIRE reach age by annual expenses and savings rate</caption>
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className={TH}>Annual expenses</th>
                {reach.savingsRates.map((r) => (
                  <th key={r} scope="col" className={TH}>{pct(r, 0)} saved</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {reach.rows.map((row) => (
                <tr key={row.annualExpenses} className="border-b border-border/60">
                  <th scope="row" className="text-left font-medium py-2 px-3 tabular-nums">{formatCurrencyFull(row.annualExpenses)}</th>
                  {row.reachAges.map((age, i) => (
                    <td key={reach.savingsRates[i]} className={TD}>{age ?? '80+'}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="backtest-link-heading" className="space-y-2">
        <h2 id="backtest-link-heading" className="text-2xl font-bold">
          Historical withdrawal-rate data
        </h2>
        <p className="text-sm">{backtestLine}</p>
        <p className="text-sm">
          <Link href="/safe-withdrawal-rate-backtest" className="underline underline-offset-2">
            Safe Withdrawal Rate Backtest: success rates, method and CSV
          </Link>
        </p>
      </section>
    </>
  );
}
