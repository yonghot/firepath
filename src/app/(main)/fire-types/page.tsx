import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { Calculator, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AuthorByline } from "@/components/common/author-byline";
import { DisclaimerBanner } from "@/components/common/disclaimer-banner";
import { AdvisorCta } from "@/components/common/advisor-cta";
import { SourcesReferences } from "@/components/common/sources-references";
import { FAQSection, type FaqItem } from "@/components/common/faq-section";
import { articleJsonLd } from "@/components/common/json-ld";
import { AnswerBlock } from "@/components/common/answer-block";
import { ChartFigure } from "@/components/common/chart-figure";
import { Breadcrumbs } from "@/components/common/breadcrumbs";
import { NextStep } from "@/components/common/next-step";
import { DEFAULT_INPUT, FIRE_MULTIPLIERS } from "@/constants/fire-defaults";
import { FIRE_COLORS, FIRE_LABELS } from "@/constants/fire-colors";
import { sourceList } from "@/lib/data/source-list";
import { ledgerNumber } from "@/lib/data/source-ledger";
import { SWR_BACKTEST, pct2 } from "@/lib/data/swr-backtest";
import { calculateFIRE } from "@/lib/engine/fire-calculator";
import { coastThresholdAtAge } from "@/lib/engine/coast-threshold";
import { EXPECTED_RETURN_STAT, SWR_STAT } from "@/lib/figures";
import { fireTypesNextSteps } from "@/lib/next-steps";
import { buildMeta } from "@/lib/seo";
import { chartImage, fireTypesChart } from "@/lib/seo/charts";
import { buildAnswerBlock, type GeoAnswerEntity } from "@/lib/seo/geo";
import { incomeRows } from "@/lib/seo/healthcare-facts";
import { getPageLastModified } from "@/lib/content-pages";
import { formatCurrencyFull, formatPercent } from "@/lib/utils/format";
import { safeJsonLd } from "@/lib/utils/json-ld";

const PATH = "/fire-types";
const TITLE = "FIRE Types Explained: Lean, Regular, Fat, Coast, Barista";
const DESCRIPTION =
  "What Lean, Regular, Fat, Coast and Barista FIRE mean, the formula for each, the amount you need, and what to check on health insurance before 65.";
const PAGE_UPDATED = getPageLastModified(PATH);
const IMAGE = chartImage(fireTypesChart());

export const metadata: Metadata = buildMeta({ title: TITLE, description: DESCRIPTION, path: PATH, ogType: "article", image: IMAGE });

const usd = formatCurrencyFull;
const { results } = calculateFIRE(DEFAULT_INPUT);
const { annualExpenses, safeWithdrawalRate, currentAge, retirementAge, expectedReturn, inflation } = DEFAULT_INPUT;
const swrText = `${safeWithdrawalRate * 100}%`;
const share = (type: keyof typeof FIRE_MULTIPLIERS) => `${Math.round(FIRE_MULTIPLIERS[type] * 100)}%`;
const LINK = "underline underline-offset-2";

const TYPES = ["lean", "regular", "fat", "coast", "barista"] as const;
type FireType = (typeof TYPES)[number];

const FIRE_TYPES_ANSWER: GeoAnswerEntity = buildAnswerBlock({
  query: "How much do you need to retire early with each FIRE type?",
  answer:
    `If you spend ${usd(annualExpenses)} a year and withdraw ${swrText}, Regular FIRE needs ${usd(results.regular.targetAmount)}, ` +
    `Lean FIRE ${usd(results.lean.targetAmount)}, Fat FIRE ${usd(results.fat.targetAmount)} and Barista FIRE ${usd(results.barista.targetAmount)}. ` +
    `Coast FIRE needs ${usd(results.coast.targetAmount)} today for a ${currentAge}-year-old who retires at ${retirementAge}. ` +
    `The Lean, Regular, Fat and Barista targets are annual expenses times the type's multiplier, divided by the withdrawal rate; the Coast FIRE seed is the Regular FIRE target discounted to today.`,
  lastUpdated: PAGE_UPDATED,
  tableHeaders: ["FIRE type", "Share of spending", "Target", "Reached at default inputs"],
  tableRows: TYPES.map((type) => {
    const { targetAmount, reachAge } = results[type];
    const at = reachAge === null ? "after 80" : `age ${reachAge}`;
    return type === "coast"
      ? { label: `${FIRE_LABELS.coast} (seed needed today)`, values: ["discounted seed", usd(targetAmount), `Coast-ready at ${at}`] }
      : { label: FIRE_LABELS[type], values: [share(type), usd(targetAmount), at === "after 80" ? "After 80" : `Age ${reachAge}`] };
  }),
  factors: [
    "Your yearly spending, the base for each target",
    "The share of spending each type covers",
    "The withdrawal rate, the part of the portfolio you take out in the first year",
    "For Coast FIRE, the years until you retire and your return after inflation",
    `For the age reached, what you have now and what you add each year. The ages in the table are for a ${currentAge}-year-old with ${usd(DEFAULT_INPUT.currentNetWorth)} invested who saves ${usd(DEFAULT_INPUT.annualIncome * DEFAULT_INPUT.savingsRate)} a year out of ${usd(DEFAULT_INPUT.annualIncome)} before tax`,
  ],
  stats: [SWR_STAT, EXPECTED_RETURN_STAT],
});

