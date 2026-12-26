import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticleSection } from '@/components/common/article-section';
import { DataTable } from '@/components/common/data-table';
import { DisclaimerBanner } from '@/components/common/disclaimer-banner';
import { NextStep } from '@/components/common/next-step';
import { PageHeader } from '@/components/common/page-header';
import { WithContents } from '@/components/common/page-contents';
import { SourcesReferences, type SourceItem } from '@/components/common/sources-references';
import { buildMeta } from '@/lib/seo';
import { isPremiumPurchasable } from '@/lib/premium-availability';
import { getPageLastModified } from '@/lib/content-pages';
import { SOURCE_CHECKS } from '@/lib/figures';
import { ledgerRead } from '@/lib/data/source-ledger';
import { MAIN_VARIANT, SWR_BACKTEST, horizonsOf, pct2, successCell } from '@/lib/data/swr-backtest';
import { PRICE_STATES } from '@/lib/seo/healthcare-facts';
import { sourceLogRows } from '@/lib/seo/source-log';
import { formatIsoDate, formatCurrencyFull, formatPercent } from '@/lib/utils/format';
import { calculateFIRE } from '@/lib/engine/fire-calculator';
import { HEALTHCARE_EXAMPLE, calculateHealthcareBridge } from '@/lib/engine/healthcare-bridge';
import { coastThresholdAtAge, realReturnOf } from '@/lib/engine/coast-threshold';
import { fireGuideNextSteps, type NextStepItem } from '@/lib/next-steps';
import { DEFAULT_INPUT, SLIDER_CONFIGS } from '@/constants/fire-defaults';

const DEFAULTS = calculateFIRE(DEFAULT_INPUT).results;
const YEARS_TO_RETIREMENT = DEFAULT_INPUT.retirementAge - DEFAULT_INPUT.currentAge;
const bridge = calculateHealthcareBridge({ ...HEALTHCARE_EXAMPLE, priceByAge: true });
const REAL_RETURN_TEXT = `${(realReturnOf(DEFAULT_INPUT) * 100).toFixed(4)}%`;
const bridgeNoAge = calculateHealthcareBridge(HEALTHCARE_EXAMPLE);
const coastReachAge = DEFAULTS.coast.reachAge;
const swrRange = SLIDER_CONFIGS.find((s) => s.key === 'safeWithdrawalRate')!;
const RULE = SWR_BACKTEST.fixedRate.ratePct;
const BACKTEST_STOCKS = 75;
const HORIZONS = horizonsOf();
const lasted = (years: number) => pct2(successCell(SWR_BACKTEST, MAIN_VARIANT, years, BACKTEST_STOCKS, RULE).successPct);

export const metadata: Metadata = buildMeta({
  title: 'How We Calculate: FIRE Formulas and Cited Data Sources',
  description:
    'How FIREPath computes your FIRE numbers: the 4% rule, inflation-adjusted real returns, year-by-year compounding, and how the five FIRE types are worked out.',
  path: '/methodology',
  ogType: 'article',
});

const PAGE_UPDATED = getPageLastModified('/methodology');

const CONTENTS = [
  { id: 'fire-number', label: 'The 4% rule' },
  { id: 'fire-types', label: 'Five FIRE types' },
  { id: 'real-return', label: 'Returns and yearly growth' },
  { id: 'coast-seed', label: 'Coast FIRE seed' },
  { id: 'healthcare-bridge', label: 'Health insurance bridge' },
  { id: 'defaults', label: 'Default inputs' },
  { id: 'source-log', label: 'Source check log' },
];

const [, typesStep, healthcareStep] = fireGuideNextSteps();
const NEXT_STEPS: NextStepItem[] = [
  { slot: 'calc', href: '/', path: '/', title: 'Run your own numbers', reason: 'See all five FIRE types on one interactive timeline.' },
  typesStep,
  healthcareStep,
];

const LINK = 'underline underline-offset-4 hover:text-primary';
const FORMULA = 'font-mono text-sm';

/**
 * Verified citations for the Sources & References section.
 * All URLs come from the credibility brief and were confirmed to resolve.
 */
type MethodologySource = SourceItem & { monteCarloOnly?: true };

