import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArticleSection, Cite } from '@/components/common/article-section';
import { ChartFigure } from '@/components/common/chart-figure';
import type { ContentsItem } from '@/components/common/page-contents';
import { DataTable, TwoLines } from '@/components/common/data-table';
import { DEFAULT_INPUT, FIRE_MULTIPLIERS, SLIDER_CONFIGS } from '@/constants/fire-defaults';
import { formatDollars, getHsaLimits, getRetirementLimitsState } from '@/lib/data/retirement-limits';
import { ledgerNumber } from '@/lib/data/source-ledger';
import {
  MAIN_VARIANT,
  SWR_BACKTEST,
  failedStarts,
  horizonsOf,
  pct2,
  safemaxCell,
  successCell,
  yearSpans,
} from '@/lib/data/swr-backtest';
import { realReturnOf } from '@/lib/engine/coast-threshold';
import { MEDICARE_ELIGIBILITY_AGE } from '@/lib/engine/healthcare-bridge';
import { savingsRateChart } from '@/lib/seo/charts';
import { hsaSpousesSentence } from '@/lib/seo/healthcare-facts';
import { regularReachSensitivity } from '@/lib/seo/reach-sensitivity';
import { yearsBySavingsRate } from '@/lib/seo/scenario-tables';
import { formatPercent } from '@/lib/utils/format';

const LINK = 'underline underline-offset-4 hover:text-primary';
const usd = formatDollars;
const whole = (rate: number) => `${Math.round(rate * 1000) / 10}%`;

const BALANCED = 50;
const GROWTH = 75;
const RULE = SWR_BACKTEST.fixedRate.ratePct;
const HORIZONS = horizonsOf();
const lasted = (years: number, stocks: number) => pct2(successCell(SWR_BACKTEST, MAIN_VARIANT, years, stocks, RULE).successPct);
const neverFailed = (years: number, stocks: number) => pct2(safemaxCell(SWR_BACKTEST, MAIN_VARIANT, years, stocks).safemaxPct);

const EXAMPLE_SPENDING = DEFAULT_INPUT.annualExpenses;
const TARGET = EXAMPLE_SPENDING / DEFAULT_INPUT.safeWithdrawalRate;

interface GuideSubsection {
  id: string;
  heading: string;
  body: () => ReactNode;
}

interface GuideSection extends GuideSubsection {
  /** The short name in the contents list. */
  label: string;
  sub?: GuideSubsection;
}

function TypesSection() {
  return (
    <>
      <p>
        They differ in how much of today&apos;s spending the portfolio has to pay. Regular FIRE covers all of it, Lean FIRE{' '}
        {whole(FIRE_MULTIPLIERS.lean)} and Fat FIRE {whole(FIRE_MULTIPLIERS.fat)}. Barista FIRE covers {whole(FIRE_MULTIPLIERS.barista)}, and
        part-time work pays the rest. Coast FIRE is the amount that grows into the Regular target by retirement age with no further saving.
      </p>
      <p>
        The percentages are FIREPath&apos;s own choices, not a standard. <Link href="/fire-types" className={LINK}>FIRE Types Explained</Link>{' '}
        has the formula for each type, and <Link href="/fire-statistics" className={LINK}>FIRE Target Scenarios</Link> has the amounts at
        other withdrawal rates and ages.
      </p>
    </>
  );
}

function NumberSection() {
  const range = SLIDER_CONFIGS.find((s) => s.key === 'safeWithdrawalRate')!;
  return (
    <>
      <p>
        Divide your yearly spending by your withdrawal rate. Spending of {usd(EXAMPLE_SPENDING)} at{' '}
        {whole(DEFAULT_INPUT.safeWithdrawalRate)} gives {usd(EXAMPLE_SPENDING)} ÷ {DEFAULT_INPUT.safeWithdrawalRate} = {usd(TARGET)}.
      </p>
      <p>
        FIREPath starts at {whole(DEFAULT_INPUT.safeWithdrawalRate)}, which is an assumption you can set anywhere from {whole(range.min)} to{' '}
        {whole(range.max)}. How long the target takes depends on what you have now, what you add each year and your return after inflation. A{' '}
        {whole(DEFAULT_INPUT.expectedReturn)} return with {whole(DEFAULT_INPUT.inflation)} inflation is (1 + {DEFAULT_INPUT.expectedReturn}) ÷
        (1 + {DEFAULT_INPUT.inflation}) − 1 = {pct2(realReturnOf(DEFAULT_INPUT) * 100)} a year.{' '}
        <Link href="/" className={LINK}>The calculator</Link> does this for all five types at once.
      </p>
    </>
  );
}

