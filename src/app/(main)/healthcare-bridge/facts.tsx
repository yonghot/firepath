import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArticleSection, Cite } from '@/components/common/article-section';
import { CreditBars } from '@/components/common/credit-bars';
import { IncomeThatCounts } from '@/components/common/income-that-counts';
import { DataTable } from '@/components/common/data-table';
import { getHsaLimits } from '@/lib/data/retirement-limits';
import { ledgerNumber, ledgerRead } from '@/lib/data/source-ledger';
import { ageRatio } from '@/lib/engine/age-rating';
import { HEALTHCARE_EXAMPLE, MEDICARE_ELIGIBILITY_AGE } from '@/lib/engine/healthcare-bridge';
import { CREDIT_LIMIT_PCT, PRICE_AGE, PRICE_STATES, SCENARIO_AGES, bridgeScenario, hsaSpousesSentence, incomeRows, premiumRows, statePremiumRows } from '@/lib/seo/healthcare-facts';
import { formatCurrencyFull, formatIsoDate } from '@/lib/utils/format';

export const FACT_HEADINGS = {
  price: 'Plan prices rise with age outside New York and Vermont',
  states: 'A bronze plan’s price depends on your state',
  income: `The premium tax credit stops above ${CREDIT_LIMIT_PCT}% of the poverty line`,
  work: 'The Medicaid work rule can be met without a job',
  dates: 'Sign up in open enrollment or when job coverage ends',
  employer: 'COBRA can keep you on your employer’s plan for a while',
  hsa: 'An HSA can pay some kinds of premiums',
  method: 'The total adds up each year’s premium to age 64',
} as const;

const usd = formatCurrencyFull;
const usdMonth = (n: number) => `${usd(n)} a month`;

interface SubsectionProps {
  id: string;
  heading: string;
  children: ReactNode;
}

function Subsection({ id, heading, children }: SubsectionProps) {
  return (
    <section
      aria-labelledby={id}
      data-visit-section={id.replace(/-heading$/, '')}
      className="space-y-4 pt-4 [&>p]:max-w-read [&>ul]:max-w-read"
    >
      <h3 id={id} className="max-w-read scroll-mt-20 text-lg font-semibold text-balance">
        {heading}
      </h3>
      {children}
    </section>
  );
}