const METHODOLOGY_SOURCES: MethodologySource[] = [
  {
    id: 1,
    label: 'Financial Planning Association — Journal of Financial Planning, Bengen research (reprint)',
    url: 'https://www.financialplanningassociation.org/sites/default/files/2021-04/MAR04%20Determining%20Withdrawal%20Rates%20Using%20Historical%20Data.pdf',
    note: 'The reprint states the research was published in the October 1994 issue of the Journal of Financial Planning.',
  },
  {
    id: 2,
    label: 'Robert Shiller — U.S. Stock Markets 1871-Present',
    url: ledgerRead('shiller-ie-data').sourceUrl,
    note: 'Monthly prices, dividends, consumer prices and bond yields behind the withdrawal-rate backtest, computed by FIREPath.',
  },
  {
    id: 6,
    label: 'NYU Stern — Historical Returns on Stocks, Bonds and Bills',
    url: 'https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/histretSP.html',
    note: 'Long-run U.S. stock returns. The 7% nominal return default is a FIREPath assumption set below these returns; you can change it.',
  },
  {
    id: 8,
    label: 'U.S. Bureau of Labor Statistics — Consumer Price Index for All Urban Consumers (CUUR0000SA0)',
    url: ledgerRead('bls-cpi-u-cagr-1913-2026').sourceUrl,
    note: 'U.S. CPI-U data. The 3% inflation default is a FIREPath assumption, not a figure from this source.',
  },
  {
    id: 9,
    label: 'Federal Reserve — Inflation FAQ',
    url: 'https://www.federalreserve.gov/faqs/economy_14400.htm',
    note: 'The Federal Reserve longer-run inflation goal is 2 percent.',
  },
  {
    id: 12,
    label: 'AAII Journal, February 1998 — Retirement Savings: Choosing a Withdrawal Rate That Is Sustainable',
    url: 'https://www.aaii.com/journal/article/retirement-savings-choosing-a-withdrawal-rate-that-is-sustainable',
    note: 'The Trinity Study article: payout periods of 15 to 30 years, U.S. data for 1926 to 1995. Its success table is an image and was not read.',
  },
  {
    id: 13,
    label: 'Centers for Medicare & Medicaid Services — QHP Landscape, plan year 2027',
    url: ledgerRead('cms-2027-bronze-premium').sourceUrl,
    note: 'Plan prices by county. FIREPath worked out the average behind the first-year premium in the healthcare example.',
  },
  {
    id: 14,
    label: 'Centers for Medicare & Medicaid Services — State Specific Age Curve Variations',
    url: ledgerRead('cms-age-curve').sourceUrl,
    note: 'The federal table that raises a health insurance price with age.',
  },
];

