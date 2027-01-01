import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticleSection, Cite } from '@/components/common/article-section';
import { CreditBars } from '@/components/common/credit-bars';
import { IncomeThatCounts } from '@/components/common/income-that-counts';
import { DataTable } from '@/components/common/data-table';
import { DisclaimerBanner } from '@/components/common/disclaimer-banner';
import { NextStep } from '@/components/common/next-step';
import { WithContents } from '@/components/common/page-contents';
import { PageHeader } from '@/components/common/page-header';
import { SourcesReferences, type SourceItem } from '@/components/common/sources-references';
import { getPageLastModified } from '@/lib/content-pages';
import {
  BACK_TEST,
  CHART_PERCENTS,
  CHECKED_ON,
  CPI_2026_MONTHS,
  CREDIT_MULTIPLE,
  DECEMBER_RANGE,
  ESTIMATE_2027,
  ESTIMATE_2027_ALASKA,
  ESTIMATE_2027_HAWAII,
  GUIDELINE_NOTICES,
  HOUSEHOLD_SIZES,
  NEXT_CPI_DAY,
  OFFICIAL_2026,
  OFFICIAL_2026_ALASKA,
  OFFICIAL_2026_HAWAII,
  PROGRAM_LIMITS,
  THRESHOLDS_2025,
  guidelineFor,
  guidelineFrom,
  priceFactor2026,
  type Guideline,
} from '@/lib/data/poverty-guidelines';
import { ledgerNumber, ledgerRead } from '@/lib/data/source-ledger';
import { povertyGuidelineNextSteps } from '@/lib/next-steps';
import { buildMeta } from '@/lib/seo';
import { WORK_LOOKBACK } from '@/lib/seo/healthcare-facts';
import { formatCurrencyFull, formatIsoDate } from '@/lib/utils/format';

const PATH = '/poverty-guidelines-2027';
const usd = formatCurrencyFull;
const nextReport = formatIsoDate(NEXT_CPI_DAY);
const medicaidPct = ledgerNumber('healthcare-gov-medicaid-138');
const creditPct = CREDIT_MULTIPLE * 100;
const people = (n: number) => (n === 1 ? '1 person' : `${n} people`);
const share = (g: Guideline, n: number, pct: number) => usd(Math.round((guidelineFor(g, n) * pct) / 100));
const credit = (g: Guideline, n: number) => share(g, n, creditPct);
const medicaid = (g: Guideline, n: number) => share(g, n, medicaidPct);

const lags = GUIDELINE_NOTICES.map((n) => (Date.parse(n.printed) - Date.parse(n.appliesFrom)) / 86_400_000);
const years = GUIDELINE_NOTICES.map((n) => n.year);
const factor = priceFactor2026();
const average2025 = ledgerNumber('bls-cpi-u-average-2025');
const november = CPI_2026_MONTHS[CPI_2026_MONTHS.length - 1];

export const metadata: Metadata = buildMeta({
  title: 'When Will the 2027 Federal Poverty Guidelines Come Out?',
  description: `HHS has set no day; it usually issues them in late January. Our unofficial 2027 estimate (48 states and D.C.): ${usd(ESTIMATE_2027.one)} for one person, ${usd(ESTIMATE_2027.four)} for four.`,
  path: PATH,
  ogType: 'article',
});

const CONTENTS = [
  { id: 'estimate-heading', label: 'Our 2027 estimate' },
  { id: 'chart-heading', label: `${CHART_PERCENTS[0]}% to ${CHART_PERCENTS[CHART_PERCENTS.length - 1]}%` },
  { id: 'programs-heading', label: 'Limits by program' },
  { id: 'medicaid-heading', label: 'The Medicaid line' },
  { id: 'credit-heading', label: 'The line for 2027 plans' },
  { id: 'dates-heading', label: 'Past release dates' },
  { id: 'method-heading', label: 'How we worked it out' },
  { id: 'alaska-hawaii-heading', label: 'Alaska and Hawaii' },
  { id: 'plan-heading', label: 'What you can check now' },
];

const source = (id: number, ledgerId: string, label: string, note: string): SourceItem => ({ id, label, url: ledgerRead(ledgerId).sourceUrl, note });

