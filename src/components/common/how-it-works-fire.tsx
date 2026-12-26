import Link from 'next/link';
import { calculateFIRE } from '@/lib/engine/fire-calculator';
import { DEFAULT_INPUT, FIRE_MULTIPLIERS } from '@/constants/fire-defaults';
import { formatCurrencyFull } from '@/lib/utils/format';

export function HowItWorksFire() {
  const output = calculateFIRE(DEFAULT_INPUT);
  const { results } = output;
  const {
    currentAge,
    retirementAge,
    annualIncome,
    annualExpenses,
    savingsRate,
    safeWithdrawalRate,
    expectedReturn,
    inflation,
  } = DEFAULT_INPUT;

  const annualSavings = Math.round(annualIncome * savingsRate);
  const realReturn = (1 + expectedReturn) / (1 + inflation) - 1;

  return (
    <section aria-labelledby="how-it-works-heading" data-visit-section="how-it-works" className="max-w-read">
      <h2 id="how-it-works-heading" className="text-2xl font-semibold">
        How the FIRE Calculator Works
      </h2>
      <div className="mt-3 space-y-3">
        <p>
          FIREPath runs five independent FIRE projections from the same nine
          inputs — current age, retirement age, income, net worth, savings
          rate, expenses, expected return, inflation, and safe withdrawal
          rate. Four of them are under More options. Calculations run{' '}
          in your browser; no input is sent to a
          server. Change any input and all five timelines recompute
          instantly.
        </p>
      </div>

      <div className="prose">
        <h3>The core formula</h3>
        <p>
          Four of the five FIRE types (Lean, Regular, Fat, Barista) use the
          same shape of formula — a percentage of your annual expenses,
          divided by your safe withdrawal rate:
        </p>
        <p className="font-mono">
          FIRE target = (annual expenses × type multiplier) ÷ withdrawal rate
        </p>
        <p>
          The multiplier is what makes each type different:{' '}
          <Link href="/fire-types#lean">Lean FIRE</Link> uses{' '}
          {FIRE_MULTIPLIERS.lean} (60% of expenses),{' '}
          <Link href="/fire-types#regular">Regular FIRE</Link> uses{' '}
          {FIRE_MULTIPLIERS.regular.toFixed(1)} (100%),{' '}
          <Link href="/fire-types#fat">Fat FIRE</Link> uses{' '}
          {FIRE_MULTIPLIERS.fat} (150%), and{' '}
          <Link href="/fire-types#barista">Barista FIRE</Link> uses{' '}
          {FIRE_MULTIPLIERS.barista} (50%, since part-time income is assumed
          to cover the rest).{' '}
          <Link href="/fire-types#coast">Coast FIRE</Link>{" "}is different: it
          takes the Regular FIRE target and discounts it backward using your
          real (inflation-adjusted) return over the years remaining until
          retirement, so today&apos;s nest egg can grow into that target on
          its own without further contributions.
        </p>
        <p>
          Real return is derived with the Fisher equation —{' '}
          <span className="font-mono">
            (1 + nominal return) ÷ (1 + inflation) − 1
          </span>{' '}
          — the standard way to strip inflation out of a nominal investment
          return. The formulas behind the targets, the Coast seed, the projection and the
          healthcare bridge, with their sources, are documented on the{' '}
          <Link href="/methodology">methodology page</Link>.
        </p>

        <h3>Worked example (default scenario)</h3>
        <p>
          Using the calculator&apos;s default inputs — age {currentAge},
          retiring at {retirementAge}, ${annualIncome.toLocaleString('en-US')}/yr
          income, ${annualExpenses.toLocaleString('en-US')}/yr expenses, a{' '}
          {(savingsRate * 100).toFixed(0)}% savings rate,{' '}
          {(expectedReturn * 100).toFixed(0)}% expected nominal return,{' '}
          {(inflation * 100).toFixed(0)}% inflation, and a{' '}
          {(safeWithdrawalRate * 100).toFixed(0)}% withdrawal rate — here is how
          the Regular FIRE number is derived:
        </p>
        <ol>
          <li>
            Annual savings = income × savings rate ={' '}
            <span className="font-mono">
              ${annualIncome.toLocaleString('en-US')} × {savingsRate} ={' '}
              {formatCurrencyFull(annualSavings)}/yr
            </span>
            .
          </li>
          <li>
            Regular FIRE target = expenses ÷ withdrawal rate ={' '}
            <span className="font-mono">
              ${annualExpenses.toLocaleString('en-US')} ÷ {safeWithdrawalRate} ={' '}
              {formatCurrencyFull(results.regular.targetAmount)}
            </span>
            .
          </li>
          <li>
            Real return = (1 + {expectedReturn}) ÷ (1 + {inflation}) − 1 ={' '}
            <span className="font-mono">{(realReturn * 100).toFixed(2)}%</span>
            .
          </li>
          <li>
            Starting from the default net worth, the calculator grows the
            balance each year at the real (inflation-adjusted) return and
            adds annual savings, until the
            portfolio crosses each FIRE type&apos;s target — that crossing
            year becomes the &quot;reach age&quot; shown in the results and
            on the chart. In this scenario, Regular FIRE is reached at age{' '}
            {results.regular.reachAge ?? '80+'}, with projected monthly
            passive income of{' '}
            {formatCurrencyFull(results.regular.monthlyPassiveIncome)}/mo
            once retired.
          </li>
        </ol>
        <p>
          All five types run this year-by-year simulation from the same
          starting point; the target differs by type (a multiplier of
          expenses or, for Coast, a discounted seed).
        </p>
      </div>

      <p className="mt-6 max-w-note text-sm text-muted-foreground">
        Figures on this page are calculated with the same formulas as the
        calculator above, using its default input values. The default assumptions
        (return, inflation, withdrawal rate) and their sources are listed on the{' '}
        <Link href="/methodology" className="underline underline-offset-2">
          methodology page
        </Link>
        . Change any input above to see your own numbers.
      </p>
    </section>
  );
}
