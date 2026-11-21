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
import { sourceLogRows } from '@/lib/seo/source-log';
import { formatIsoDate, formatCurrencyFull, formatPercent } from '@/lib/utils/format';
import { calculateFIRE } from '@/lib/engine/fire-calculator';
import { calculateHealthcareBridge } from '@/lib/engine/healthcare-bridge';
import { coastThresholdAtAge, realReturnOf } from '@/lib/engine/coast-threshold';
import { DEFAULT_INPUT } from '@/constants/fire-defaults';

const DEFAULTS = calculateFIRE(DEFAULT_INPUT).results;
const YEARS_TO_RETIREMENT = DEFAULT_INPUT.retirementAge - DEFAULT_INPUT.currentAge;
const BRIDGE_EXAMPLE = { currentAge: DEFAULT_INPUT.currentAge, retirementAge: 50, annualPremium: 7200, annualGrowthRate: 0.05 };
const bridge = calculateHealthcareBridge(BRIDGE_EXAMPLE);
const bridgeFlat = calculateHealthcareBridge({ ...BRIDGE_EXAMPLE, annualGrowthRate: 0 });
const coastReachAge = DEFAULTS.coast.reachAge;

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
    label: 'Bankrate — The Revised 4% Rule',
    url: 'https://www.bankrate.com/retirement/revised-4-percent-rule/',
    note: 'Overview of the 4% safe withdrawal rate, its Bengen origin, and current research.',
  },
  {
    id: 3,
    label: 'Retirement Researcher — Safe Withdrawal Rates and the Trinity Study',
    url: 'https://retirementresearcher.com/safe-withdrawal-rates-for-retirement-and-the-trinity-study/',
    note: 'Detailed analysis of Bengen (1994) and the Trinity Study (1998) origins.',
  },
  {
    id: 4,
    label: 'NAPA Net — Morningstar Revises Safe Starting Withdrawal Rate',
    url: 'https://www.napa-net.org/news/2024/12/morningstar-revises-safe-starting-withdrawal-rate/',
    note: 'Listed by title only. Not read in the last check (HTTP 403); no figure is attributed to it.',
  },
  {
    id: 5,
    label: 'Morningstar — Finding Your Safe Withdrawal Rate',
    url: 'https://www.morningstar.com/retirement/morningstars-retirement-income-research-finding-your-safe-withdrawal-rate',
    note: 'Morningstar\'s State of Retirement Income research: 4.0% (2023), 3.7% (2024), 3.9% (2025/2026).',
  },
  {
    id: 6,
    label: 'NYU Stern — Historical Returns on Stocks, Bonds and Bills',
    url: 'https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/histretSP.html',
    note: 'Long-run U.S. stock returns. The 7% nominal return default is a FIREPath assumption set below these returns; you can change it.',
  },
  {
    id: 7,
    label: 'J.P. Morgan Asset Management — Long-Term Capital Market Assumptions',
    url: 'https://am.jpmorgan.com/us/en/asset-management/institutional/insights/portfolio-insights/ltcma/',
    note: 'Listed for context only. No assumption was read from the page; no figure is attributed to it.',
  },
  {
    id: 8,
    label: 'FRED — Consumer Price Index for All Urban Consumers (CPIAUCNS)',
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
    id: 10,
    label: 'Wikipedia — Fisher Equation',
    url: 'https://en.wikipedia.org/wiki/Fisher_equation',
    note: 'Mathematical basis for the real-return formula: (1 + nominal) / (1 + inflation) − 1.',
  },
  {
    id: 11,
    label: 'Corporate Finance Institute — Fisher Equation',
    url: 'https://corporatefinanceinstitute.com/resources/economics/fisher-equation/',
    note: 'Applied explanation of the Fisher equation for real return calculations.',
  },
  {
    id: 12,
    label: 'AAII Journal, February 1998 — Retirement Savings: Choosing a Withdrawal Rate That Is Sustainable',
    url: 'https://www.aaii.com/journal/article/retirement-savings-choosing-a-withdrawal-rate-that-is-sustainable',
    note: 'The Trinity Study article: payout periods of 15 to 30 years, U.S. data for 1926 to 1995. Its success table is an image and was not read.',
  },
  {
    id: 13,
    label: 'White Coat Investor — The 4% Rule',
    url: 'https://www.whitecoatinvestor.com/the-4-rule-safe-withdrawal-rates/',
    note: 'Practical explanation of the FIRE target formula (expenses ÷ SWR).',
  },
  {
    id: 14,
    label: 'T. Rowe Price — How Monte Carlo Analysis Could Improve Your Retirement Plan',
    url: 'https://www.troweprice.com/personal-investing/resources/insights/how-monte-carlo-analysis-could-improve-your-retirement-plan.html',
    note: 'Industry context for Monte Carlo simulations (1,000-run norm for retirement planning).',
    monteCarloOnly: true,
  },
  {
    id: 15,
    label: 'Boldin — Monte Carlo Simulation Methodology',
    url: 'https://help.boldin.com/en/articles/5805671-boldin-s-monte-carlo-simulation',
    note: 'Reference implementation using 1,000 Monte Carlo iterations.',
    monteCarloOnly: true,
  },
  {
    id: 17,
    label: 'Bankrate — Different Types of FIRE',
    url: 'https://www.bankrate.com/retirement/different-types-of-fire-movement/',
    note: 'Describes Lean, Regular, Fat, Coast, and Barista FIRE definitions.',
  },
  {
    id: 18,
    label: 'ProjectionLab — Coast FIRE',
    url: 'https://projectionlab.com/financial-terms/coast-fire',
    note: 'Coast FIRE definition: amount that compounds to your FIRE target by retirement age.',
  },
  {
    id: 19,
    label: 'Motley Fool — Fat FIRE vs. Coast FIRE vs. Barista FIRE',
    url: 'https://www.fool.com/retirement/2025/02/15/fat-fire-vs-coast-fire-vs-barista-fire-meanings/',
    note: 'Definitions and examples for Fat, Coast, and Barista FIRE variants.',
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
          Rate (SWR). The default SWR is <strong>4%</strong>, a FIREPath assumption
          that follows the historical withdrawal-rate research of financial planner
          William Bengen (1994) and the <em>Trinity Study</em> (1998). FIREPath has
          not re-read the success tables of either study, so no result from them is
          quoted here. You can adjust the SWR slider (2%–6%) to match your own
          risk tolerance. For example, at a 4% SWR, $40,000 of annual expenses
          implies a $1,000,000 target.
        </p>
        <p className="text-sm text-muted-foreground">
          Morningstar starting withdrawal rate series, percent: {String(ledgerRead('morningstar-finding-swr').value)}.
          Base case: 30-year horizon, 90% probability of success.
        </p>
        <p className="text-sm text-muted-foreground">
          FIREPath&apos;s own historical test of withdrawal rates, with its method, data series and
          retrieval dates:{' '}
          <Link href="/safe-withdrawal-rate-backtest">Safe Withdrawal Rate Backtest</Link>.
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
          reached by age 80, the result shows &quot;80+&quot; instead of a date.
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
          Worked example at the default inputs: real return {formatPercent(realReturnOf(DEFAULT_INPUT))},{' '}
          {YEARS_TO_RETIREMENT} years to retirement,{' '}
          {formatCurrencyFull(DEFAULTS.regular.targetAmount)} ÷ (1 + {formatPercent(realReturnOf(DEFAULT_INPUT))})^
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
          Bridge years = max(0, 65 − retirement age); total cost = yearly insurance cost × ((1 + g)^years − 1) ÷ g
          (yearly insurance cost × years when g = 0)
        </p>
        {bridge.ok && bridgeFlat.ok && (
          <p>
            Worked example: current age {BRIDGE_EXAMPLE.currentAge}, retirement age {BRIDGE_EXAMPLE.retirementAge}, yearly insurance cost{' '}
            {formatCurrencyFull(BRIDGE_EXAMPLE.annualPremium)} entered by the user, g ={' '}
            {formatPercent(BRIDGE_EXAMPLE.annualGrowthRate)}: {bridge.result.bridgeYears} bridge years,{' '}
            {formatCurrencyFull(bridge.result.totalEstimatedCost)} in total, against{' '}
            {formatCurrencyFull(bridgeFlat.result.totalEstimatedCost)} at g = 0. The yearly cost and g are inputs, not published
            figures.
          </p>
        )}

        <h2>8. Default assumptions</h2>
        <p>
          The calculator starts from these values, and every one can be changed with the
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
                <td>4%</td>
                <td>Bengen (1994) and the Trinity Study (1998).</td>
                <td>
                  Checked against Morningstar on{' '}
                  <time dateTime={SOURCE_CHECKS['morningstar-finding-swr'].date}>
                    {formatIsoDate(SOURCE_CHECKS['morningstar-finding-swr'].date)}
                  </time>
                  : latest base case {String(ledgerRead('morningstar-2026-swr').value)}% for a 30-year horizon.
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
                  : long-run U.S. stock returns are higher than 7%.
                </td>
              </tr>
              <tr>
                <th scope="row">Inflation</th>
                <td>3%</td>
                <td>A FIREPath assumption.</td>
                <td>
                  No source check on record for the 3% value. Ledger data: FRED CPIAUCNS compound annual change, January 1913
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
          Every source check on record, newest first: the date the page was read, the claim, the source, the method and the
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
                    {row.claim} <span className="font-mono text-xs">({row.id})</span>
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
