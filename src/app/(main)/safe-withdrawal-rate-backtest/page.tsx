import type { Metadata } from 'next';
import { methodLabel } from '@/lib/seo/source-log';
import { ArticleSection } from '@/components/common/article-section';
import { ChartFigure } from '@/components/common/chart-figure';
import { DataTable, TwoLines } from '@/components/common/data-table';
import { DisclaimerBanner } from '@/components/common/disclaimer-banner';
import { NextStep } from '@/components/common/next-step';
import { PageHeader } from '@/components/common/page-header';
import { WithContents } from '@/components/common/page-contents';
import { SourcesReferences, type SourceItem } from '@/components/common/sources-references';
import { swrBacktestDatasetJsonLd } from '@/components/common/json-ld';
import { getPageLastModified } from '@/lib/content-pages';
import { ledgerRead } from '@/lib/data/source-ledger';
import {
  MAIN_VARIANT,
  SAME_WINDOW_VARIANTS,
  SWR_BACKTEST as data,
  backtestDescription,
  backtestAnswer,
  backtestLead,
  backtestTitle,
  horizonsOf,
  longRetirementAnswer,
  longRetirementHeading,
  monthName,
  ratesOf,
  safemaxCell,
} from '@/lib/data/swr-backtest';
import { fireGuideNextSteps, healthcareNextSteps, type NextStepItem } from '@/lib/next-steps';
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

const CONTENTS = [
  { id: 'long-retirement-heading', label: `A ${longHorizon}-year retirement` },
  { id: 'success-heading', label: 'Success by withdrawal rate' },
  { id: 'safemax-heading', label: 'Highest rate with no failure' },
  { id: 'method-heading', label: 'How it was computed' },
  { id: 'limits-heading', label: 'What this cannot show' },
  { id: 'published-heading', label: 'The years earlier studies used' },
  { id: 'download-heading', label: 'Download the data' },
];

const [calculatorStep] = fireGuideNextSteps();
const [, , guideStep] = healthcareNextSteps();
const NEXT_STEPS: NextStepItem[] = [
  calculatorStep,
  { slot: 'formula', href: '/methodology', path: '/methodology', title: 'How We Calculate', reason: 'FIRE formulas and cited data sources.' },
  {
    slot: 'scenarios',
    href: '/fire-statistics',
    path: '/fire-statistics',
    title: 'FIRE Target Scenarios',
    reason: 'Amounts by FIRE type and withdrawal rate.',
  },
  guideStep,
];

const SOURCES: SourceItem[] = [
  {
    id: 1,
    label: 'Robert J. Shiller, U.S. stock market data (shillerdata.com)',
    url: 'https://shillerdata.com/',
    note: 'Monthly S&P Composite price, dividend, CPI and 10-year rate.',
  },
  {
    id: 2,
    label: 'Board of Governors of the Federal Reserve System, H.15 Selected Interest Rates',
    url: 'https://www.federalreserve.gov/releases/h15/',
    note: 'Cross-check of the 10-year rate column.',
  },
  {
    id: 3,
    label: 'Bengen, Journal of Financial Planning, October 1994 (FPA reprint)',
    url: 'https://www.financialplanningassociation.org/sites/default/files/2021-04/MAR04%20Determining%20Withdrawal%20Rates%20Using%20Historical%20Data.pdf',
    note: 'Study design read; its results are not reprinted.',
  },
  {
    id: 4,
    label: 'AAII Journal, February 1998: Retirement Savings, Choosing a Withdrawal Rate That Is Sustainable',
    url: 'https://www.aaii.com/journal/article/retirement-savings-choosing-a-withdrawal-rate-that-is-sustainable',
    note: 'Study design read; its Table 1 is an image and was not read.',
  },
];