const FIRE_TYPES_FAQ: FaqItem[] = [
  {
    q: "What is the difference between Coast FIRE and Barista FIRE?",
    a: "Coast FIRE is about when you can stop saving. You keep working to pay your bills, and the invested money grows untouched. Barista FIRE is about when you can cut back work. You start taking money out, and part-time pay covers the other half of your spending.",
  },
  {
    q: "Do the targets include health insurance?",
    a: "They include it if your spending figure does. If your employer pays part of your premium now, replace your own share with the full price of a plan before you compare the types.",
  },
  {
    q: "Can I change the percentages?",
    a: `No. The shares (${(["lean", "regular", "fat", "barista"] as const).map((t) => `${FIRE_LABELS[t]} ${share(t)}`).join(", ")}) are FIREPath's own modelling choices and are fixed. Spending, withdrawal rate, return and inflation are yours to set in the calculator.`,
  },
];

const SOURCES = sourceList([
  ["shiller-ie-data", "Robert Shiller: U.S. stock market data", "Monthly data behind the Coast FIRE history, computed by FIREPath."],
  ["hhs-2026-poverty-line-1", "HealthCare.gov: Federal poverty level", "Income lines for 2027 Medicaid and Marketplace savings."],
  ["irs-ptc-income-range", "IRS: Eligibility for the premium tax credit", "Income range for Marketplace savings."],
  ["cms-medicaid-work-income", "CMS: Medicaid work requirement fact sheet", "Monthly income that meets the requirement."],
  ["aaii-1998-payout-study-design", "AAII Journal, February 1998", "Design of the Trinity Study: payout periods of 15 to 30 years, U.S. data for 1926 to 1995."],
]);

const pageJson = safeJsonLd(
  articleJsonLd({ headline: TITLE, description: DESCRIPTION, path: PATH, image: IMAGE.url, datePublished: "2026-07-01", dateModified: PAGE_UPDATED }),
);

function TypeCard({ type, formula, children }: { type: FireType; formula: string; children: ReactNode }) {
  return (
    <article
      id={type}
      className="scroll-mt-20 space-y-3 rounded-xl border bg-card p-6 text-base leading-relaxed shadow-sm"
      style={{ borderLeftWidth: 4, borderLeftColor: FIRE_COLORS[type] }}
      aria-labelledby={`${type}-heading`}
    >
      <h2 id={`${type}-heading`} className="text-2xl font-bold">
        {FIRE_LABELS[type]}
      </h2>
      <p className="rounded bg-muted/50 px-3 py-2 font-mono text-sm">{formula}</p>
      {children}
    </article>
  );
}

