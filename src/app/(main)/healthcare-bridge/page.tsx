import type { Metadata } from "next";
import Link from "next/link";
import { Calculator, HeartPulse } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AuthorByline } from "@/components/common/author-byline";
import { DisclaimerBanner } from "@/components/common/disclaimer-banner";
import { AdvisorCta } from "@/components/common/advisor-cta";
import { SourcesReferences } from "@/components/common/sources-references";
import { HealthcareBridgeCalculator } from "@/components/features/healthcare/healthcare-bridge-calculator";
import { FAQSection, type FaqItem } from "@/components/common/faq-section";
import { publisherJsonLd } from "@/components/common/json-ld";
import { safeJsonLd } from "@/lib/utils/json-ld";
import { buildMeta } from "@/lib/seo";
import { Breadcrumbs } from "@/components/common/breadcrumbs";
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
  ["cms-age-curve", "CMS: State Specific Age Curve Variations", "The federal price-by-age curve and the places with their own."],
  ["ecfr-age-rating-limit", "45 CFR 147.102", "Limits the price difference between adults of different ages to 3 to 1, and sets how a family is priced."],
  ["hhs-2026-poverty-line-1", "HealthCare.gov: Federal poverty level", "2026 poverty line used for 2027 plans, and the 138% Medicaid line."],
  ["irs-ptc-income-range", "IRS: Eligibility for the premium tax credit", "Income range and repayment of excess credit."],
  ["cms-medicaid-work-hours", "CMS: Medicaid work requirement fact sheet", "Who has to meet the requirement, what counts and who is exempt."],
  ["fr-medicaid-work-income-kind", "Federal Register: Medicaid community engagement rule, 42 CFR 435.552", "Which income counts toward the monthly amount."],
  ["cms-medicaid-hold-harmless", "CMS: Medicaid hold harmless period", "Optional for states, through June 30, 2027."],
  ["healthcare-gov-roth-income", "HealthCare.gov: What to include as income", "Retirement withdrawals that count, and Roth ones that do not."],
  ["cms-open-enrollment-2027", "CMS bulletin, December 15, 2026", "Sign-up dates for 2027 plans on HealthCare.gov."],
  ["healthcare-gov-retirees", "HealthCare.gov: Health coverage for retirees", "Special sign-up window, retiree coverage and withdrawals as income."],
  ["ecfr-sep-coverage-end", "45 CFR 155.420", "The special sign-up window and the day it is counted from."],
  ["healthcare-gov-coverage-gap", "HealthCare.gov: Medicaid expansion and you", "Adults who get neither Medicaid nor Marketplace savings."],
  ["healthcare-gov-cobra-switch", "HealthCare.gov: COBRA coverage", "When you can move from COBRA to a Marketplace plan."],
  ["medicare-gov-cobra-at-65", "Medicare.gov: Working past 65", "Signing up at 65 with COBRA or retiree coverage."],
  ["irs-p969-premiums", "IRS Publication 969", "Premiums an HSA can pay and who can pay into one."],
  ["irs-2027-hsa-self-only-limit", "IRS Revenue Procedure 2026-24", "2027 HSA limits."],
  ["irs-n-26-05-bronze-hsa", "IRS Notice 2026-5", "Bronze and catastrophic plans as HSA plans."],
  ["medicare-gov-start", "Medicare.gov: When does Medicare coverage start?", "Sign-up around age 65."],
  ["ussc-426-ssa-226", "42 U.S.C. 426", "Medicare hospital insurance from age 65."],
  ["cms-2027-part-b-premium", "CMS: 2027 Medicare Part B premium", "Standard monthly premium."],
]);

const usd = formatCurrencyFull;
const { annualPremium, annualGrowthRate, retirementAge } = HEALTHCARE_EXAMPLE;
const scenarios = bridgeScenarios();
const totalAt = (age: number) => usd(scenarios.find((s) => s.retirementAge === age)!.total);

const HEALTHCARE_BRIDGE_ANSWER: GeoAnswerEntity = buildAnswerBlock({
  query: "How much does health insurance cost if you retire before 65?",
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
    a: "The price of an individual plan for someone your age at retirement, from HealthCare.gov or your state's marketplace. COBRA is temporary and priced differently, so do not use the price in a COBRA notice for all the years to 65. With a price from today, the total is what those years would cost someone who is that age and retires now. Prices in your own year may differ.",
  },
  {
    q: "What if I retire at 65 or later?",
    a: `Medicare can start at ${MEDICARE_ELIGIBILITY_AGE}, so there are no years to cover for you. A spouse or partner under ${MEDICARE_ELIGIBILITY_AGE} still needs coverage: run the estimate with their age. Medicare has its own premium: the standard Part B amount is $${ledgerNumber("cms-2027-part-b-premium").toFixed(2)} a month in 2027.`,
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

export default function HealthcareBridgePage() {
  const toolJson = safeJsonLd(toolJsonLd);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 space-y-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toolJson }} />

      <Breadcrumbs items={[{ name: "Healthcare Bridge Estimator", path: "/healthcare-bridge" }]} />

      <div>
        <div className="mb-2 flex items-center gap-2">
          <HeartPulse className="h-6 w-6 shrink-0 text-[var(--brand-primary)]" aria-hidden="true" />
          <h1 className="text-3xl font-bold sm:text-4xl">Healthcare Bridge Estimator</h1>
        </div>
        <AuthorByline lastUpdated={PAGE_UPDATED} />
      </div>

      <AnswerBlock entity={HEALTHCARE_BRIDGE_ANSWER} idPrefix="healthcare-bridge-geo" summaryOnly />

      <section aria-labelledby="calculator-heading">
        <h2 id="calculator-heading" className="mb-4 text-2xl font-semibold">
          Estimate your bridge cost
        </h2>
        <HealthcareBridgeCalculator />
      </section>

      <NextStep items={healthcareNextSteps()} />

      <ArticleSection id="retirement-age-heading" heading="How much does the age you retire change the cost?">
        <p>
          Each earlier year of retirement adds another year of premiums. Each row is for someone who is that age and retires now. It starts
          from the price of the example plan at that age on the federal age curve, and prices then rise by {annualGrowthRate * 100}% a year.
        </p>
        <DataTable
          caption="Example premiums from retirement to Medicare at 65, by the age you retire"
          headers={["Retire at", "First-year premium", "Years to cover", "Total premiums"]}
          rows={scenarios.map((s) => [String(s.retirementAge), usd(s.firstYear), String(s.bridgeYears), usd(s.total)])}
        />
        <ChartFigure chart={chart} />
      </ArticleSection>

      <InsuranceFacts />

      <FAQSection
        items={HEALTHCARE_BRIDGE_FAQ}
        title="Healthcare Bridge FAQ"
        idPrefix="healthcare-bridge-faq"
        className="pt-2"
      />

      <DisclaimerBanner />

      <AdvisorCta />

      <SourcesReferences sources={SOURCES} />

      <div className="p-6 rounded-xl bg-primary/5 border border-primary/20 text-center">
        <h2 className="text-2xl font-semibold mb-2">Factor healthcare into your FIRE number</h2>
        <p className="text-sm text-muted-foreground mb-4">
          Use the main calculator to see all 5 FIRE types on one interactive timeline.
        </p>
        <Link href="/">
          <Button>
            <Calculator className="h-4 w-4 mr-2" />
            Open the FIRE Calculator
          </Button>
        </Link>
      </div>
    </div>
  );
}