export default function SafeWithdrawalRateBacktestPage() {
  const lead = backtestAnswer(data);
  const jsonLd = safeJsonLd(
    swrBacktestDatasetJsonLd({
      dateModified: lastModified,
      description: backtestLead(data),
      image: chartPath(chart),
      temporalCoverage: `${mainVariant.firstReturn}/${mainVariant.lastReturn}`,
    }),
  );

  return (
    <div className="mx-auto max-w-6xl px-4 pt-5 sm:pt-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <PageHeader
        title={`How safe is a ${data.fixedRate.ratePct}% withdrawal rate?`}
        crumbs={[{ name: 'Safe Withdrawal Rate Backtest', path: PATH }]}
        updated={lastModified}
      >
        <p>{lead.answer}</p>
        <p className="mt-2 max-w-note text-sm text-muted-foreground">
          {lead.count} The figures describe the past. They are not a forecast and not a guarantee of future results, and they are not
          personalized advice.
        </p>
      </PageHeader>

      <WithContents items={CONTENTS}>
        <ArticleSection id="long-retirement-heading" heading={longRetirementHeading(data)}>
          <p>{longRetirementAnswer(data)}</p>
          <ChartFigure chart={chart} />
          <p className="text-sm text-muted-foreground">
            Many of those start months share the same years: the data hold {separatePeriods} separate {longHorizon}-year periods.
          </p>
        </ArticleSection>

        <ArticleSection id="success-heading" heading="Success rate by withdrawal rate">
          <p>
            Each cell is the share of historical monthly start dates whose balance stayed above zero for the whole horizon. Withdrawal
            rates run from {rates[0].toFixed(2)}% to {rates[rates.length - 1].toFixed(2)}% of the starting balance in steps of{' '}
            {(rates[1] - rates[0]).toFixed(2)}%. The CSV file below has the number of start dates behind each share.
          </p>
          {horizons.map((h) => (
            <div key={h} className="space-y-3 pt-4">
              <h3 className="text-lg font-semibold">{h}-year horizon</h3>
              <SuccessTable data={data} horizon={h} />
            </div>
          ))}
          <div className="space-y-3 pt-4">
            <h3 className="max-w-read text-lg font-semibold">Start years that ran out of money at {data.fixedRate.ratePct}%</h3>
            <p className="max-w-note text-sm text-muted-foreground">
              The number in brackets is how many months of those years were a failing start. The last column is the start month whose
              money lasted the shortest time, and how long the withdrawals were paid in full.
            </p>
            <FailedStartsTable data={data} />
          </div>
        </ArticleSection>

        <ArticleSection id="safemax-heading" heading="Highest withdrawal rate with no failed start date">
          <p>
            For each start month the largest rate that lasts the full horizon is found by bisection. The table shows the lowest of
            those rates across all start months, floored to 0.01 percentage point, and the start month that sets it.
          </p>
          <SafemaxTable data={data} />
        </ArticleSection>

        <ArticleSection id="method-heading" heading="How we computed it">
          <ul className="list-disc space-y-2 pl-5">
            <li>Initial balance 1. The annual withdrawal equals the withdrawal rate times the initial balance and stays constant in real (inflation-adjusted) terms.</li>
            <li>One twelfth of the annual withdrawal is taken at the start of each month, then the remainder earns that month&apos;s return.</li>
            <li>The mix is rebalanced to the stated stock share every month; the remainder is a constant-maturity 10-year Treasury bond.</li>
            <li>Stock return per month = (price + dividend / 12) / previous price, divided by the CPI change.</li>
            <li>Bond return per month = price of a 10-year par bond bought at the previous month&apos;s yield and repriced at the current yield with 9 years 11 months left, plus one twelfth of the coupon, divided by the CPI change. The price compounds twice a year: half the coupon and half the yield over 19 5/6 half-years.</li>
            <li>A start date succeeds when the balance stays above zero at every withdrawal. No terminal balance is required.</li>
            <li>Every start month that fits the horizon is tested, from {monthName(mainVariant.firstReturn)}. The last return month is {monthName(mainVariant.lastReturn)}.</li>
            <li>Fees, taxes and spending changes are not modelled.</li>
          </ul>
          <h3 className="pt-8 text-lg font-semibold">Data series</h3>
          <DataTable
            id="sources"
            caption="Data series, retrieval date, method and file checksum"
            headers={['Series', 'Retrieved', 'Method', 'SHA-256 of file']}
            rows={data.sources.map((s) => [
              <TwoLines key="series" value={s.series} note={s.coverage.replace(/\d{4}-\d{2}/g, monthName)} />,
              <time key="read" dateTime={s.retrievedOn}>{formatIsoDate(s.retrievedOn)}</time>,
              methodLabel(s.method),
              <span key="sum" className="block break-all text-left text-sm">{s.sha256}</span>,
            ])}
          />
          <p>
            The stock total-return series reproduces Shiller&apos;s own real total-return column for December 1925 to December 1995 at
            full precision. Against the Federal Reserve&apos;s H.15 release over {int2(data.checks, 'tenYearVsFed', 'months')}{' '}
            overlapping months, the largest difference in the 10-year rate is {fixed(data.checks, 'tenYearVsFed', 'maxAbsDiffPctPoints', 2)}{' '}
            percentage points. Shiller&apos;s own bond column compounds monthly, and the bond monthly factor differs from it by up
            to {pct1(data.checks, 'bondMonthlyFactorMaxAbsDiffVsShillerColumn')} in a single month.
          </p>
        </ArticleSection>

        <ArticleSection id="limits-heading" heading="What this backtest cannot show">
          <p>Start months close together share years, so the tested windows are not independent samples.</p>
          <SampleTable data={data} />
          <ul className="list-disc space-y-2 pl-5">
            <li>The data are U.S. market data.</li>
            <li>Shiller&apos;s stock price is the average of a month&apos;s daily closing prices, not the price on a day you could buy or sell. His monthly dividends are interpolated from quarterly totals, and from yearly ones before 1926.</li>
            <li>The bond series is a constant-maturity 10-year proxy with no credit risk and no transaction costs.</li>
            <li>Withdrawals are fixed in real terms; no spending rule adjusts to market results.</li>
          </ul>
        </ArticleSection>

        <ArticleSection id="published-heading" heading="The same test on the years earlier studies used">
          <p>
            Bengen published withdrawal-rate research in the October 1994 issue of the Journal of Financial Planning [3]. It used
            yearly returns from 1926 in the 1992 Ibbotson yearbook, with intermediate-term Treasury notes as the bonds. The Trinity
            study was published in the AAII Journal in February 1998 [4]; its design was returns {String(aaiiDesign.value)}, with
            long-term corporate bonds. Neither study&apos;s success rates or withdrawal rates are reprinted here.
          </p>
          <p>
            The tables below are FIREPath&apos;s own calculation over 1926 to 1995 and 1926 to 1992. They use the 10-year Treasury
            series described above, so they do not repeat either study. Rows with calendar-year start dates take the whole year&apos;s
            withdrawal on January 1 and rebalance once a year. Rows with monthly start dates follow the method above.
          </p>
          {sameWindowFull.map((id) => {
            const v = data.variants.find((x) => x.id === id)!;
            return (
              <div key={id} className="space-y-3 pt-4">
                <h3 className="max-w-read text-lg font-semibold">
                  FIREPath recomputation: returns {monthName(v.firstReturn)} to {monthName(v.lastReturn)}, 30 years,{' '}
                  {v.frequency === 'annual' ? 'calendar-year' : 'monthly'} start dates
                </h3>
                <SameWindowSuccessTable data={data} variant={id} />
              </div>
            );
          })}
          <div className="space-y-3 pt-4">
            <h3 className="max-w-read text-lg font-semibold">FIREPath recomputation: highest withdrawal rate, returns 1926 to 1992, 30 years</h3>
            <SameWindowSafemaxTable data={data} />
          </div>
        </ArticleSection>

        <ArticleSection id="download-heading" heading="Download the data">
          <p>
            The success rates and highest rates above in one CSV file, with units in the column names and the withdrawal frequency of
            each row. Free to cite with credit to FIREPath.
          </p>
          <a
            href="/swr-backtest.csv"
            className="inline-flex min-h-11 items-center rounded-sm underline underline-offset-4 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            swr-backtest.csv
          </a>
          <p className="text-sm break-words text-muted-foreground">
            Cite as: {PUBLISHER.name}, Safe Withdrawal Rate Backtest, generated {formatIsoDate(data.generatedOn)}, {SITE_URL}{PATH}
          </p>
        </ArticleSection>

        <NextStep items={NEXT_STEPS} />
        <DisclaimerBanner />
        <SourcesReferences sources={SOURCES} />
      </WithContents>
    </div>
  );
}

function fixed(checks: Record<string, unknown>, key: string, field: string, digits: number): string {
  return (checks[key] as Record<string, number>)[field].toFixed(digits);
}

function pct1(checks: Record<string, unknown>, key: string): string {
  return `${((checks[key] as number) * 100).toFixed(1)}%`;
}

function int2(checks: Record<string, unknown>, key: string, field: string): string {
  const value = (checks[key] as Record<string, number>)[field];
  return value.toLocaleString('en-US');
}