function WithdrawalSection() {
  const [short, next] = HORIZONS;
  const long = HORIZONS[HORIZONS.length - 1];
  return (
    <>
      <p>
        It has usually lasted, but less often over a longer retirement. In U.S. data since {SWR_BACKTEST.span.firstDataMonth.slice(0, 4)}, taking{' '}
        {RULE}% in the first year and then raising the amount with inflation lasted {short} years from {lasted(short, GROWTH)} of start months
        with {GROWTH}% stocks, {next} years from {lasted(next, GROWTH)} and {long} years from {lasted(long, GROWTH)}.
      </p>
      <DataTable
        caption={`How often a ${RULE}% withdrawal lasted, and the highest rate that lasted from every start month`}
        headers={[
          'Years of retirement',
          `${RULE}% lasted, ${GROWTH}% stocks`,
          `${RULE}% lasted, ${BALANCED}% stocks`,
          `Highest rate with no failure, ${GROWTH}% stocks`,
          `Highest rate with no failure, ${BALANCED}% stocks`,
        ]}
        rows={HORIZONS.map((h) => [String(h), lasted(h, GROWTH), lasted(h, BALANCED), neverFailed(h, GROWTH), neverFailed(h, BALANCED)])}
      />
      <p>
        These are past results before fees and taxes, and they do not predict yours. The{' '}
        <Link href="/safe-withdrawal-rate-backtest" className={LINK}>Safe Withdrawal Rate Backtest</Link>{' '}
        has the method, the other rates and stock shares, and the data to download. Earlier studies of the same question are William Bengen&apos;s in the{' '}
        <Cite id="bengen-1994-jfp-publication">Journal of Financial Planning</Cite> (October 1994) and the Trinity Study in the{' '}
        <Cite id="aaii-1998-payout-study-design">AAII Journal</Cite> (February 1998).
      </p>
    </>
  );
}

function SequenceSection() {
  const [years] = HORIZONS;
  const { failures, years: starts } = failedStarts(SWR_BACKTEST, years, GROWTH);
  const spans = yearSpans(starts).map(({ first, last }) => (first === last ? `in ${first}` : `from ${first} to ${last}`));
  return (
    <>
      <p>
        It is the risk that bad years come right after you retire. Each withdrawal then sells more shares at low prices, and fewer are left when
        prices recover. The same returns in a different order can leave you with a different result.
      </p>
      <p>
        The backtest shows how concentrated it was. With {GROWTH}% stocks, all {failures} start months that ran out of money within {years} years
        were {spans.join(' or ')}. A first-year rate of {neverFailed(years, GROWTH)} would have lasted from those months too.
      </p>
    </>
  );
}

function SavingsSection() {
  const rows = yearsBySavingsRate();
  const at = (rate: number) => rows.find((r) => r.savingsRate === rate)!.years;
  return (
    <>
      <p>
        By decades. Starting from nothing, saving {whole(0.2)} of take-home pay and spending the rest takes {at(0.2)} years to reach the Regular
        target. Saving {whole(0.5)} takes {at(0.5)} years. The result is the same at any pay, because a higher rate adds more each year and also
        lowers the spending the target has to cover.
      </p>
      <ChartFigure chart={savingsRateChart()} />
      <p>
        Other inputs matter too. The table changes one input at a time and keeps the rest at the calculator&apos;s defaults: age{' '}
        {DEFAULT_INPUT.currentAge}, income of {usd(DEFAULT_INPUT.annualIncome)} before tax, spending of {usd(DEFAULT_INPUT.annualExpenses)}, a
        starting net worth of {usd(DEFAULT_INPUT.currentNetWorth)}, {formatPercent(DEFAULT_INPUT.savingsRate)} of the income saved at the end of
        each year, a {formatPercent(DEFAULT_INPUT.expectedReturn)} return, {formatPercent(DEFAULT_INPUT.inflation)} inflation and a{' '}
        {formatPercent(DEFAULT_INPUT.safeWithdrawalRate)} safe withdrawal rate. Income tax has to come out of what is left after saving and
        spending.
      </p>
      <DataTable
        caption="Age at which the Regular FIRE target is reached when one input changes"
        headers={['Input', 'Value', 'Age at the Regular target']}
        rows={regularReachSensitivity().map((r) => [r.label, r.isDefault ? <TwoLines key="value" value={r.valueText} note="default" /> : r.valueText, r.reachAge === null ? 'After 80' : String(r.reachAge)])}
      />
    </>
  );
}