export default function MethodologyPage() {
  const monteCarlo = isPremiumPurchasable();
  const sources: SourceItem[] = METHODOLOGY_SOURCES.filter((source) => monteCarlo || !source.monteCarloOnly).map(
    (source, index) => ({ id: index + 1, label: source.label, url: source.url, note: source.note }),
  );

  return (
    <div className="mx-auto max-w-6xl px-4 pt-5 sm:pt-10">
      <PageHeader
        title="How FIREPath calculates each FIRE number"
        crumbs={[{ name: 'Methodology', path: '/methodology' }]}
        updated={PAGE_UPDATED}
      >
        <p>
          The formulas for the FIRE targets, the Coast FIRE seed, the year-by-year projection and the healthcare bridge estimate,
          with worked numbers at the default inputs.
        </p>
        <p className="mt-2 max-w-note text-sm text-muted-foreground">
          FIREPath&apos;s projections are computed entirely in your browser using transparent, deterministic formulas — no data
          leaves your device for the calculation.
        </p>
      </PageHeader>

      <WithContents items={CONTENTS}>
        <ArticleSection id="fire-number" heading="A FIRE number is yearly spending divided by the withdrawal rate">
          <p>
            Each FIRE target is your annual expenses divided by your Safe Withdrawal Rate (SWR). The default SWR is{' '}
            {formatPercent(DEFAULT_INPUT.safeWithdrawalRate)}, known as the 4% rule. It is a FIREPath assumption, not a figure
            taken from the research of William Bengen (1994) or the <em>Trinity Study</em>{' '}(1998). You can set it from{' '}
            {formatPercent(swrRange.min)} to {formatPercent(swrRange.max)}. At {formatPercent(DEFAULT_INPUT.safeWithdrawalRate)},{' '}
            {formatCurrencyFull(DEFAULT_INPUT.annualExpenses)} of annual expenses gives a{' '}
            {formatCurrencyFull(DEFAULTS.regular.targetAmount)} target.
          </p>
          <p>
            The <Link href="/safe-withdrawal-rate-backtest" className={LINK}>Safe Withdrawal Rate Backtest</Link> tests the rate on
            U.S. data since {SWR_BACKTEST.span.firstDataMonth.slice(0, 4)} and explains its method.
          </p>
        </ArticleSection>

        <ArticleSection id="fire-types" heading="Lean, Regular, Fat and Barista each cover a set share of spending">
          <p>
            Lean, Regular, Fat and Barista apply a different multiplier to your current annual expenses before dividing by the SWR. Coast
            starts from the Regular target.
          </p>
          <ul className="list-disc space-y-2 pl-5">
            <li><span className="font-medium">Lean FIRE</span> — 60% of expenses (minimalist retirement)</li>
            <li><span className="font-medium">Regular FIRE</span> — 100% of expenses (current lifestyle)</li>
            <li><span className="font-medium">Fat FIRE</span> — 150% of expenses (more comfortable lifestyle)</li>
            <li><span className="font-medium">Barista FIRE</span> — 50% of expenses (part-time work covers the rest)</li>
            <li>
              <span className="font-medium">Coast FIRE</span> — the amount that, left untouched, compounds to your Regular FIRE
              target by your chosen retirement age (no further contributions required); see{' '}
              <a href="#coast-seed" className={LINK}>how the Coast amount is worked out</a>
            </li>
          </ul>
        </ArticleSection>

        <ArticleSection id="real-return" heading="Growth is counted after inflation">
          <p>
            The FIRE projections use a <em>real</em>{' '}(inflation-adjusted) return, so their figures are in today&apos;s dollars.
            The total in the <a href="#healthcare-bridge" className={LINK}>healthcare bridge estimate</a> is not: it adds up
            premiums as they would be paid, rising with age and by the yearly increase you enter. Given your expected nominal return
            and inflation rate, the real return is:
          </p>
          <p className={FORMULA}>Real return = (1 + expected return) ÷ (1 + inflation) − 1</p>
        </ArticleSection>

        <ArticleSection id="compounding" heading="Each year adds your savings and that year's growth">
          <p>
            Starting from your current net worth, each year we add your annual savings (annual income × savings rate) and grow the
            balance by the real return. We project from your current age through age 80 and find the first age at which your net
            worth reaches each FIRE target. If a Lean, Regular, Fat or Barista target isn&apos;t reached through age 80, the result
            says &quot;After 80&quot; instead of an age.
          </p>
          <p className={FORMULA}>Next year&apos;s net worth = this year&apos;s net worth × (1 + real return) + annual savings</p>
        </ArticleSection>

        <ArticleSection id="passive-income" heading="Monthly income is a year of withdrawals divided by 12">
          <p>
            For Lean, Regular, Fat and Barista FIRE we show the monthly passive income the target would generate at your SWR:{' '}
            <span className={FORMULA}>(target × SWR) / 12</span>. For Coast FIRE the Regular FIRE target is used in place of the
            seed, because the seed grows to the Regular FIRE target by retirement:{' '}
            <span className={FORMULA}>(Regular target × SWR) / 12</span>.
          </p>
        </ArticleSection>

        <ArticleSection id="coast-seed" heading="A Coast FIRE amount grows into the Regular target with no more saving">
          <p className={FORMULA}>Coast seed = Regular FIRE target ÷ (1 + real return)^(retirement age − current age)</p>
          <p>
            Worked example at the default inputs: real return {REAL_RETURN_TEXT}, {YEARS_TO_RETIREMENT} years to retirement,{' '}
            {formatCurrencyFull(DEFAULTS.regular.targetAmount)} ÷ (1 + {REAL_RETURN_TEXT})^
            {YEARS_TO_RETIREMENT} = {formatCurrencyFull(DEFAULTS.coast.targetAmount)}.
          </p>
          <p>
            Coast-ready rule: the first age before retirement at which projected net worth is at least{' '}
            <span className={FORMULA}>Regular FIRE target ÷ (1 + real return)^(retirement age − that age)</span>. The threshold is
            evaluated at each age, so the threshold at the Coast-ready age differs from the seed at the current age. If your target
            retirement age is not above your current age, the Coast seed is the full Regular FIRE target. Where no age qualifies,
            the result reads &quot;Not before&quot; your target retirement age, or &quot;Not yet&quot; if you are already at or past
            it.
            {coastReachAge !== null
              ? ` At the default inputs the Coast-ready age is ${coastReachAge} and the threshold at that age is ${formatCurrencyFull(Math.round(coastThresholdAtAge(DEFAULT_INPUT, coastReachAge)))}.`
              : ' At the default inputs no Coast-ready age is reached by 80.'}
          </p>
        </ArticleSection>

        <ArticleSection id="healthcare-bridge" heading="The insurance estimate adds up premiums from retirement to 65">
          <p className={FORMULA}>
            Bridge years = max(0, 65 − retirement age); premium in year n = first-year premium × (price-by-age table value that year ÷
            value at retirement) × (1 + g)^(n − 1); total cost = the sum of those premiums
          </p>
          {bridge.ok && bridgeNoAge.ok && (
            <p>
              Worked example: retirement at {HEALTHCARE_EXAMPLE.retirementAge}, a first-year premium of{' '}
              {formatCurrencyFull(HEALTHCARE_EXAMPLE.annualPremium)} and g = {formatPercent(HEALTHCARE_EXAMPLE.annualGrowthRate)} give{' '}
              {bridge.result.bridgeYears} bridge years and {formatCurrencyFull(bridge.result.totalEstimatedCost)} in total. With one
              price for all ages the total is {formatCurrencyFull(bridgeNoAge.result.totalEstimatedCost)}. The first-year
              premium is the 2027 average for the lowest-cost bronze plan at {HEALTHCARE_EXAMPLE.retirementAge} in the{' '}
              {PRICE_STATES} states that use HealthCare.gov, before Marketplace savings; g is an assumption. You can change both.
            </p>
          )}
        </ArticleSection>

        <ArticleSection id="defaults" heading="What the calculator assumes until you change it">
          <p>
            The calculator starts from these values, and each can be changed in the inputs. The last column says whether the default
            has a source check on record.
          </p>
          <DataTable
            caption="Default assumptions, their basis and source checks"
            headers={['Assumption', 'Default', 'Basis', 'Source check']}
            rows={[
              [
                'Safe withdrawal rate',
                formatPercent(DEFAULT_INPUT.safeWithdrawalRate),
                'A FIREPath assumption.',
                `FIREPath backtest: with ${BACKTEST_STOCKS}% stocks, ${RULE}% lasted ${HORIZONS[0]} years from ${lasted(HORIZONS[0])} of start months and ${HORIZONS[HORIZONS.length - 1]} years from ${lasted(HORIZONS[HORIZONS.length - 1])}.`,
              ],
              [
                'Expected return (nominal)',
                formatPercent(DEFAULT_INPUT.expectedReturn),
                'A FIREPath assumption, set below the long-run U.S. stock returns reported by NYU Stern.',
                <>
                  Checked against NYU Stern on{' '}
                  <time dateTime={SOURCE_CHECKS['nyu-histretsp'].date}>{formatIsoDate(SOURCE_CHECKS['nyu-histretsp'].date)}</time>:
                  derived long-run nominal U.S. stock return of {ledgerRead('nyu-histretsp').value}% a year (1928 to 2025).
                </>,
              ],
              [
                'Inflation',
                formatPercent(DEFAULT_INPUT.inflation),
                'A FIREPath assumption.',
                <>
                  Source data read: BLS CPI-U compound annual change, January 1913 to January 2026,{' '}
                  {String(ledgerRead('bls-cpi-u-cagr-1913-2026').value)}%, read{' '}
                  <time dateTime={ledgerRead('bls-cpi-u-cagr-1913-2026').retrievedOn}>
                    {formatIsoDate(ledgerRead('bls-cpi-u-cagr-1913-2026').retrievedOn)}
                  </time>
                  ; Federal Reserve longer-run goal, {String(ledgerRead('fed-longer-run-inflation-goal').value)}%.
                </>,
              ],
            ]}
          />
        </ArticleSection>

        <ArticleSection id="source-log" heading="When each source was read">
          <p>
            Source checks on record, newest first: the date the page was read, the claim, the source, the method and the value
            read. Rows marked not read feed no number on this site. The publishers have not reviewed FIREPath&apos;s calculations.
          </p>
          <details>
            <summary className="cursor-pointer rounded-sm py-2 underline underline-offset-4 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
              Show the source checks
            </summary>
            <div className="mt-4">
              <DataTable
                caption="Source check log"
                headers={['Read on', 'Claim', 'Source', 'Method', 'Value read']}
                rows={sourceLogRows().map((row) => [
                  <time key="read" dateTime={row.date}>{formatIsoDate(row.date)}</time>,
                  row.claim,
                  <a key="source" href={row.url} rel="noopener" className={`[overflow-wrap:anywhere] sm:inline-block sm:min-w-44 ${LINK}`}>
                    {new URL(row.url).hostname}
                  </a>,
                  row.method,
                  row.valueRead,
                ])}
              />
            </div>
          </details>
        </ArticleSection>

        <div className="max-w-note space-y-3 text-sm text-muted-foreground">
          <p>
            Limitations: projections assume constant returns, inflation, and savings, and do not model market volatility
            {monteCarlo ? ' (use the Monte Carlo simulation for probability ranges)' : ''}, taxes, or sequence-of-returns risk. They
            are estimates, not guarantees. (See the <Link href="/" className={LINK}>calculator</Link> and its FAQ for
            plain-language explanations.)
          </p>
          <p>
            Found a number that looks wrong? <Link href="/about" className={LINK}>About FIREPath</Link> says who publishes this site
            and how to request a correction.
          </p>
        </div>

        <NextStep items={NEXT_STEPS} />
        <DisclaimerBanner />
        <SourcesReferences sources={sources} />
      </WithContents>
    </div>
  );
}
