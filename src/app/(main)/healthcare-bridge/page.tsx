import type { Metadata } from "next";
import { AuthorByline } from "@/components/common/author-byline";
import { DisclaimerBanner } from "@/components/common/disclaimer-banner";
import { AdvisorCta } from "@/components/common/advisor-cta";
import { SourcesReferences } from "@/components/common/sources-references";
import { HealthcareBridgeCalculator } from "@/components/features/healthcare/healthcare-bridge-calculator";
import { FAQSection, type FaqItem } from "@/components/common/faq-section";
import { publisherJsonLd } from "@/components/common/json-ld";
import { safeJsonLd } from "@/lib/utils/json-ld";
import { buildMeta } from "@/lib/seo";
import { PageHeader } from "@/components/common/page-header";
import { WithContents } from "@/components/common/page-contents";
import { NextStep } from "@/components/common/next-step";
import { healthcareNextSteps } from "@/lib/next-steps";
import { HEALTHCARE_EXAMPLE, MEDICARE_ELIGIBILITY_AGE } from "@/lib/engine/healthcare-bridge";
import { ledgerNumber, ledgerRead } from "@/lib/data/source-ledger";
import { sourceList } from "@/lib/data/source-list";
import { chartImage, insuranceChart } from "@/lib/seo/charts";
import { PRICE_AGE, PRICE_STATES, bridgeScenarios } from "@/lib/seo/healthcare-facts";
import { formatCurrencyFull } from "@/lib/utils/format";
import { AnswerBlock } from "@/components/common/answer-block";
import { ArticleSection } from "@/components/common/article-section";
import { ChartFigure } from "@/components/common/chart-figure";
import { DataTable } from "@/components/common/data-table";
import { buildAnswerBlock, type GeoAnswerEntity } from "@/lib/seo/geo";
import { getPageLastModified } from "@/lib/content-pages";
import { SITE_URL } from "@/lib/site";
import { InsuranceFacts } from "./facts";

export const metadata: Metadata = buildMeta({
  title: "Healthcare Bridge Estimator: Your Cost Before Medicare",
  description:
    `What health insurance costs from early retirement to Medicare at 65, with 2027 averages for ${PRICE_STATES} states, income limits, Medicaid rules and sign-up dates.`,
  path: "/healthcare-bridge",
  image: chartImage(insuranceChart()),
});

const PAGE_UPDATED = getPageLastModified("/healthcare-bridge");

const chart = insuranceChart();