function EarlyAccessSection() {
  return (
    <>
      <p>
        Yes, but the taxable part usually carries{' '}
        <Cite id="irs-early-distribution-tax">a {ledgerNumber('irs-early-distribution-tax')}% additional tax</Cite> on top of income tax. These
        four exceptions can help when you stop work early.
      </p>
      <ul className="list-disc space-y-2 pl-5">
        <li>
          <strong className="font-medium">Leaving your job at {ledgerNumber('irs-separation-at-55')} or later.</strong> If you leave in or after{' '}
          <Cite id="irs-separation-at-55">the year you turn {ledgerNumber('irs-separation-at-55')}</Cite>, withdrawals from that employer&apos;s
          plan are free of the additional tax. Outside public safety jobs, leaving at 49 and waiting until 55 does not count. The exception
          does not follow the money into an IRA. Police, firefighters and other qualified public safety workers in a government plan, and
          private-sector firefighters, get it earlier: when they leave in or after the year they turn 50, or after 25 years of service under the plan,
          whichever comes first. Leaving before that and waiting does not count for them either.
        </li>
        <li>
          <strong className="font-medium">Substantially equal periodic payments.</strong> You take yearly amounts based on life expectancy for{' '}
          <Cite id="irs-sepp-duration">5 years or until 59½, whichever is later</Cite>. Changing them before then brings the tax back for the
          earlier years, with interest. From an employer&apos;s plan, they can start after you have left that job.
        </li>
        <li>
          <strong className="font-medium">A state or local government 457(b) plan.</strong> The additional tax{' '}
          <Cite id="irs-457b-early-distributions">does not apply</Cite>, except to money moved in from another kind of plan.
        </li>
        <li>
          <strong className="font-medium">A Roth IRA.</strong> <Cite id="irs-roth-ira-ordering">Your own contributions come out first</Cite>, with no tax. Converted money
          comes next, and each conversion has its own {ledgerNumber('irs-roth-conversion-five-years')}-year period before the additional tax no
          longer applies. Earnings come out last, and before 59½ they are usually taxed and carry the additional tax.
        </li>
      </ul>
    </>
  );
}

function LimitsSection() {
  const { irs } = getRetirementLimitsState();
  const { data } = irs.current;
  const hsa = getHsaLimits();
  const income = (id: string) => usd(ledgerNumber(id));
  return (
    <>
      <p>
        Up to <Cite id="irs-2027-401k-deferral-limit">{usd(data.deferralLimit)}</Cite> of your pay in a 401(k) or similar workplace plan and{' '}
        {usd(data.iraLimit)} in an IRA. An HSA takes <Cite id="irs-2027-hsa-self-only-limit">{usd(hsa.selfOnly)}</Cite> if your health plan is an
        HSA plan for one person, you have <Cite id="irs-p969-hsa-eligible">no other health coverage</Cite>, you are not enrolled in Medicare and
        no one can claim you as a dependent. Older savers can add more.
      </p>
      <DataTable
        caption={`${irs.current.year} contribution limits by account and the extra amount by age`}
        headers={['Account', `${irs.current.year} limit`, 'Extra by age']}
        rows={[
          ['401(k), 403(b), governmental 457(b), TSP', usd(data.deferralLimit), `${usd(data.catchUp50)} from 50, or ${usd(data.superCatchUp6063)} at 60 to 63`],
          ['IRA', usd(data.iraLimit), `${usd(data.iraCatchUp50)} from 50`],
          ['HSA, with an HSA health plan for one person', usd(hsa.selfOnly), `${usd(hsa.catchUp55)} from 55`],
          ['HSA, with an HSA health plan for a family', usd(hsa.family), `${usd(hsa.catchUp55)} from 55`],
        ]}
      />
      <p>
        <Cite id="irs-p969-hsa-spouses">{hsaSpousesSentence(usd(hsa.catchUp55))}</Cite>
      </p>
      <p>
        An IRA contribution needs <Cite id="irs-p590a-compensation">earnings from work</Cite>, yours or your spouse&apos;s if you file jointly, so
        plan for that if you stop work. A 457(b) <Cite id="irs-457b-separate-limit">has its own limit</Cite>, so someone with both a 403(b) and a
        457(b) can use the workplace limit twice.
      </p>
      <p>
        The Roth IRA limit shrinks to zero between {income('irs-2027-roth-ira-single-start')} and {income('irs-2027-roth-ira-single-end')} of
        income for a single filer, and between {income('irs-2027-roth-ira-joint-start')} and {income('irs-2027-roth-ira-joint-end')} for a
        married couple filing jointly. If you are married, file separately and lived with your spouse during the year, it shrinks from the
        first dollar and is gone at <Cite id="irs-2027-roth-ira-separate-end">{income('irs-2027-roth-ira-separate-end')}</Cite>. If your{' '}
        {irs.current.year - 1} wages from the employer were above{' '}
        <Cite id="irs-2027-roth-catch-up-wages">{income('irs-2027-roth-catch-up-wages')}</Cite>, the extra workplace amount has to go in as Roth
        money.
      </p>
    </>
  );
}

