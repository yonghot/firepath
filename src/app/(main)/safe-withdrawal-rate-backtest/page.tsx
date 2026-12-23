import type { Metadata } from 'next';
import Link from 'next/link';
import { methodLabel } from '@/lib/seo/source-log';
import { LineChart } from 'lucide-react';
import { AuthorByline } from '@/components/common/author-byline';
import { Breadcrumbs } from '@/components/common/breadcrumbs';
import { ChartFigure } from '@/components/common/chart-figure';
import { DisclaimerBanner } from '@/components/common/disclaimer-banner';
import { SourcesReferences, type SourceItem } from '@/components/common/sources-references';
import { swrBacktestDatasetJsonLd } from '@/components/common/json-ld';
import { getPageLastModified } from '@/lib/content-pages';
import { ledgerRead } from '@/lib/data/source-ledger';
import {
  MAIN_VARIANT,
  SAME_WINDOW_VARIANTS,
  SWR_BACKTEST as data,
  backtestDescription,
  backtestLead,
  backtestTitle,
  horizonsOf,
  longRetirementAnswer,
  longRetirementHeading,
  ratesOf,
  safemaxCell,
} from '@/lib/data/swr-backtest';
import { buildMeta } from '@/lib/seo';
import { chartImage, chartPath, longRetirementChart } from '@/lib/seo/charts';
import { PUBLISHER, SITE_URL } from '@/lib/site';
import { formatIsoDate } from '@/lib/utils/format';
import { safeJsonLd } from '@/lib/utils/json-ld';
import { FailedStartsTable, SafemaxTable, SameWindowSafemaxTable, SameWindowSuccessTable, SampleTable, SuccessTable } from './tables';

const chart = longRetirementChart();

export const metadata: Metadata = buildMeta({
  title: backtestTitle(data),
  description: backtestDescription(data),
  path: '/safe-withdrawal-rate-backtest',
  ogType: 'article',
  image: chartImage(chart),
});

const PATH = '/safe-withdrawal-rate-backtest';
const lastModified = getPageLastModified(PATH);
const horizons = horizonsOf(data);
const rates = ratesOf(data);
const mainVariant = data.variants.find((v) => v.id === MAIN_VARIANT)!;
const aaiiDesign = ledgerRead('aaii-1998-payout-study-design');
const sameWindowFull = SAME_WINDOW_VARIANTS.filter((id) => id.endsWith('1995'));
const longHorizon = data.highestRateByStart.horizonYears;
const separatePeriods = safemaxCell(data, MAIN_VARIANT, longHorizon, data.highestRateByStart.series[0].stocksPct).nonOverlappingWindows;

const SOURCES: SourceItem[] = [
  {
    id: 1,
    label: 'Robert J. Shiller, U.S. stock market data (shillerdata.com)',
    url: 'https://shillerdata.com/',
    note: 'Monthly S&P Composite price, dividend, CPI and 10-year rate.',
  },
  {
    id: 2,
    label: 'Board of Governors of the Federal Reserve System (GS10) and U.S. Bureau of Labor Statistics (CPIAUCNS), via FRED',
    url: 'https://fred.stlouisfed.org/graph/fredgraph.csv?id=GS10',
    note: 'Cross-check of the 10-year rate and CPI columns.',
  },
  {
    id: 3,
    label: 'Bengen, Journal of Financial Planning, October 1994 (FPA reprint)',
    url: 'https://www.financialplanningassociation.org/sites/default/files/2021-04/MAR04%20Determining%20Withdrawal%20Rates%20Using%20Historical%20Data.pdf',
    note: 'Cited by title only; its results are not reprinted.',
  },
  {
    id: 4,
    label: 'AAII Journal, February 1998: Retirement Savings, Choosing a Withdrawal Rate That Is Sustainable',
    url: 'https://www.aaii.com/journal/article/retirement-savings-choosing-a-withdrawal-rate-that-is-sustainable',
    note: 'Study design read; its Table 1 is an image and was not read.',
  },
];