export function InsuranceFacts() {
  const hsa = getHsaLimits(2027);
  const example = bridgeScenario(HEALTHCARE_EXAMPLE.retirementAge);
  const { annualPremium, annualGrowthRate, retirementAge } = HEALTHCARE_EXAMPLE;
  const growth = `${annualGrowthRate * 100}%`;
  const lastAge = MEDICARE_ELIGIBILITY_AGE - 1;
  return (
    <>
      <ArticleSection id="price-by-age-heading" heading={FACT_HEADINGS.price}>
        <p>
          In the {PRICE_STATES} states that use HealthCare.gov, the lowest-cost bronze plan averages{' '}
          {usdMonth(ledgerNumber('cms-2027-bronze-premium'))} for a {PRICE_AGE}-year-old in 2027, before savings. FIREPath worked out the
          averages from <Cite id="cms-2027-bronze-premium">CMS plan prices</Cite>, weighting each county by{' '}
          <Cite id="cms-2026-county-sign-ups">its 2026 sign-ups</Cite>. States that run their own marketplace, such as California and New
          York, are not included.
        </p>
        <p>
          Outside the places named below, insurers raise a price with age by <Cite id="cms-age-curve">one federal price-by-age table</Cite>. The
          rows from {SCENARIO_AGES[0]} on apply that table to the two averages.
        </p>
        <DataTable
          caption={`2027 average Marketplace premium per month by age in ${PRICE_STATES} states, before savings`}
          headers={['Age', 'Lowest-cost bronze plan', 'Benchmark silver plan']}
          rows={premiumRows().map((r) => [String(r.age), usd(r.bronze), usd(r.benchmark)])}
        />
        <p>
          New York and Vermont do not let the price differ by age. The District of Columbia, Massachusetts and Utah{' '}
          <Cite id="cms-age-curve-states">use their own tables</Cite>.
        </p>
        <p>
          All prices here are for one person. A couple or family pays more: each member is priced and{' '}
          <Cite id="ecfr-family-premium">the prices are added</Cite>, counting up to three children under 21, starting with the oldest. States
          without age pricing can set family prices another way.
        </p>

        <Subsection id="price-by-state-heading" heading={FACT_HEADINGS.states}>
          <p>
            The rows give the average yearly price of the lowest-cost bronze plan in 2027, before savings and to the nearest hundred dollars. If you have
            no quote yet, you can enter one in the calculator. A state that is not listed runs its own marketplace, which shows its prices.
          </p>
          <p>Between 50 and 60, pick a price between the two columns.</p>
          <DataTable
            caption="2027 average yearly premium of the lowest-cost bronze plan by state, before savings"
            headers={['State', 'At age 50', 'At age 60']}
            rows={statePremiumRows().map((r) => [r.state, usd(r.at50), usd(r.at60)])}
          />
          <p>
            The file lists a plan under each county it serves, even in part, so the lowest-cost bronze plan there may not be sold at your
            address.
          </p>
        </Subsection>
      </ArticleSection>

      <ArticleSection id="income-heading" heading={FACT_HEADINGS.income}>
        <p>
          Household income from 100% to {CREDIT_LIMIT_PCT}% of the federal poverty line can qualify for the{' '}
          <Cite id="irs-ptc-income-range">premium tax credit</Cite>. Above {CREDIT_LIMIT_PCT}% there is no credit. Plans for 2027 use the{' '}
          <Cite id="hhs-2026-poverty-line-1">2026 poverty line</Cite>. This page does not work out your credit: it depends on your household,
          income, plan and address, and HealthCare.gov or your state&apos;s marketplace works it out when you apply.
        </p>
        <DataTable
          caption="Yearly household income lines for 2027 Marketplace savings, 48 states and D.C."
          headers={['Household', 'Poverty line', `${ledgerNumber('healthcare-gov-medicaid-138')}% (Medicaid, if your state expanded it)`, `${CREDIT_LIMIT_PCT}% (credit ends)`]}
          rows={incomeRows().map((r) => [r.people === 1 ? '1 person' : `${r.people} people`, usd(r.povertyLine), usd(r.medicaidLine), usd(r.creditLimit)])}
        />
        <p>
          This is the federal credit. Some states add help of their own above the line, such as{' '}
          <Cite id="nj-state-savings-2027">New Jersey, up to {ledgerNumber('nj-state-savings-2027')}%</Cite>.
        </p>
        <p>
          <CreditBars />
        </p>
        <p>
          In a state that does not give adults Medicaid for low income alone, an adult under {MEDICARE_ELIGIBILITY_AGE} with income below the
          poverty line generally gets{' '}
          <Cite id="healthcare-gov-coverage-gap">neither Medicaid on income nor savings on a Marketplace plan</Cite>. Check this before you plan
          a very low income year, and apply anyway: children, pregnancy and disability have other rules.
        </p>
        <p>
          The lines are higher in Alaska and Hawaii. When you apply, Medicaid looks at your{' '}
          <Cite id="cfr-medicaid-monthly-income">current monthly income</Cite> and{' '}
          <Cite id="healthcare-gov-fpl-years">uses the newest poverty line</Cite>, so its line changes when{' '}
          <Link href="/poverty-guidelines-2027" className="underline underline-offset-4 hover:text-primary">
            the 2027 figures
          </Link>{' '}
          arrive early in 2027.
        </p>
        <p>
          <IncomeThatCounts /> So what you take out or convert in a year can change what you pay. If you were paid more credit in advance
          than your tax return allows, you <Cite id="irs-ptc-repayment">repay all of the difference</Cite>.
        </p>

        <Subsection id="work-rule-heading" heading={FACT_HEADINGS.work}>
          <p>
            From January 1, 2027, adults aged 19 to 64 who get Medicaid on income alone have to meet{' '}
            <Cite id="cms-medicaid-work-hours">one of these</Cite> <Cite id="cms-medicaid-lookback">in the month before they apply</Cite> (a
            state can ask for up to three months in a row), and then in one or more months between renewals. Some states started earlier, and a state <Cite id="fr-medicaid-later-start">can be allowed to start later</Cite>.
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>{ledgerNumber('cms-medicaid-work-hours')} hours a month of work, community service or a work program, or a mix of these with study</li>
            <li>enrollment in school at least half-time</li>
            <li>
              a monthly income of at least {usd(ledgerNumber('cms-medicaid-work-income'))} ({ledgerNumber('cms-medicaid-work-hours')} times
              the <Cite id="dol-federal-minimum-wage">${ledgerNumber('dol-federal-minimum-wage')} federal minimum wage</Cite>), which{' '}
              <Cite id="fr-medicaid-work-income-kind">can include unearned household income</Cite> as Medicaid counts it
            </li>
            <li>
              for seasonal workers, income that averaged at least {usd(ledgerNumber('cms-medicaid-work-income'))} a month over the past 6
              months
            </li>
          </ul>
          <p>
            Some people are exempt, including parents and caregivers of a child aged 13 or younger or of a disabled person, and people who are
            pregnant or medically frail. Through June 30, 2027, a state can choose{' '}
            <Cite id="cms-medicaid-hold-harmless">not to refuse or remove anyone for missing this rule alone</Cite>. If you are refused Medicaid
            for missing it, you can buy a Marketplace plan, but{' '}
            <Cite id="healthcare-gov-work-requirement-savings">without savings</Cite>.
          </p>
        </Subsection>
      </ArticleSection>

      <ArticleSection id="dates-heading" heading={FACT_HEADINGS.dates}>
        <p>
          HealthCare.gov&apos;s open enrollment for 2027 plans runs through{' '}
          <Cite id="cms-open-enrollment-2027">{formatIsoDate(String(ledgerRead('cms-open-enrollment-2027').value))}</Cite>. Without a special
          enrollment period, a plan picked from December 23, 2026 through that day starts February 1. After that day, a 2027 plan needs a{' '}
          <Cite id="healthcare-gov-sep-required">special enrollment period</Cite>. If your state runs its own marketplace, check the dates
          there. Losing job coverage{' '}
          <Cite id="healthcare-gov-sep-window">opens such a period</Cite>, from {ledgerNumber('healthcare-gov-sep-window')} days before to{' '}
          {ledgerNumber('healthcare-gov-sep-window')} days after <Cite id="ecfr-sep-coverage-end">the last day of that coverage</Cite>.
        </p>

        <Subsection id="employer-heading" heading={FACT_HEADINGS.employer}>
          <p>
            If your former employer offers COBRA, the price is in your COBRA notice. Check first how you could leave it. Outside
            open enrollment you can still move to a Marketplace plan if your COBRA is running out, if your former employer stops paying toward it
            altogether, or within {ledgerNumber('healthcare-gov-sep-window')} days of losing the job coverage. After those{' '}
            {ledgerNumber('healthcare-gov-sep-window')} days, dropping COBRA by choice or not paying for it means{' '}
            <Cite id="healthcare-gov-cobra-switch">waiting for the next open enrollment</Cite>, unless another life event such as a move or a
            marriage opens a window. If you are enrolled in retiree coverage from an employer, you{' '}
            <Cite id="healthcare-gov-retirees">cannot get Marketplace savings</Cite>.
          </p>
          <h3 className="max-w-read pt-4 text-lg font-semibold text-balance">What to do at {MEDICARE_ELIGIBILITY_AGE}</h3>
          <p>
            At {MEDICARE_ELIGIBILITY_AGE}, <Cite id="medicare-gov-cobra-at-65">sign up for Medicare</Cite> even if you have COBRA or retiree
            coverage. COBRA does not extend the time to sign up, and signing up late can add a penalty to your Part B premium.
          </p>
          <p>
            With a Marketplace plan, plan the move too: Marketplace savings{' '}
            <Cite id="healthcare-gov-medicare-savings-end">end once you can get Part A without a premium</Cite>. If you would have to pay for
            Part A, you can choose between Medicare and the Marketplace; compare the late-enrollment penalties first.
          </p>
        </Subsection>
      </ArticleSection>

      <ArticleSection id="hsa-heading" heading={FACT_HEADINGS.hsa}>
        <p>
          Not for an ordinary plan before {MEDICARE_ELIGIBILITY_AGE}. Besides medical bills, HSA money can pay for{' '}
          <Cite id="irs-p969-premiums">four kinds of coverage</Cite>: long-term care insurance, COBRA, a plan held while you receive
          unemployment benefits, and Medicare or other health coverage from age {MEDICARE_ELIGIBILITY_AGE} (not Medigap).
        </p>
        <p>
          You can still pay into one while you have an HSA plan and no other health coverage, are not enrolled in Medicare and are{' '}
          <Cite id="irs-p969-hsa-eligible">not claimed as a dependent</Cite>. Bronze and catastrophic Marketplace plans{' '}
          <Cite id="irs-n-26-05-bronze-hsa">count as HSA plans</Cite>. The{' '}
          <Cite id="irs-2027-hsa-self-only-limit">2027 limit</Cite> is {usd(hsa.selfOnly)} if the plan covers one person or{' '}
          {usd(hsa.family)} if it covers a family, plus {usd(hsa.catchUp55)} from age 55.{' '}
          <Cite id="irs-p969-hsa-spouses">{hsaSpousesSentence(usd(hsa.catchUp55))}</Cite>
        </p>
      </ArticleSection>

      <ArticleSection id="method-heading" heading={FACT_HEADINGS.method}>
        <p>
          The first-year premium is raised each birthday by the federal price-by-age table, and by the yearly increase you enter. The total is
          the sum of those yearly premiums up to age {lastAge}.
        </p>
        <p className="font-mono text-sm">
          Premium in year n = first-year premium × table value at that age ÷ table value at retirement age × (1 + yearly increase)^(n − 1)
        </p>
        <p>
          In the example, {usd(annualPremium)} at {retirementAge} becomes {usd(example.lastYear)} at {lastAge}. The curve multiplies it by{' '}
          {(ageRatio(lastAge) / ageRatio(retirementAge)).toFixed(2)}, and {example.bridgeYears - 1} yearly increases of {growth} multiply it by{' '}
          {((1 + annualGrowthRate) ** (example.bridgeYears - 1)).toFixed(2)}. The {growth} is an assumption you can change, not a published
          figure.
        </p>
        <p>
          Left out: Marketplace savings, deductibles and copays, tobacco surcharges, and dental and vision plans. The sums run in your browser,
          and nothing you enter is sent to a server.
        </p>
      </ArticleSection>
    </>
  );
}