function InsuranceSection() {
  return (
    <p>
      Until <Cite id="medicare-gov-start">Medicare starts at {MEDICARE_ELIGIBILITY_AGE}</Cite>, the choices include a Marketplace plan, a
      spouse&apos;s plan, COBRA from a former employer and Medicaid. Coverage from a private employer cost an average of{' '}
      {usd(ledgerNumber('ahrq-2025-single-premium'))} a year for one person and {usd(ledgerNumber('ahrq-2025-family-premium'))} for a family in
      2025, <Cite id="ahrq-2025-single-premium">counting the part the employer paid</Cite>. Workers paid{' '}
      {usd(ledgerNumber('ahrq-2025-single-worker-share'))} and {usd(ledgerNumber('ahrq-2025-family-worker-share'))} of that. The{' '}
      <Link href="/healthcare-bridge" className={LINK}>Healthcare Bridge Estimator</Link> adds up your own premium to{' '}
      {MEDICARE_ELIGIBILITY_AGE} and lists the 2027 rules for savings, Medicaid and sign-up.
    </p>
  );
}

function SocialSecuritySection() {
  const { ssa } = getRetirementLimitsState();
  const { data, year } = ssa.current;
  const span = ledgerNumber('usc-42-415-computation-years');
  return (
    <>
      <p>
        It can lower your benefit. Social Security averages <Cite id="usc-42-415-computation-years">your top {span} years of earnings</Cite>, so
        with fewer than {span} years of work the missing ones count as zero.
      </p>
      <p>
        If you were born in 1960 or later, <Cite id="usc-42-416-retirement-age">full retirement age is {ledgerNumber('usc-42-416-retirement-age')}</Cite>,
        and starting at 62 <Cite id="usc-42-402-early-claim">cuts the benefit by {ledgerNumber('usc-42-402-early-claim')}%</Cite>. For {year},{' '}
        <a href={data.colaSourceUrl} target="_blank" rel="noopener noreferrer" className={LINK}>benefits rise {data.colaPercent}%</a> and the{' '}
        {ledgerNumber('oasdi-combined-rate')}% payroll tax, split between worker and employer, stops at {usd(data.taxableWageBase)} of earnings.
      </p>
    </>
  );
}

export const GUIDE_SECTIONS: readonly GuideSection[] = [
  { id: 'fire-types', label: 'The five FIRE types', heading: 'What are the five types of FIRE?', body: TypesSection },
  { id: 'fire-number', label: 'Your FIRE number', heading: 'How do you work out your FIRE number?', body: NumberSection },
  {
    id: 'four-percent',
    label: `Is ${RULE}% safe?`,
    heading: `Is ${RULE}% safe for an early retirement?`,
    body: WithdrawalSection,
    sub: { id: 'sequence-risk', heading: 'What is sequence-of-returns risk?', body: SequenceSection },
  },
  { id: 'savings-rate', label: 'Savings rate and your date', heading: 'How much does your savings rate change the date?', body: SavingsSection },
  {
    id: 'early-access',
    label: '401(k) access and limits',
    heading: 'Can you use a 401(k) or IRA before 59½?',
    body: EarlyAccessSection,
    sub: {
      id: 'limits',
      heading: `How much can you save in tax-advantaged accounts in ${getRetirementLimitsState().irs.current.year}?`,
      body: LimitsSection,
    },
  },
  { id: 'health-insurance', label: 'Insurance before Medicare', heading: 'How do you get health insurance before Medicare?', body: InsuranceSection },
  { id: 'social-security', label: 'Effect on Social Security', heading: 'What does stopping work early do to Social Security?', body: SocialSecuritySection },
];

export const GUIDE_CONTENTS: ContentsItem[] = GUIDE_SECTIONS.map(({ id, label }) => ({ id, label }));

export function GuideSections() {
  return (
    <>
      {GUIDE_SECTIONS.map(({ id, heading, body: Body, sub }) => (
        <ArticleSection key={id} id={id} heading={heading}>
          <Body />
          {sub && (
            <>
              <h3 id={sub.id} className="mt-8 mb-3 max-w-read scroll-mt-20 text-lg font-semibold text-balance">
                {sub.heading}
              </h3>
              <sub.body />
            </>
          )}
        </ArticleSection>
      ))}
    </>
  );
}