export default function FireTypesPage() {
  const single = incomeRows()[0];
  const years = retirementAge - currentAge;
  const history = (stocks: number) =>
    SWR_BACKTEST.coast.rows.find((r) => r.fromAge === currentAge && r.stocksPct === stocks)!.reachedPct;
  const real = (1 + expectedReturn) / (1 + inflation) - 1;
  const multipleAt = (rate: number) => `${Math.round((1 / rate) * 10) / 10}×`;
  const fatBudget = annualExpenses * FIRE_MULTIPLIERS.fat;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 space-y-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: pageJson }} />

      <Breadcrumbs items={[{ name: "FIRE Types", path: PATH }]} />

      <div>
        <h1 className="text-4xl font-bold mb-2">FIRE Types Explained</h1>
        <AuthorByline lastUpdated={PAGE_UPDATED} className="mb-4" />
        <p className="text-muted-foreground">
          FIRE stands for financial independence, retire early. The five types use the same idea with a different answer to one question: how much
          of your spending does the portfolio have to pay?
        </p>
      </div>

      <AnswerBlock entity={FIRE_TYPES_ANSWER} idPrefix="fire-types-geo" />

      <ChartFigure chart={fireTypesChart()} />

      <nav aria-label="FIRE type sections" className="flex flex-wrap gap-2">
        {TYPES.map((type) => (
          <a
            key={type}
            href={`#${type}`}
            className="inline-flex items-center gap-1 rounded-md border bg-card px-3 py-1.5 text-xs font-medium hover:shadow-md transition-shadow duration-150 focus-visible:ring-2 focus-visible:ring-ring"
            style={{ borderLeftWidth: 3, borderLeftColor: FIRE_COLORS[type] }}
          >
            {FIRE_LABELS[type]}
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </a>
        ))}
      </nav>

      <TypeCard type="lean" formula={`Target = annual expenses × ${FIRE_MULTIPLIERS.lean} ÷ withdrawal rate`}>
        <p>
          Lean FIRE pays for {share("lean")} of what you spend now. It suits people whose costs will fall for good, for example when a mortgage is
          paid off.
        </p>
        <p>
          A small budget also changes your health insurance. For one person in the 48 states and D.C., an income of{" "}
          {usd(annualExpenses * FIRE_MULTIPLIERS.lean)} is above {usd(single.medicaidLine)}, the Medicaid line on the 2026 poverty figures where
          the state expanded it. It is inside the range for Marketplace savings, unless your state covers that income with a program of its
          own.{" "}
          <Link href="/healthcare-bridge#income-heading" className={LINK}>See the 2027 income lines</Link>.
        </p>
      </TypeCard>

      <TypeCard type="regular" formula="Target = annual expenses ÷ withdrawal rate">
        <p>Regular FIRE pays for all of your current spending, so your way of life stays the same. The other types are measured against it.</p>
        <p>
          The withdrawal rate sets the multiple: {multipleAt(0.04)} yearly spending at 4%, {multipleAt(0.035)} at 3.5% and {multipleAt(0.03)} at
          3%. The <Link href="/safe-withdrawal-rate-backtest" className={LINK}>backtest</Link> shows how long each rate has lasted.
        </p>
      </TypeCard>

      <TypeCard type="fat" formula={`Target = annual expenses × ${FIRE_MULTIPLIERS.fat} ÷ withdrawal rate`}>
        <p>Fat FIRE pays for {share("fat")} of your current spending. The extra half can go to travel, help at home or a bad year in the market.</p>
        <p>
          Watch the point where Marketplace savings stop. For 2027 that is {usd(single.creditLimit)} of yearly income for one person in the 48
          states and D.C.{" "}
          {fatBudget < single.creditLimit
            ? `A Fat FIRE budget of ${usd(fatBudget)} is ${usd(single.creditLimit - fatBudget)} under it. Tax on withdrawals from a traditional IRA or 401(k) comes on top of your spending, so the income you need can pass the line, and then there are no savings.`
            : `An income that covers a Fat FIRE budget of ${usd(fatBudget)} is past it.`}{" "}
          Qualified Roth withdrawals do not count as income.
        </p>
      </TypeCard>

      <TypeCard type="coast" formula="Coast seed = Regular FIRE target ÷ (1 + real return)^(years to retirement)">
        <p>
          Coast FIRE is the amount that, left untouched, grows into the Regular target by the age you plan to retire. You still work to pay
          today&apos;s bills, but you no longer have to save for retirement.
        </p>
        <p>
          The amount rises as you get closer to retirement.
          {results.coast.reachAge !== null
            ? ` Coast-ready at age ${results.coast.reachAge}: net worth of at least ${usd(Math.round(coastThresholdAtAge(DEFAULT_INPUT, results.coast.reachAge)))}, the threshold at that age.`
            : null}
        </p>
        <p>
          The default real return is {pct2(real * 100)} a year, a {formatPercent(expectedReturn)} return adjusted for {formatPercent(inflation)} inflation. In U.S.
          data since {SWR_BACKTEST.span.firstDataMonth.slice(0, 4)}, money left alone for {years} years grew at least that fast from{" "}
          {pct2(history(75))} of start months with 75% stocks and {pct2(history(50))} with 50%.{" "}
          <Link href="/fire-statistics#coast-history-heading" className={LINK}>Compare other ages and stock shares</Link>.
        </p>
      </TypeCard>

      <TypeCard type="barista" formula={`Target = annual expenses × ${FIRE_MULTIPLIERS.barista} ÷ withdrawal rate`}>
        <p>Barista FIRE pays for half of your spending from the portfolio. Part-time work or a side income pays the other half.</p>
        <p>
          The pay also counts for Medicaid. If your state expanded it and your income, counting taxable withdrawals but not qualified Roth ones,
          is under the line, pay of at least {usd(ledgerNumber("cms-medicaid-work-income"))} a month (2026 figure) meets the{" "}
          <Link href="/healthcare-bridge#work-rule-heading" className={LINK}>work requirement</Link> that starts in 2027.
        </p>
      </TypeCard>

      <p className="text-sm text-muted-foreground">
        The full derivation is on <Link href="/methodology" className={LINK}>the methodology page</Link>, and the{" "}
        <Link href="/guide" className={LINK}>FIRE guides</Link>{" "}
        hub lists the site&apos;s guides.
      </p>

      <NextStep items={fireTypesNextSteps()} />

      <FAQSection items={FIRE_TYPES_FAQ} title="FIRE Types FAQ" idPrefix="fire-types-faq" className="pt-2" />

      <DisclaimerBanner />

      <AdvisorCta />

      <SourcesReferences sources={SOURCES} />

      <div className="p-6 rounded-xl bg-primary/5 border border-primary/20 text-center">
        <h2 className="text-2xl font-semibold mb-2">See all 5 types on one chart</h2>
        <p className="text-sm text-muted-foreground mb-4">Adjust the sliders and watch all five FIRE timelines update in real time.</p>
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