export default function SafeWithdrawalRateBacktestPage() {
  const first = data.span.firstDataMonth;
  const last = data.span.lastDataMonth;
  const jsonLd = safeJsonLd(
    swrBacktestDatasetJsonLd({
      dateModified: lastModified,
      description: backtestLead(data),
      image: chartPath(chart),
      temporalCoverage: `${mainVariant.firstReturn}/${mainVariant.lastReturn}`,
    }),
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 space-y-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <Breadcrumbs items={[{ name: 'Safe Withdrawal Rate Backtest', path: PATH }]} />

      <header>
        <div className="flex items-center gap-2 mb-2">
          <LineChart className="h-6 w-6 text-[var(--brand-primary)]" aria-hidden="true" />
          <h1 className="text-4xl font-bold">Safe Withdrawal Rate Backtest</h1>
        </div>
        <AuthorByline lastUpdated={lastModified} className="mb-4" />
        <p className="text-base leading-relaxed">{backtestLead(data)}</p>
        <p className="text-sm text-muted-foreground mt-3">
          The figures describe historical U.S. data from {first} to {last}. They are not a forecast and not a guarantee of future
          results, and they are not personalized advice.
        </p>
      </header>

      <section aria-labelledby="long-retirement-heading" className="space-y-4">
        <h2 id="long-retirement-heading" className="text-2xl font-bold">{longRetirementHeading(data)}</h2>
        <p className="text-base leading-relaxed">{longRetirementAnswer(data)}</p>
        <p className="text-sm text-muted-foreground">
          Many of those start months share the same years: the data hold {separatePeriods} separate {longHorizon}-year periods.
        </p>
        <ChartFigure chart={chart} />
        <h3 className="text-lg font-semibold">Start years that ran out of money at {data.fixedRate.ratePct}%</h3>
        <p className="text-sm text-muted-foreground">
          The number in brackets is how many months of those years were a failing start. The last column is the start month whose
          money ran out soonest and how long the withdrawals were paid in full.
        </p>
        <FailedStartsTable data={data} />
      </section>

      <section aria-labelledby="success-heading" className="space-y-6">
        <h2 id="success-heading" className="text-2xl font-bold">Success rate by withdrawal rate</h2>
        <p className="text-sm text-muted-foreground">
          Each cell is the share of historical monthly start dates whose balance stayed above zero for the whole horizon, with the
          count of successful start dates over start dates tested below it. Withdrawal rates run from {rates[0].toFixed(2)}% to{' '}
          {rates[rates.length - 1].toFixed(2)}% of the starting balance in steps of {(rates[1] - rates[0]).toFixed(2)}%.
        </p>
        {horizons.map((h) => (
          <div key={h} className="space-y-2">
            <h3 className="text-lg font-semibold">{h}-year horizon</h3>
            <SuccessTable data={data} horizon={h} />
          </div>
        ))}
      </section>

      <section aria-labelledby="safemax-heading" className="space-y-3">
        <h2 id="safemax-heading" className="text-2xl font-bold">Highest withdrawal rate with no failed start date</h2>
        <p className="text-sm text-muted-foreground">
          For each start month the largest rate that lasts the full horizon is found by bisection. The table shows the lowest of those
          rates across all start months, floored to 0.01 percentage point, and the start month that sets it.
        </p>
        <SafemaxTable data={data} />
      </section>

      <section aria-labelledby="method-heading" className="space-y-3">
        <h2 id="method-heading" className="text-2xl font-bold">How we computed it</h2>
        <ul className="list-disc pl-5 space-y-2 text-sm leading-relaxed">
          <li>Initial balance 1. The annual withdrawal equals the withdrawal rate times the initial balance and stays constant in real (inflation-adjusted) terms.</li>
          <li>One twelfth of the annual withdrawal is taken at the start of each month, then the remainder earns that month&apos;s return.</li>
          <li>The mix is rebalanced to the stated stock share every month; the remainder is a constant-maturity 10-year Treasury bond.</li>
          <li>Stock return per month = (price + dividend / 12) / previous price, divided by the CPI change.</li>
          <li>Bond return per month = price of a 10-year par bond bought at the previous month&apos;s yield and repriced at the current yield with 9 years 11 months left, plus one twelfth of the coupon, divided by the CPI change. The price compounds twice a year: half the coupon and half the yield over 19 5/6 half-years.</li>
          <li>A start date succeeds when the balance stays above zero at every withdrawal. No terminal balance is required.</li>
          <li>Every start month that fits the horizon is tested, from {mainVariant.firstReturn}. The last return month is {mainVariant.lastReturn}.</li>
          <li>Fees, taxes and spending changes are not modelled.</li>
        </ul>
        <h3 className="text-lg font-semibold pt-2">Data series</h3>
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-sm border-collapse" data-swr-table="sources">
            <caption className="sr-only">Data series, retrieval date, method and file checksum</caption>
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className="text-left font-semibold py-2 px-4 text-xs uppercase tracking-wide text-muted-foreground">Series</th>
                <th scope="col" className="text-left font-semibold py-2 px-4 text-xs uppercase tracking-wide text-muted-foreground">Retrieved</th>
                <th scope="col" className="text-left font-semibold py-2 px-4 text-xs uppercase tracking-wide text-muted-foreground">Method</th>
                <th scope="col" className="text-left font-semibold py-2 px-4 text-xs uppercase tracking-wide text-muted-foreground">SHA-256 of file</th>
              </tr>
            </thead>
            <tbody>
              {data.sources.map((s) => (
                <tr key={s.id} className="border-b border-border/60 align-top">
                  <th scope="row" className="text-left font-medium py-2 px-4">
                    {s.series}
                    <span className="block text-xs font-normal text-muted-foreground">{s.coverage}</span>
                  </th>
                  <td className="py-2 px-4 tabular-nums">
                    <time dateTime={s.retrievedOn}>{formatIsoDate(s.retrievedOn)}</time>
                  </td>
                  <td className="py-2 px-4">{methodLabel(s.method)}</td>
                  <td className="py-2 px-4 font-mono text-xs break-all">{s.sha256}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-sm text-muted-foreground">
          The stock total-return series reproduces Shiller&apos;s own real total-return column for December 1925 to December 1995 at full
          precision. Against FRED GS10 over {int2(data.checks, 'gs10VsFred', 'months')} overlapping months, the largest difference in the 10-year rate
          is {fixed(data.checks, 'gs10VsFred', 'maxAbsDiffPctPoints', 2)} percentage points. Against FRED CPIAUCNS over{' '}
          {int2(data.checks, 'cpiVsFredCpiaucns', 'months')} overlapping months, the largest relative difference in the CPI is{' '}
          {pct2(data.checks, 'cpiVsFredCpiaucns', 'maxRelDiff')}, in {monthName(data.checks, 'cpiVsFredCpiaucns', 'maxRelDiffMonth')}.
          Shiller&apos;s own bond column compounds monthly, and the bond monthly factor differs from it by up to{' '}
          {pct1(data.checks, 'bondMonthlyFactorMaxAbsDiffVsShillerColumn')} in a single month.
        </p>
      </section>

      <section aria-labelledby="limits-heading" className="space-y-3">
        <h2 id="limits-heading" className="text-2xl font-bold">Sample size and limits</h2>
        <p className="text-sm text-muted-foreground">
          Start months close together share years, so the tested windows are not independent samples.
        </p>
        <SampleTable data={data} />
        <ul className="list-disc pl-5 space-y-2 text-sm leading-relaxed">
          <li>The data are U.S. market data.</li>
          <li>Shiller&apos;s stock price is the average of a month&apos;s daily closing prices, not the price on a day you could buy or sell. His monthly dividends are interpolated from quarterly totals, and from yearly ones before 1926.</li>
          <li>The bond series is a constant-maturity 10-year proxy with no credit risk and no transaction costs.</li>
          <li>Withdrawals are fixed in real terms; no spending rule adjusts to market results.</li>
        </ul>
      </section>

      <section aria-labelledby="published-heading" className="space-y-4">
        <h2 id="published-heading" className="text-2xl font-bold">Comparison windows used in earlier studies</h2>
        <p className="text-sm leading-relaxed">
          Bengen published withdrawal-rate research in the October 1994 issue of the Journal of Financial Planning [3]. It used yearly
          returns from 1926 in the 1992 Ibbotson yearbook, with intermediate-term Treasury notes as the bonds. The Trinity study was
          published in the AAII Journal in February 1998 [4]; its design was returns {String(aaiiDesign.value)}, with long-term
          corporate bonds. Neither study&apos;s success rates or withdrawal rates are reprinted here.
        </p>
        <p className="text-sm leading-relaxed">
          The tables below are FIREPath&apos;s own calculation over 1926 to 1995 and 1926 to 1992. They use the 10-year Treasury series
          described above, so they do not repeat either study. Rows with calendar-year start dates take the whole year&apos;s withdrawal on
          January 1 and rebalance once a year. Rows with monthly start dates follow the method above.
        </p>
        {sameWindowFull.map((id) => {
          const v = data.variants.find((x) => x.id === id)!;
          return (
            <div key={id} className="space-y-2">
              <h3 className="text-lg font-semibold">
                FIREPath recomputation: returns {v.firstReturn} to {v.lastReturn}, 30 years, {v.frequency === 'annual' ? 'calendar-year' : 'monthly'} start dates
              </h3>
              <SameWindowSuccessTable data={data} variant={id} />
            </div>
          );
        })}
        <div className="space-y-2">
          <h3 className="text-lg font-semibold">FIREPath recomputation: highest withdrawal rate, returns 1926 to 1992, 30 years</h3>
          <SameWindowSafemaxTable data={data} />
        </div>
      </section>

      <section aria-labelledby="download-heading" className="rounded-xl border bg-card p-6 space-y-3">
        <h2 id="download-heading" className="text-xl font-semibold">Download the data</h2>
        <p className="text-sm text-muted-foreground">
          The success rates and highest rates above in one CSV file, with units in the column names and the withdrawal frequency of each row.
          Free to cite with credit to FIREPath.
        </p>
        <a
          href="/swr-backtest.csv"
          className="inline-flex items-center rounded-md border px-3 py-1.5 text-xs font-medium underline underline-offset-2 hover:shadow-md transition-shadow duration-150"
        >
          swr-backtest.csv
        </a>
        <p className="text-xs text-muted-foreground">
          Cite as: {PUBLISHER.name}, Safe Withdrawal Rate Backtest, generated {data.generatedOn}, {SITE_URL}{PATH}
        </p>
      </section>

      <p className="text-xs text-muted-foreground border-t border-border pt-4">
        Related: <Link href="/fire-guide" className="underline underline-offset-2">The Complete FIRE Guide</Link>,{' '}
        <Link href="/methodology" className="underline underline-offset-2">How We Calculate</Link>,{' '}
        <Link href="/fire-statistics" className="underline underline-offset-2">FIRE Target Scenarios</Link>,{' '}
        <Link href="/guide" className="underline underline-offset-2">FIRE Guides</Link>.
      </p>

      <DisclaimerBanner />
      <SourcesReferences sources={SOURCES} />
    </div>
  );
}

function fixed(checks: Record<string, unknown>, key: string, field: string, digits: number): string {
  return (checks[key] as Record<string, number>)[field].toFixed(digits);
}

function pct2(checks: Record<string, unknown>, key: string, field: string): string {
  return `${((checks[key] as Record<string, number>)[field] * 100).toFixed(2)}%`;
}

function monthName(checks: Record<string, unknown>, key: string, field: string): string {
  const [year, month] = (checks[key] as Record<string, string>)[field].split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

function pct1(checks: Record<string, unknown>, key: string): string {
  return `${((checks[key] as number) * 100).toFixed(1)}%`;
}

function int2(checks: Record<string, unknown>, key: string, field: string): string {
  const value = (checks[key] as Record<string, number>)[field];
  return value.toLocaleString('en-US');
}
