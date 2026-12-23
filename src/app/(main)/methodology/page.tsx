import type { Metadata } from 'next';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Calculator } from 'lucide-react';
import { AuthorByline } from '@/components/common/author-byline';
import { DisclaimerBanner } from '@/components/common/disclaimer-banner';
import { SourcesReferences, type SourceItem } from '@/components/common/sources-references';
import { UpdatedBadge } from '@/components/common/updated-badge';
import { buildMeta } from '@/lib/seo';
import { Breadcrumbs } from '@/components/common/breadcrumbs';
import { isPremiumPurchasable } from '@/lib/premium-availability';
import { getPageLastModified } from '@/lib/content-pages';
import { SOURCE_CHECKS } from '@/lib/figures';
import { ledgerRead } from '@/lib/data/source-ledger';
import { MAIN_VARIANT, SWR_BACKTEST, horizonsOf, pct2, successCell } from '@/lib/data/swr-backtest';
import { sourceLogRows } from '@/lib/seo/source-log';
import { formatIsoDate, formatCurrencyFull, formatPercent } from '@/lib/utils/format';
import { calculateFIRE } from '@/lib/engine/fire-calculator';
import { HEALTHCARE_EXAMPLE, calculateHealthcareBridge } from '@/lib/engine/healthcare-bridge';
import { coastThresholdAtAge, realReturnOf } from '@/lib/engine/coast-threshold';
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
    'How FIREPath computes your FIRE numbers: the 4% rule, inflation-adjusted real returns, year-by-year compounding, and the five FIRE-type multipliers.',
  path: '/methodology',
  ogType: 'article',
});

const PAGE_UPDATED = getPageLastModified('/methodology');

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
    label: 'U.S. Bureau of Labor Statistics — Consumer Price Index for All Urban Consumers (CPIAUCNS), via FRED',
    url: 'https://fred.stlouisfed.org/graph/fredgraph.csv?id=CPIAUCNS',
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
    label: 'KFF — Average Monthly Marketplace Premiums by Metal Tier',
    url: ledgerRead('kff-2027-bronze-premium').sourceUrl,
    note: 'The 2027 average behind the first-year premium in the healthcare example.',
  },
  {
    id: 14,
    label: 'Centers for Medicare & Medicaid Services — State Specific Age Curve Variations',
    url: ledgerRead('cms-age-curve').sourceUrl,
    note: 'The federal curve that raises a health insurance price with age.',
  },
];