const SOURCES = sourceList([
  ["cms-2027-bronze-premium", "CMS: QHP Landscape, plan year 2027", "Plan prices by county in the states that use HealthCare.gov. FIREPath worked out the averages."],
  ["cms-2026-county-sign-ups", "CMS: 2026 open enrollment public use files", "Sign-ups by county, used as weights."],
  ["cms-age-curve", "CMS: State Specific Age Curve Variations", "The federal price-by-age table and the places with their own."],
  ["ecfr-age-rating-limit", "45 CFR 147.102", "Limits the price difference between adults of different ages to 3 to 1, and sets how a family is priced."],
  ["hhs-2026-poverty-line-1", "HealthCare.gov: Federal poverty level", "2026 poverty line used for 2027 plans, and the 138% Medicaid line."],
  ["irs-ptc-income-range", "IRS: Eligibility for the premium tax credit", "Income range and repayment of excess credit."],
  ["irs-ptc-other-bars", "IRS: Eligibility requirements for the premium tax credit", "What rules out the credit besides income."],
  ["irs-p974-post-employment", "IRS Publication 974", "What enrolling in a job, COBRA or retiree plan does to the credit."],
  ["healthcare-gov-income-kinds", "HealthCare.gov: Income to include", "Gains, dividends, interest and Social Security count."],
  ["irs-roth-conversion-taxable", "IRS: Questions on IRAs", "The tax on a Roth conversion."],
  ["cms-noncitizen-credit-2027", "CMS: Noncitizens and Marketplace savings from 2027", "Which noncitizens can still get the credit."],
  ["nj-state-savings-2027", "New Jersey Department of Banking and Insurance", "State savings on top of the federal credit for 2027 plans."],
  ["cfr-medicaid-monthly-income", "42 CFR 435.603", "The income Medicaid looks at when you apply."],
  ["cms-medicaid-work-hours", "CMS: Medicaid work requirement fact sheet", "Who has to meet the requirement, what counts and who is exempt."],
  ["fr-medicaid-work-income-kind", "Federal Register: Medicaid community engagement rule, 42 CFR 435.552", "Which income counts toward the monthly amount."],
  ["cms-medicaid-lookback", "CMS bulletin, December 8, 2025", "The months before applying, and between renewals, that the work requirement looks at."],
  ["dol-federal-minimum-wage", "U.S. Department of Labor: Minimum wage", "The hourly wage behind the monthly income figure."],
  ["cms-medicaid-hold-harmless", "CMS: Medicaid hold harmless period", "Optional for states, through June 30, 2027."],
  ["healthcare-gov-roth-income", "HealthCare.gov: What to include as income", "Retirement withdrawals that count, and Roth ones that do not."],
  ["cms-open-enrollment-2027", "CMS bulletin, December 15, 2026", "Sign-up dates for 2027 plans on HealthCare.gov."],
  ["healthcare-gov-retirees", "HealthCare.gov: Health coverage for retirees", "Special sign-up window, retiree coverage and withdrawals as income."],
  ["ecfr-sep-coverage-end", "45 CFR 155.420", "The special sign-up window and the day it is counted from."],
  ["healthcare-gov-sep-required", "HealthCare.gov: Special enrollment period", "Sign-up after open enrollment."],
  ["healthcare-gov-medicare-savings-end", "HealthCare.gov: Changing from the Marketplace to Medicare", "When Marketplace savings end."],
  ["healthcare-gov-coverage-gap", "HealthCare.gov: Medicaid expansion and you", "Adults who get neither Medicaid nor Marketplace savings."],
  ["healthcare-gov-cobra-switch", "HealthCare.gov: COBRA coverage", "When you can move from COBRA to a Marketplace plan."],
  ["medicare-gov-cobra-at-65", "Medicare.gov: Working past 65", "Signing up at 65 with COBRA or retiree coverage."],
  ["irs-p969-premiums", "IRS Publication 969", "Premiums an HSA can pay and who can pay into one."],
  ["irs-2027-hsa-self-only-limit", "IRS Revenue Procedure 2026-24", "2027 HSA limits."],
  ["irs-n-26-05-bronze-hsa", "IRS Notice 2026-5", "Bronze and catastrophic plans as HSA plans."],
  ["medicare-gov-start", "Medicare.gov: When does Medicare coverage start?", "Sign-up around age 65."],
  ["ussc-426-ssa-226", "42 U.S.C. 426", "Medicare hospital insurance from age 65."],
  ["cms-2027-part-b-premium", "CMS: 2027 Medicare Part B premium", "Standard monthly premium."],
  ["medicare-gov-part-a-premium", "Medicare.gov: Medicare costs", "Who pays a premium for Part A."],
]);

const usd = formatCurrencyFull;
const { annualPremium, annualGrowthRate, retirementAge } = HEALTHCARE_EXAMPLE;
const scenarios = bridgeScenarios();
const totalAt = (age: number) => usd(scenarios.find((s) => s.retirementAge === age)!.total);

const HEALTHCARE_BRIDGE_ANSWER: GeoAnswerEntity = buildAnswerBlock({
  query: "What the example plan adds up to by 65",
  answer:
    `If you retire now at ${retirementAge}, a plan that costs ${usd(annualPremium)} a year adds up to ${totalAt(50)} by ${MEDICARE_ELIGIBILITY_AGE}. If you retire now at 60, the same plan adds up to ${totalAt(60)}. ` +
    `That is before Marketplace savings, with prices rising with age and by ${annualGrowthRate * 100}% a year. The ${usd(annualPremium)} is the 2027 average for the lowest-cost bronze plan at ${retirementAge} in the ${PRICE_STATES} states that use HealthCare.gov.`,
  lastUpdated: PAGE_UPDATED,
  tableHeaders: [],
  tableRows: [],
  factors: [],
  stats: [
    {
      text: `${usd(ledgerNumber("cms-2027-benchmark-premium"))} a month: 2027 average for the benchmark silver plan at age ${PRICE_AGE} in those ${PRICE_STATES} states, before savings`,
      sourceLabel: "CMS plan prices, averaged by FIREPath",
      sourceUrl: ledgerRead("cms-2027-benchmark-premium").sourceUrl,
    },
    {
      text: `${ledgerNumber("ecfr-age-rating-limit")} to 1: how far age alone can raise the price of a plan above what a 21-year-old pays`,
      sourceLabel: "45 CFR 147.102",
      sourceUrl: ledgerRead("ecfr-age-rating-limit").sourceUrl,
    },
  ],
});