const SOURCES: SourceItem[] = [
  source(1, 'hhs-guidelines-every-january', 'HHS (ASPE): questions about the poverty guidelines', 'When they are published and what they are built from.'),
  source(2, 'bls-cpi-u-average-2025', 'HHS (ASPE): 2026 poverty guidelines computations', 'The steps, and the 2025 price average.'),
  source(3, 'hhs-2026-poverty-line-step', 'HHS (ASPE): poverty guidelines since 1982', 'The 2026 amounts and the amount for each extra person.'),
  source(4, 'census-2025-threshold-4', 'Census Bureau: Poverty in the United States, 2025', 'Average poverty thresholds for 2025.'),
  source(5, 'bls-cpi-december-2026-release', 'Bureau of Labor Statistics: CPI release schedule', 'The day of the December 2026 report.'),
  source(6, 'bls-cpi-u-2026-11', 'Bureau of Labor Statistics: CPI-U monthly values', 'January to November 2026.'),
  source(7, 'hhs-2026-poverty-line-1', 'HealthCare.gov: federal poverty level', 'Which year each program uses.'),
  source(8, 'irs-ptc-newest-guidelines', 'IRS: questions on the premium tax credit', 'Which guidelines a year’s plans use.'),
  source(9, 'cfr-medicaid-monthly-income', '42 CFR 435.603', 'The income Medicaid looks at.'),
  source(10, 'cms-noncitizen-credit-2027', 'CMS: noncitizens and Marketplace savings from 2027', 'Who can still get the credit.'),
  source(11, 'nj-state-savings-2027', 'New Jersey Department of Banking and Insurance', 'State savings for 2027 plans.'),
  source(12, 'cfr-snap-130', '7 CFR 273.9', 'The income limits of SNAP and when they change.'),
  source(13, 'uscis-2026-guidelines-start', 'USCIS: Form I-864P', 'The day the 2026 figures came into use for affidavits of support.'),
  source(14, 'irs-ptc-other-bars', 'IRS: eligibility for the premium tax credit', 'What rules out the credit besides income.'),
  source(15, 'irs-p974-post-employment', 'IRS Publication 974', 'What enrolling in a job, COBRA or retiree plan does to the credit.'),
  source(16, 'healthcare-gov-medicare-savings-end', 'HealthCare.gov: changing from the Marketplace to Medicare', 'When Marketplace savings end.'),
  source(17, 'healthcare-gov-income-kinds', 'HealthCare.gov: income to include', 'Gains, dividends, interest and Social Security count.'),
  source(18, 'irs-roth-conversion-taxable', 'IRS: questions on IRAs', 'The tax on a Roth conversion.'),
  source(19, 'cms-medicaid-lookback', 'CMS bulletin, December 8, 2025', 'The months the Medicaid work requirement looks at.'),
  source(20, 'healthcare-gov-withdrawals-income', 'HealthCare.gov: health coverage for retirees', 'IRA and 401(k) withdrawals as income.'),
  source(21, 'healthcare-gov-roth-income', 'HealthCare.gov: what to include as income', 'Roth withdrawals that do not count.'),
  source(22, 'hhs-guidelines-percent-charts', 'HHS (ASPE): questions about percentages of the guidelines', 'There is no official chart, and each program rounds its own way.'),
  source(23, 'cfr-affidavit-125', '8 CFR 213a.2', 'The income a sponsor needs.'),
  source(24, 'cfr-affidavit-first-day', '8 CFR 213a.1', 'When new figures count for an affidavit of support.'),
  source(25, 'fr-school-meals-130-185', 'Federal Register, April 9, 2026: school meals', 'Limits for free and reduced-price meals.'),
  source(26, 'fr-wic-185', 'Federal Register, April 29, 2026: WIC', 'The WIC limit.'),
  source(27, 'cfr-wic-july', '7 CFR 246.7', 'The last day for WIC to move to new figures.'),
  source(28, 'cfr-extra-help-150', '42 CFR 423.773', 'The limit for Extra Help.'),
  source(29, 'cfr-weatherization-200', '10 CFR 440.22', 'The limit for weatherization help.'),
  source(30, 'cfr-silver-savings-250', '45 CFR 155.305', 'The limit for extra savings on Silver plans.'),
];

