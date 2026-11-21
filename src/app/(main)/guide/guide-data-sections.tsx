import Link from 'next/link';
import { DEFAULT_INPUT } from '@/constants/fire-defaults';
import { formatCurrencyFull, formatIsoDate } from '@/lib/utils/format';
import {
  GUIDE_COAST_AGES,
  ageText,
  changeText,
  decisionCriteria,
  guideCoastThresholds,
  guideSafemaxTable,
  guideSources,
  stepSensitivity,
  stocksLabel,
  workedCalculations,
  type StepSensitivityCell,
} from '@/lib/seo/guide-data';

const TH = 'text-left font-semibold py-2 px-3 text-xs uppercase tracking-wide text-muted-foreground';
const TD = 'py-2 px-3 tabular-nums align-top';
const WRAP = 'overflow-x-auto rounded-xl border bg-card';

const sensitivityText = (c: StepSensitivityCell): string =>
  `${c.valueText}: age ${ageText(c.reachAge)} (${changeText(c.changeYears)})`;

export function GuideDataSections() {
  const criteria = decisionCriteria();
  const coast = guideCoastThresholds();
  const sensitivity = stepSensitivity();
  const worked = workedCalculations();
  const safemax = guideSafemaxTable();
  const sources = guideSources();
  const { currentAge, retirementAge } = DEFAULT_INPUT;

  return (
    <div className="mt-12 space-y-10">
      <section aria-labelledby="criteria-heading" className="space-y-3">
        <h2 id="criteria-heading" className="text-2xl font-bold">
          Decision criteria at the default inputs
        </h2>
        <p className="text-sm text-muted-foreground">
          Defaults: age {currentAge}, retire at {retirementAge}, {formatCurrencyFull(DEFAULT_INPUT.annualExpenses)}/yr expenses,{' '}
          {formatCurrencyFull(DEFAULT_INPUT.annualIncome)}/yr income, {(DEFAULT_INPUT.savingsRate * 100).toFixed(0)}% savings rate,{' '}
          {formatCurrencyFull(DEFAULT_INPUT.currentNetWorth)} net worth, {(DEFAULT_INPUT.expectedReturn * 100).toFixed(0)}% nominal return,{' '}
          {(DEFAULT_INPUT.inflation * 100).toFixed(0)}% inflation. Reach age is the first age at which projected net worth meets the condition.
        </p>
        <div className={WRAP}>
          <table className="w-full text-sm border-collapse">
            <caption className="sr-only">What has to be true for each FIRE type at default inputs</caption>
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className={TH}>FIRE type</th>
                <th scope="col" className={TH}>Condition</th>
                <th scope="col" className={TH}>Amount</th>
                <th scope="col" className={TH}>Reach age</th>
              </tr>
            </thead>
            <tbody>
              {criteria.map((row) => (
                <tr key={row.type} className="border-b border-border/60">
                  <th scope="row" className="text-left font-medium py-2 px-3 align-top">{row.label}</th>
                  <td className="py-2 px-3 align-top">{row.condition}</td>
                  <td className={TD}>
                    {row.targetLabel}: {formatCurrencyFull(row.target)}
                  </td>
                  <td className={TD}>{ageText(row.reachAge)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h3 className="text-lg font-semibold pt-2">Coast-ready threshold by age</h3>
        <div className={WRAP}>
          <table className="w-full text-sm border-collapse">
            <caption className="sr-only">Coast FIRE threshold by age at default inputs</caption>
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className={TH}>Age</th>
                <th scope="col" className={TH}>Threshold</th>
                <th scope="col" className={TH}>Share of Regular target</th>
              </tr>
            </thead>
            <tbody>
              {coast.map((row) => (
                <tr key={row.age} className="border-b border-border/60">
                  <th scope="row" className="text-left font-medium py-2 px-3 tabular-nums">Age {row.age}</th>
                  <td className={TD}>{formatCurrencyFull(row.threshold)}</td>
                  <td className={TD}>{row.shareOfRegular.toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="sensitivity-heading" className="space-y-3">
        <h2 id="sensitivity-heading" className="text-2xl font-bold">
          Regular FIRE reach age, one input changed at a time
        </h2>
        <p className="text-sm text-muted-foreground">
          Each row changes one input by one step and holds the other inputs at their defaults. Cells show the input value, the Regular FIRE
          reach age and the change in years against the baseline of age {ageText(sensitivity[0].base.reachAge)}.
        </p>
        <div className={WRAP}>
          <table className="w-full text-sm border-collapse">
            <caption className="sr-only">Regular FIRE reach age when one input changes by one step</caption>
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className={TH}>Input</th>
                <th scope="col" className={TH}>Lower</th>
                <th scope="col" className={TH}>Default</th>
                <th scope="col" className={TH}>Higher</th>
              </tr>
            </thead>
            <tbody>
              {sensitivity.map((row) => (
                <tr key={row.key} className="border-b border-border/60">
                  <th scope="row" className="text-left font-medium py-2 px-3 align-top">{row.label}</th>
                  <td className={TD}>{sensitivityText(row.lower)}</td>
                  <td className={TD}>{sensitivityText(row.base)}</td>
                  <td className={TD}>{sensitivityText(row.higher)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="worked-heading" className="space-y-3">
        <h2 id="worked-heading" className="text-2xl font-bold">
          Worked calculations
        </h2>
        <p className="text-sm text-muted-foreground">
          Every intermediate value below is produced by the same functions as the calculator. Intermediate values are shown rounded; the
          final amounts are rounded to whole dollars.
        </p>
        {worked.map((calc) => (
          <div key={calc.id} className="space-y-2">
            <h3 className="text-lg font-semibold">{calc.title}</h3>
            <div className={WRAP}>
              <table className="w-full text-sm border-collapse">
                <caption className="sr-only">{calc.title}</caption>
                <thead>
                  <tr className="border-b border-border">
                    <th scope="col" className={TH}>Step</th>
                    <th scope="col" className={TH}>Value</th>
                  </tr>
                </thead>
                <tbody>
                  {calc.steps.map((step) => (
                    <tr key={step.label} className="border-b border-border/60">
                      <th scope="row" className="text-left font-medium py-2 px-3 align-top">{step.label}</th>
                      <td className={TD}>{step.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-sm">{calc.result}.</p>
          </div>
        ))}
        <p className="text-sm text-muted-foreground">
          The formulas for all three are listed on the{' '}
          <Link href="/methodology" className="underline underline-offset-2">methodology page</Link>.
        </p>
      </section>

      <section aria-labelledby="safemax-heading" className="space-y-3">
        <h2 id="safemax-heading" className="text-2xl font-bold">
          Withdrawal-rate evidence from the backtest
        </h2>
        <p className="text-sm text-muted-foreground">
          Highest withdrawal rate with no failed start month in U.S. monthly data, by horizon and stock share (stocks/bonds). Historical
          results, not a forecast or a guarantee. Success rates for every rate and the method are on the{' '}
          <Link href="/safe-withdrawal-rate-backtest" className="underline underline-offset-2">
            Safe Withdrawal Rate Backtest
          </Link>
          .
        </p>
        <div className={WRAP}>
          <table className="w-full text-sm border-collapse">
            <caption className="sr-only">Highest withdrawal rate with no failed start month by horizon and stock share</caption>
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className={TH}>Horizon</th>
                {safemax.allocations.map((a) => (
                  <th key={a} scope="col" className={TH}>{stocksLabel(a)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {safemax.rows.map((row) => (
                <tr key={row.horizonYears} className="border-b border-border/60">
                  <th scope="row" className="text-left font-medium py-2 px-3 tabular-nums">{row.horizonYears} years</th>
                  {row.cells.map((c) => (
                    <td key={c.stocksPct} className={TD}>{c.text}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="data-sources-heading" className="space-y-3">
        <h2 id="data-sources-heading" className="text-2xl font-bold">
          Data sources and checks
        </h2>
        <div className={WRAP}>
          <table className="w-full text-sm border-collapse">
            <caption className="sr-only">Source checks behind the data on this page</caption>
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className={TH}>Source</th>
                <th scope="col" className={TH}>Retrieved</th>
                <th scope="col" className={TH}>Method</th>
                <th scope="col" className={TH}>Value read</th>
              </tr>
            </thead>
            <tbody>
              {sources.map((s) => (
                <tr key={s.id} className="border-b border-border/60">
                  <th scope="row" className="text-left font-medium py-2 px-3 align-top">
                    <a href={s.sourceUrl} rel="noopener noreferrer" className="underline underline-offset-2 break-words">
                      {s.claim}
                    </a>
                  </th>
                  <td className={TD}>{formatIsoDate(s.retrievedOn)}</td>
                  <td className={TD}>{s.method}</td>
                  <td className="py-2 px-3 align-top">{s.valueRead}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-muted-foreground">
          The default return, inflation and withdrawal-rate inputs are FIREPath assumptions with no source check on record; the calculator
          accepts other values. Coast thresholds are shown for ages {GUIDE_COAST_AGES[0]} to {GUIDE_COAST_AGES[GUIDE_COAST_AGES.length - 1]}.
        </p>
      </section>
    </div>
  );
}