const HEALTHCARE_BRIDGE_FAQ: FaqItem[] = [
  {
    q: "What premium should I enter?",
    a: "The price of an individual plan for someone your age at retirement, from HealthCare.gov or your state's marketplace. COBRA is temporary and priced differently, so do not use the price in a COBRA notice for all the years to 65. With a price from today, the total is what those years would cost someone who is that age and retires now. Prices in your own year may differ, and will likely be higher when you retire.",
  },
  {
    q: "What if I retire at 65 or later?",
    a: `Medicare can start at ${MEDICARE_ELIGIBILITY_AGE}, so there are no years to cover for you. A spouse or partner under ${MEDICARE_ELIGIBILITY_AGE} still needs coverage: run the estimate with their age. Medicare has its own premium: the standard Part B amount is $${ledgerNumber("cms-2027-part-b-premium").toFixed(2)} a month in 2027. Part A usually has no premium after about ${ledgerNumber("medicare-gov-part-a-premium")} years of Medicare-taxed work by you or your spouse. Without that, Part A has a monthly premium too.`,
  },
  {
    q: "Does the tool work out my Marketplace savings?",
    a: "No. They depend on your household, income, plan and address. HealthCare.gov or your state's marketplace works them out when you apply.",
  },
];

const toolJsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "FIREPath Healthcare Bridge Estimator",
  url: `${SITE_URL}/healthcare-bridge`,
  applicationCategory: "FinanceApplication",
  operatingSystem: "Web",
  description:
    "Adds up health insurance premiums from early retirement to Medicare eligibility at age 65, with prices that rise with age. Uses a premium you enter; Marketplace savings are not estimated.",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "USD",
  },
  publisher: publisherJsonLd(),
};

const CONTENTS = [
  { id: "retirement-age-heading", label: "Cost by the age you retire" },
  { id: "price-by-age-heading", label: "Plan prices by age and state" },
  { id: "income-heading", label: "Income limits for savings and Medicaid" },
  { id: "dates-heading", label: "Sign-up dates and COBRA" },
  { id: "hsa-heading", label: "Paying with an HSA" },
  { id: "method-heading", label: "How the total is worked out" },
  { id: "faq", label: "Questions and answers" },
];

export default function HealthcareBridgePage() {
  const toolJson = safeJsonLd(toolJsonLd);

  return (
    <div className="mx-auto max-w-6xl px-4 pt-5 sm:pt-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toolJson }} />

      <PageHeader
        crumbs={[{ name: "Healthcare Bridge Estimator", path: "/healthcare-bridge" }]}
        title={`How much does health insurance cost if you retire before ${MEDICARE_ELIGIBILITY_AGE}?`}
      >
        {`For someone retiring now at ${retirementAge}, an example bronze plan adds up to ${totalAt(retirementAge)} by ${MEDICARE_ELIGIBILITY_AGE} if prices rise ${annualGrowthRate * 100}% a year, before Marketplace savings.`}
      </PageHeader>

      <section aria-labelledby="calculator-heading" data-visit-section="calculator" className="mt-5 lg:mt-10">
        <h2 id="calculator-heading" className="sr-only">
          Estimate your bridge cost
        </h2>
        <HealthcareBridgeCalculator />
      </section>

      <AuthorByline lastUpdated={PAGE_UPDATED} className="mt-10" />

      <NextStep items={healthcareNextSteps()} quiet className="mt-10" />

      <WithContents items={CONTENTS} className="mt-16 lg:mt-20">
        <AnswerBlock entity={HEALTHCARE_BRIDGE_ANSWER} idPrefix="healthcare-bridge-geo" summaryOnly />

        <ArticleSection id="retirement-age-heading" heading="Each earlier year of retirement adds a year of premiums">
          <p>
            Each row is for someone who is that age and retires now. It starts from the price of the example plan at that age in the
            federal price-by-age table, and prices then rise by {annualGrowthRate * 100}% a year.
          </p>
          <DataTable
            caption="Example premiums from retirement to Medicare at 65, by the age you retire"
            headers={["Retire at", "First-year premium", "Years to cover", "Total premiums"]}
            rows={scenarios.map((s) => [String(s.retirementAge), usd(s.firstYear), String(s.bridgeYears), usd(s.total)])}
          />
          <ChartFigure chart={chart} />
        </ArticleSection>

        <InsuranceFacts />

        <div id="faq" className="scroll-mt-20">
          <FAQSection items={HEALTHCARE_BRIDGE_FAQ} title="Healthcare Bridge FAQ" idPrefix="healthcare-bridge-faq" />
        </div>

        <DisclaimerBanner />

        <AdvisorCta />

        <SourcesReferences sources={SOURCES} />
      </WithContents>
    </div>
  );
}