export default function PovertyGuidelines2027Page() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-5 sm:pt-10">
      <PageHeader
        title="When will the 2027 federal poverty guidelines come out?"
        crumbs={[{ name: '2027 poverty guidelines', path: PATH }]}
        updated={getPageLastModified(PATH)}
      >
        <p>
          As of {formatIsoDate(CHECKED_ON)}, the U.S. Department of Health and Human Services (HHS) had not published the 2027 poverty
          guidelines, often called the federal poverty level (FPL), or named a day. It <Cite id="hhs-guidelines-every-january">usually issues them in late January</Cite>.
        </p>
        <p className="mt-2">
          Our estimate for 2027, not an official figure, is {usd(ESTIMATE_2027.one)} for one person and {usd(ESTIMATE_2027.four)} for a
          family of four in the 48 states and D.C. The official 2026 figures are {usd(OFFICIAL_2026.one)} and {usd(OFFICIAL_2026.four)}.
        </p>
        <p className="mt-2 max-w-note text-sm text-muted-foreground">
          Buying a 2027 plan on HealthCare.gov or your state&apos;s marketplace? Its income limits use the 2026 figures, so you do not need
          to wait. HHS posts new figures on <Cite id="hhs-2026-poverty-line-step">its poverty guidelines page</Cite>.
        </p>
      </PageHeader>

      <WithContents items={CONTENTS}>
        <ArticleSection id="estimate-heading" heading={`We estimate ${usd(ESTIMATE_2027.one)} for one person in 2027`}>
          <p>
            The 2027 amounts are FIREPath&apos;s estimate, not official figures. The 2026 amounts are{' '}
            <Cite id="hhs-2026-poverty-line-step">the official ones</Cite>.
          </p>
          <DataTable
            caption="Yearly poverty guideline by household size, 48 states and D.C."
            headers={['Household', '2026 (official)', '2027 (our estimate)']}
            rows={HOUSEHOLD_SIZES.map((n) => [
              people(n),
              usd(guidelineFor(OFFICIAL_2026, n)),
              usd(guidelineFor(ESTIMATE_2027, n)),
            ])}
          />
          <p>
            For each person above eight, add {usd(OFFICIAL_2026.step)} to the 2026 guideline or {usd(ESTIMATE_2027.step)} to our 2027
            estimate.
          </p>
        </ArticleSection>

        <ArticleSection
          id="chart-heading"
          heading={`${CHART_PERCENTS[0]}% to ${CHART_PERCENTS[CHART_PERCENTS.length - 1]}% of the guideline, on the 2026 amounts`}
        >
          <p>
            Many programs set their income limit at a percentage of the guideline. HHS{' '}
            <Cite id="hhs-guidelines-percent-charts">does not make an official chart of percentages</Cite>. FIREPath multiplied the official
            2026 amounts, the newest there are, and rounded to the dollar. A program can round another way.
          </p>
          <div className="grid gap-x-12 gap-y-6 max-[359px]:text-sm md:grid-cols-2 max-[359px]:[&_td]:pl-2 max-[359px]:[&_th+th]:pl-2">
            {[CHART_PERCENTS.slice(0, 3), CHART_PERCENTS.slice(3)].map((percents) => (
              <DataTable
                key={percents[0]}
                caption={`${percents[0]}%, ${percents[1]}% and ${percents[2]}% of the 2026 poverty guideline, per year, 48 states and D.C.`}
                headers={['People', ...percents.map((pct) => `${pct}%`)]}
                rows={HOUSEHOLD_SIZES.map((n) => [n, ...percents.map((pct) => share(OFFICIAL_2026, n, pct))])}
              />
            ))}
          </div>
          <p>
            Divide by 12 for a month. The lines at {medicaidPct}% and {creditPct}% have tables of their own below, beside our 2027 estimate.
          </p>
        </ArticleSection>

        <ArticleSection id="programs-heading" heading="Each program has its own percentage and its own first day for the 2027 figures">
          <DataTable
            caption="Federal income limits tied to the poverty guideline"
            headers={['Program', 'Income limit', 'First day of the 2027 figures']}
            rows={PROGRAM_LIMITS.map((p) => [
              p.program.split(/(\(Form I-864\))/).map((part, i) =>
                i === 1 ? (
                  <span key={i} className="whitespace-nowrap">
                    {part}
                  </span>
                ) : (
                  part
                ),
              ),
              <Cite key="limit" id={p.limitSource}>
                {p.limit}
              </Cite>,
              p.firstDaySource ? (
                <Cite key="day" id={p.firstDaySource}>
                  {p.firstDay}
                </Cite>
              ) : (
                p.firstDay
              ),
            ])}
          />
          <ul className="list-disc space-y-2 pl-5">
            <li>
              A SNAP household with someone 60 or older, or disabled, goes by income after deductions, and{' '}
              <Cite id="cfr-snap-130">its line is 100%</Cite>.
            </li>
            <li>
              A sponsor on active duty in the armed forces needs <Cite id="cfr-affidavit-125">100%, not 125%</Cite>, for a spouse or child.
              USCIS used the 2026 figures{' '}
              <Cite id="uscis-2026-guidelines-start">from {formatIsoDate(String(ledgerRead('uscis-2026-guidelines-start').value))}</Cite>.
            </li>
            <li>Each program also has its own rules on who belongs to the household and which income counts.</li>
          </ul>
        </ArticleSection>

        <ArticleSection id="medicaid-heading" heading="Medicaid goes by the 2026 line until the new figures are in use">
          <p>
            In <Cite id="healthcare-gov-medicaid-138">states that expanded Medicaid</Cite> to cover more low-income adults, an adult with
            income below about {medicaidPct}% of the poverty line can generally get it. The other states do not use this line.
          </p>
          <DataTable
            caption={`${medicaidPct}% of the yearly poverty guideline, 48 states and D.C.`}
            headers={['Household', '2026 line', '2027 line (our estimate)']}
            rows={HOUSEHOLD_SIZES.map((n) => [people(n), medicaid(OFFICIAL_2026, n), medicaid(ESTIMATE_2027, n)])}
          />
          <p>
            When you apply, Medicaid looks at your <Cite id="cfr-medicaid-monthly-income">current monthly income</Cite>, so divide the line
            by 12. It <Cite id="healthcare-gov-fpl-years">uses the newest guidelines</Cite>, so the line moves once the 2027 figures are in
            use.
          </p>
          <p>
            From January 1, 2027, many adults under 65 also have to meet{' '}
            <Link href="/healthcare-bridge#work-rule-heading" className="underline underline-offset-4 hover:text-primary">
              a work requirement
            </Link>{' '}
            to get or keep this coverage. <Cite id="cms-medicaid-lookback">{WORK_LOOKBACK}</Cite>
          </p>
        </ArticleSection>

        <ArticleSection id="credit-heading" heading="The income line for 2027 Marketplace plans is already set">
          <p>
            Household income from 100% to {creditPct}% of the poverty line can qualify for the{' '}
            <Cite id="irs-ptc-income-range">premium tax credit</Cite>, which lowers what you pay each month for a plan from HealthCare.gov or
            your state&apos;s marketplace. A year&apos;s plans use{' '}
            <Cite id="irs-ptc-newest-guidelines">the newest guidelines on the first day of open enrollment</Cite>. For 2027 plans those are
            the 2026 guidelines, so the 2027 figures will not change your 2027 credit. They should set the lines for 2028 plans, if the law
            stays the same.
          </p>
          <DataTable
            caption={`Yearly income at ${creditPct}% of the poverty line, 48 states and D.C.`}
            headers={['Household', '2027 plans (set)', '2028 plans (our estimate)']}
            rows={HOUSEHOLD_SIZES.map((n) => [people(n), credit(OFFICIAL_2026, n), credit(ESTIMATE_2027, n)])}
          />
          <p>
            This is the federal credit. Some states add help of their own above the line, such as{' '}
            <Cite id="nj-state-savings-2027">New Jersey, up to {ledgerNumber('nj-state-savings-2027')}%</Cite>.
          </p>
          <p>
            Income below 100% can also mean no credit. In a state that does not give adults Medicaid for low income alone, an adult below
            the line generally gets <Cite id="healthcare-gov-coverage-gap">neither Medicaid on income nor savings</Cite>. Apply anyway:
            children, pregnancy and disability have other rules.
          </p>
          <p>
            <CreditBars />
          </p>
        </ArticleSection>

        <ArticleSection id="dates-heading" heading="Since 2020 HHS has dated each new set from the day of the December inflation report">
          <p>
            HHS says it usually issues the guidelines{' '}
            <Cite id="hhs-guidelines-every-january">in late January, after the December Consumer Price Index</Cite> (CPI). The next CPI
            report is <Cite id="bls-cpi-december-2026-release">due {nextReport}</Cite>.
          </p>
          <DataTable
            caption={`Poverty guideline notices, ${years[years.length - 1]} to ${years[0]}`}
            headers={['Guidelines for', 'CPI report, and first day the figures apply', 'Printed in the Federal Register']}
            rows={GUIDELINE_NOTICES.map((n) => [
              String(n.year),
              <time key="applies" dateTime={n.appliesFrom}>
                {formatIsoDate(n.appliesFrom)}
              </time>,
              <Cite key="printed" id={n.ledgerId}>{`${formatIsoDate(n.printed)}, ${n.citation}`}</Cite>,
            ])}
          />
          <p>
            The figures can be posted later than the day they apply from. The printed notice came {Math.min(...lags)} to{' '}
            {Math.max(...lags)} days later, and HealthCare.gov says new rates are{' '}
            <Cite id="healthcare-gov-fpl-years">usually available late January to early February</Cite>.
          </p>
        </ArticleSection>

        <ArticleSection id="method-heading" heading="How we worked out the estimate">
          <p>
            HHS does not start from last year&apos;s guideline. It starts from{' '}
            <Cite id="hhs-guidelines-every-january">the Census Bureau&apos;s poverty thresholds</Cite> and raises them with prices. We
            followed the same steps.
          </p>
          <ol className="list-decimal space-y-2 pl-5">
            <li>
              Prices: the average CPI for 2026 divided by <Cite id="bls-cpi-u-average-2025">the 2025 average that HHS used</Cite>,{' '}
              {average2025}. The December 2026 index is not out, so we set it equal to November&apos;s,{' '}
              <Cite id="bls-cpi-u-2026-11">{november.toFixed(3)}</Cite>. The result is {factor.toFixed(5)}. No index was published for
              October 2025, so the 2025 average covers 11 months.
            </li>
            <li>
              Four people: <Cite id="census-2025-threshold-4">the 2025 threshold</Cite>, {usd(THRESHOLDS_2025.four)}, times that number,
              rounded up to the next $50. The result is {usd(ESTIMATE_2027.four)}.
            </li>
            <li>
              Each person more or fewer: the 2025 threshold for eight people ({usd(THRESHOLDS_2025.eight)}) less the one for one person (
              {usd(THRESHOLDS_2025.one)}), times that number, divided by seven and rounded to the nearest $20. The result is{' '}
              {usd(ESTIMATE_2027.step)}.
            </li>
          </ol>
          <p>The same steps give the published figures for the last three years.</p>
          <DataTable
            caption="Our steps against the published guidelines, one person and four people"
            headers={['Guidelines for', 'Our steps', 'Published']}
            rows={BACK_TEST.map((row) => {
              const ours = guidelineFrom(row.thresholds, row.priceFactor);
              return [String(row.year), `${usd(ours.one)} and ${usd(ours.four)}`, `${usd(row.published.one)} and ${usd(row.published.four)}`];
            })}
          />
          <p>
            Our 2027 estimate stays the same if the December index is anywhere from {DECEMBER_RANGE.from.toFixed(1)} to{' '}
            {DECEMBER_RANGE.to.toFixed(1)}. HHS sets the final figures, and its method or data could change.
          </p>
        </ArticleSection>

        <ArticleSection id="alaska-hawaii-heading" heading="Alaska and Hawaii have their own, higher lines">
          <DataTable
            caption="Yearly poverty guideline and the 2027 savings line, Alaska and Hawaii"
            headers={['Household', '2026 (official)', '2027 (our estimate)', `${creditPct}% line, 2027 plans (set)`]}
            rows={(
              [
                ['Alaska', OFFICIAL_2026_ALASKA, ESTIMATE_2027_ALASKA],
                ['Hawaii', OFFICIAL_2026_HAWAII, ESTIMATE_2027_HAWAII],
              ] as const
            ).flatMap(([state, official, estimate]) => [
              [`${state}, 1 person`, usd(official.one), usd(estimate.one), credit(official, 1)],
              [`${state}, 4 people`, usd(official.four), usd(estimate.four), credit(official, 4)],
              [`${state}, each person more`, usd(official.step), usd(estimate.step), usd(official.step * CREDIT_MULTIPLE)],
            ])}
          />
          <p>
            HHS scales the four-person figure by <Cite id="hhs-alaska-hawaii-scale">1.25 for Alaska and 1.15 for Hawaii</Cite>, and our
            estimate does the same.
          </p>
        </ArticleSection>

        <ArticleSection id="plan-heading" heading="What early retirees can check before the release">
          <ul className="list-disc space-y-2 pl-5">
            <li>
              Compare your 2027 income with the top line. In the 48 states and D.C., the credit ends above {credit(OFFICIAL_2026, 1)} for one
              person and {credit(OFFICIAL_2026, 2)} for two.
            </li>
            <li>
              Look at the bottom line too. In states that did not expand Medicaid, the credit starts at {usd(OFFICIAL_2026.one)} for one
              person and {usd(guidelineFor(OFFICIAL_2026, 2))} for two. In states that did, an adult with income below about{' '}
              {medicaid(OFFICIAL_2026, 1)} or {medicaid(OFFICIAL_2026, 2)} generally gets Medicaid instead of the credit, and those two lines
              rise once the 2027 figures are in use.
            </li>
            <li>
              Count income, not spending. <IncomeThatCounts />
            </li>
            <li>
              Leave some room below the line. If you were paid more credit in advance than your tax return allows, you{' '}
              <Cite id="irs-ptc-repayment">repay all of the difference</Cite>.
            </li>
          </ul>
        </ArticleSection>

        <NextStep items={povertyGuidelineNextSteps()} />
        <DisclaimerBanner />
        <SourcesReferences sources={SOURCES} />
      </WithContents>
    </div>
  );
}