export default function MethodologyPage() {
  const monteCarlo = isPremiumPurchasable();
  const sources: SourceItem[] = METHODOLOGY_SOURCES.filter((source) => monteCarlo || !source.monteCarloOnly).map(
    (source, index) => ({ id: index + 1, label: source.label, url: source.url, note: source.note }),
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Breadcrumbs items={[{ name: 'Methodology', path: '/methodology' }]} />

      <div className="flex items-center gap-3 mb-2 flex-wrap">
        <h1 className="text-4xl font-bold">How We Calculate</h1>
        <UpdatedBadge lastUpdated={PAGE_UPDATED} />
      </div>
      <AuthorByline lastUpdated={PAGE_UPDATED} className="mb-6" />

      <div className="prose prose-neutral dark:prose-invert max-w-none">
        <p>
          FIREPath&apos;s projections are computed entirely in your browser using
          transparent, deterministic formulas — no data leaves your device for the
          calculation. This page documents the formulas behind the FIRE targets, the
          Coast FIRE seed, the year-by-year projection and the healthcare bridge
          estimate, with worked numbers at the default inputs.
        </p>

        <h2>1. The FIRE number (4% rule / Safe Withdrawal Rate)</h2>
        <p>
          Each FIRE target is your annual expenses divided by your Safe Withdrawal
          Rate (SWR). The default SWR is <strong>{formatPercent(DEFAULT_INPUT.safeWithdrawalRate)}</strong>, known as the 4% rule. It is a
          FIREPath assumption, not a figure taken from the research of William Bengen (1994) or the{' '}
          <em>Trinity Study</em>{' '}(1998). You can set it from {formatPercent(swrRange.min)} to {formatPercent(swrRange.max)}. At{' '}
          {formatPercent(DEFAULT_INPUT.safeWithdrawalRate)}, {formatCurrencyFull(DEFAULT_INPUT.annualExpenses)} of annual expenses gives a{' '}
          {formatCurrencyFull(DEFAULTS.regular.targetAmount)} target.
        </p>
        <p>
          The <Link href="/safe-withdrawal-rate-backtest">Safe Withdrawal Rate Backtest</Link> tests the rate on U.S. data since{' '}
          {SWR_BACKTEST.span.firstDataMonth.slice(0, 4)} and explains its method.
        </p>

        <h2>2. FIRE-type multipliers</h2>
        <p>
          The five FIRE types apply a different multiplier to your current annual
          expenses before dividing by the SWR:
        </p>
        <ul>
          <li><strong>Lean FIRE</strong> — 60% of expenses (minimalist retirement)</li>
          <li><strong>Regular FIRE</strong> — 100% of expenses (current lifestyle)</li>
          <li><strong>Fat FIRE</strong> — 150% of expenses (more comfortable lifestyle)</li>
          <li><strong>Barista FIRE</strong> — 50% of expenses (part-time work covers the rest)</li>
          <li>
            <strong>Coast FIRE</strong> — the amount that, left untouched, compounds
            to your Regular FIRE target by your chosen retirement age (no further
            contributions required); see section 6
          </li>
        </ul>

        <h2>3. Inflation-adjusted real return</h2>
        <p>
          Projections use a <em>real</em>{" "}(inflation-adjusted) return so all figures
          are in today&apos;s dollars. Given your expected nominal return and
          inflation rate, the real return is:
        </p>
        <p className="font-mono text-sm">
          Real return = (1 + expected return) ÷ (1 + inflation) − 1
        </p>

        <h2>4. Year-by-year compounding</h2>
        <p>
          Starting from your current net worth, each year we add your annual savings
          (annual income × savings rate) and grow the balance by the real return.
          We project from your current age through age 80 and find the first age at
          which your net worth reaches each FIRE target. If a target isn&apos;t
          reached through age 80, the result shows &quot;80+&quot; instead of a date.
        </p>
        <p className="font-mono text-sm">
          Next year&apos;s net worth = this year&apos;s net worth × (1 + real return) + annual savings
        </p>

        <h2>5. Monthly passive income</h2>
        <p>
          For Lean, Regular, Fat and Barista FIRE we show the monthly passive income the
          target would generate at your SWR:{' '}
          <span className="font-mono text-sm">(target × SWR) / 12</span>. For Coast FIRE the
          Regular FIRE target is used in place of the seed, because the seed grows to the
          Regular FIRE target by retirement:{' '}
          <span className="font-mono text-sm">(Regular target × SWR) / 12</span>.
        </p>

        <h2>6. Coast FIRE seed and Coast-ready age</h2>
        <p className="font-mono text-sm">
          Coast seed = Regular FIRE target ÷ (1 + real return)^(retirement age − current age)
        </p>
        <p>
          Worked example at the default inputs: real return {REAL_RETURN_TEXT},{' '}
          {YEARS_TO_RETIREMENT} years to retirement,{' '}
          {formatCurrencyFull(DEFAULTS.regular.targetAmount)} ÷ (1 + {REAL_RETURN_TEXT})^
          {YEARS_TO_RETIREMENT} = {formatCurrencyFull(DEFAULTS.coast.targetAmount)}.
        </p>
        <p>
          Coast-ready rule: the first age before retirement at which projected net worth is at least{' '}
          <span className="font-mono text-sm">
            Regular FIRE target ÷ (1 + real return)^(retirement age − that age)
          </span>
          . The threshold is evaluated at each age, so the threshold at the Coast-ready age differs from the seed at
          the current age.
          {coastReachAge !== null
            ? ` At the default inputs the Coast-ready age is ${coastReachAge} and the threshold at that age is ${formatCurrencyFull(Math.round(coastThresholdAtAge(DEFAULT_INPUT, coastReachAge)))}.`
            : ' At the default inputs no Coast-ready age is reached by 80.'}
        </p>

        <h2>7. Healthcare bridge estimate</h2>
        <p className="font-mono text-sm">
          Bridge years = max(0, 65 − retirement age); premium in year n = first-year premium × (age curve that year ÷ age curve at
          retirement) × (1 + g)^(n − 1); total cost = the sum of those premiums
        </p>
        {bridge.ok && bridgeNoAge.ok && (
          <p>
            Worked example: retirement at {HEALTHCARE_EXAMPLE.retirementAge}, a first-year premium of{' '}
            {formatCurrencyFull(HEALTHCARE_EXAMPLE.annualPremium)} and g = {formatPercent(HEALTHCARE_EXAMPLE.annualGrowthRate)} give{' '}
            {bridge.result.bridgeYears} bridge years and {formatCurrencyFull(bridge.result.totalEstimatedCost)} in total. With the age curve
            switched off the total is {formatCurrencyFull(bridgeNoAge.result.totalEstimatedCost)}. The first-year premium is KFF&apos;s 2027
            average for a bronze plan moved to age {HEALTHCARE_EXAMPLE.retirementAge} on the federal age curve; g is an assumption. You can
            change both.
          </p>
        )}

        <h2>8. Default assumptions</h2>
        <p>
          The calculator starts from these values, and each can be changed with the
          sliders. The last column says whether the default has a source check on record.
        </p>
        <div className="overflow-x-auto">
          <table>
            <caption className="sr-only">Default assumptions, their basis and source checks</caption>
            <thead>
              <tr>
                <th scope="col">Assumption</th>
                <th scope="col">Default</th>
                <th scope="col">Basis</th>
                <th scope="col">Source check</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Safe withdrawal rate</th>
                <td>{formatPercent(DEFAULT_INPUT.safeWithdrawalRate)}</td>
                <td>A FIREPath assumption.</td>
                <td>
                  FIREPath backtest: with {BACKTEST_STOCKS}% stocks, {RULE}% lasted {HORIZONS[0]} years from {lasted(HORIZONS[0])} of start
                  months and {HORIZONS[HORIZONS.length - 1]} years from {lasted(HORIZONS[HORIZONS.length - 1])}.
                </td>
              </tr>
              <tr>
                <th scope="row">Expected return (nominal)</th>
                <td>7%</td>
                <td>A FIREPath assumption, set below the long-run U.S. stock returns reported by NYU Stern.</td>
                <td>
                  Checked against NYU Stern on{' '}
                  <time dateTime={SOURCE_CHECKS['nyu-histretsp'].date}>
                    {formatIsoDate(SOURCE_CHECKS['nyu-histretsp'].date)}
                  </time>
                  : derived long-run nominal U.S. stock return of {ledgerRead('nyu-histretsp').value}% a year (1928 to 2025).
                </td>
              </tr>
              <tr>
                <th scope="row">Inflation</th>
                <td>3%</td>
                <td>A FIREPath assumption.</td>
                <td>
                  Source data read: FRED CPIAUCNS compound annual change, January 1913
                  to January 2026, {String(ledgerRead('fred-cpiaucns-cagr-1913-2026').value)}%, read{' '}
                  <time dateTime={ledgerRead('fred-cpiaucns-cagr-1913-2026').retrievedOn}>
                    {formatIsoDate(ledgerRead('fred-cpiaucns-cagr-1913-2026').retrievedOn)}
                  </time>
                  ; Federal Reserve longer-run goal, {String(ledgerRead('fed-longer-run-inflation-goal').value)}%.
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <h2>9. Source check log</h2>
        <p>
          Source checks on record, newest first: the date the page was read, the claim, the source, the method and the
          value read. Rows marked not read feed no number on this site.
        </p>
        <div className="overflow-x-auto">
          <table>
            <caption className="sr-only">Source check log</caption>
            <thead>
              <tr>
                <th scope="col">Read on</th>
                <th scope="col">Claim</th>
                <th scope="col">Source</th>
                <th scope="col">Method</th>
                <th scope="col">Value read</th>
              </tr>
            </thead>
            <tbody>
              {sourceLogRows().map((row) => (
                <tr key={row.id}>
                  <td>
                    <time dateTime={row.date}>{formatIsoDate(row.date)}</time>
                  </td>
                  <td>
                    {row.claim}
                  </td>
                  <td className="break-all">
                    <a href={row.url} rel="noopener">
                      {new URL(row.url).hostname}
                    </a>
                  </td>
                  <td>{row.method}</td>
                  <td>{row.valueRead}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="text-sm text-muted-foreground">
          Limitations: projections assume constant returns, inflation, and savings,
          and do not model market volatility{monteCarlo ? ' (use the Monte Carlo simulation for probability ranges)' : ''}, taxes,
          or sequence-of-returns risk. They are
          estimates, not guarantees. (See the <Link href="/">calculator</Link> and
          its FAQ for plain-language explanations.)
        </p>

        <p className="text-sm text-muted-foreground">
          Found a number that looks wrong? <Link href="/about">About FIREPath</Link> says who
          publishes this site and how to request a correction.
        </p>
      </div>

      <SourcesReferences sources={sources} />

      <div className="mt-8">
        <DisclaimerBanner />
      </div>

      <div className="mt-8 p-6 rounded-xl bg-primary/5 border border-primary/20 text-center">
        <h2 className="text-2xl font-semibold mb-2">Run your own numbers</h2>
        <p className="text-sm text-muted-foreground mb-4">
          See all five FIRE types on one interactive timeline.
        </p>
        <Link href="/">
          <Button>
            <Calculator className="h-4 w-4 mr-2" />
            Open the Calculator
          </Button>
        </Link>
      </div>
    </div>
  );
}
