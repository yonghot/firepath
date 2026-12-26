import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { AgeLine } from "@/components/common/age-line";
import { DisclaimerBanner } from "@/components/common/disclaimer-banner";
import { AdvisorCta } from "@/components/common/advisor-cta";
import { SourcesReferences } from "@/components/common/sources-references";
import { FAQSection, type FaqItem } from "@/components/common/faq-section";
import { articleJsonLd } from "@/components/common/json-ld";
import { AnswerBlock } from "@/components/common/answer-block";
import { ChartFigure } from "@/components/common/chart-figure";
import { PageHeader } from "@/components/common/page-header";
import { NextStep } from "@/components/common/next-step";
import { DEFAULT_INPUT, FIRE_MULTIPLIERS, MAX_SIMULATION_AGE } from "@/constants/fire-defaults";
import { FIRE_COLORS, FIRE_LABELS } from "@/constants/fire-colors";
import { sourceList } from "@/lib/data/source-list";
import { ledgerNumber } from "@/lib/data/source-ledger";
import { WORK_LOOKBACK } from "@/lib/seo/healthcare-facts";
import { SWR_BACKTEST, pct2 } from "@/lib/data/swr-backtest";
import { calculateFIRE } from "@/lib/engine/fire-calculator";
import { coastThresholdAtAge } from "@/lib/engine/coast-threshold";
import { resultRows, yearlySavings } from "@/lib/engine/result-view";
import { EXPECTED_RETURN_STAT, SWR_STAT } from "@/lib/figures";
import { fireTypesNextSteps } from "@/lib/next-steps";
import { buildMeta } from "@/lib/seo";
import { chartImage, fireTypesChart } from "@/lib/seo/charts";
import { buildAnswerBlock, type GeoAnswerEntity } from "@/lib/seo/geo";
import { incomeRows } from "@/lib/seo/healthcare-facts";
import { getPageLastModified } from "@/lib/content-pages";
import { formatCurrencyFull, formatPercent } from "@/lib/utils/format";
import { safeJsonLd } from "@/lib/utils/json-ld";
import { TypesTable, type TypeRow } from "./types-table";

const PATH = "/fire-types";
const TITLE = "FIRE Types Explained: Lean, Regular, Fat, Coast, Barista";
const DESCRIPTION =
  "What Lean, Regular, Fat, Coast and Barista FIRE mean, the formula for each, the amount you need, and what to check on health insurance before 65.";
const PAGE_UPDATED = getPageLastModified(PATH);
const IMAGE = chartImage(fireTypesChart());

export const metadata: Metadata = buildMeta({ title: TITLE, description: DESCRIPTION, path: PATH, ogType: "article", image: IMAGE });

const usd = formatCurrencyFull;
const output = calculateFIRE(DEFAULT_INPUT);
const { results } = output;
const { annualExpenses, safeWithdrawalRate, currentAge, retirementAge, expectedReturn, inflation } = DEFAULT_INPUT;
const swrText = `${safeWithdrawalRate * 100}%`;
const share = (type: keyof typeof FIRE_MULTIPLIERS) => `${Math.round(FIRE_MULTIPLIERS[type] * 100)}%`;
const LINK = "underline underline-offset-4 hover:text-primary";

const TYPES = ["lean", "regular", "fat", "coast", "barista"] as const;
type FireType = (typeof TYPES)[number];

const TYPE_ROWS: TypeRow[] = TYPES.map((type) => ({
  type,
  share: type === "coast" ? "discounted seed" : share(type),
  amount: usd(results[type].targetAmount),
  reachAge: results[type].reachAge,
}));

const FIRE_TYPES_ANSWER: GeoAnswerEntity = buildAnswerBlock({
  query: "How much do you need to retire early with each FIRE type?",
  answer:
    `If you spend ${usd(annualExpenses)} a year and withdraw ${swrText}, Regular FIRE needs ${usd(results.regular.targetAmount)}, ` +
    `Lean FIRE ${usd(results.lean.targetAmount)}, Fat FIRE ${usd(results.fat.targetAmount)} and Barista FIRE ${usd(results.barista.targetAmount)}. ` +
    `Coast FIRE needs ${usd(results.coast.targetAmount)} today for a ${currentAge}-year-old who retires at ${retirementAge}. ` +
    `The Lean, Regular, Fat and Barista targets are annual expenses times the type's multiplier, divided by the withdrawal rate; the Coast FIRE seed is the Regular FIRE target discounted to today.`,
  lastUpdated: PAGE_UPDATED,
  tableHeaders: ["FIRE type", "Share of spending", "Target", "Reached at default inputs"],
  tableRows: TYPE_ROWS.map(({ type, share: paysFor, amount, reachAge }) => {
    const at = reachAge === null ? "after 80" : `age ${reachAge}`;
    return type === "coast"
      ? { label: `${FIRE_LABELS.coast} (seed needed today)`, values: [paysFor, amount, `Coast-ready at ${at}`] }
      : { label: FIRE_LABELS[type], values: [paysFor, amount, reachAge === null ? "After 80" : `Age ${reachAge}`] };
  }),
  factors: [
    "Your yearly spending, the base for each target",
    "The share of spending each type covers",
    "The withdrawal rate, the part of the portfolio you take out in the first year",
    "For Coast FIRE, the years until you retire and your return after inflation",
    "For the age reached, what you have now and what you add each year",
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
  ["healthcare-gov-income-kinds", "HealthCare.gov: Income to include", "Gains, dividends, interest and Social Security count."],
  ["irs-roth-conversion-taxable", "IRS: Questions on IRAs", "The tax on a Roth conversion."],
  ["cms-medicaid-work-income", "CMS: Medicaid work requirement fact sheet", "Monthly income that meets the requirement."],
  ["cms-medicaid-lookback", "CMS bulletin, December 8, 2025", "The months the work requirement looks at."],
  ["dol-federal-minimum-wage", "U.S. Department of Labor: Minimum wage", "The hourly wage behind the monthly income figure."],
  ["aaii-1998-payout-study-design", "AAII Journal, February 1998", "Design of the Trinity Study: payout periods of 15 to 30 years, U.S. data for 1926 to 1995."],
]);

const pageJson = safeJsonLd(
  articleJsonLd({ headline: TITLE, description: DESCRIPTION, path: PATH, image: IMAGE.url, datePublished: "2026-07-01", dateModified: PAGE_UPDATED }),
);

interface TypeSectionProps {
  type: FireType;
  intro: ReactNode;
  formula: string;
  children: ReactNode;
}

function TypeSection({ type, intro, formula, children }: TypeSectionProps) {
  return (
    <section id={type} aria-labelledby={`${type}-heading`} className="max-w-read scroll-mt-20">
      <h2 id={`${type}-heading`} className="flex items-center gap-2 text-2xl font-semibold">
        <span aria-hidden="true" className="size-3 shrink-0 rounded-full" style={{ backgroundColor: FIRE_COLORS[type] }} />
        {FIRE_LABELS[type]}
      </h2>
      <p className="mt-3">{intro}</p>
      <p className="mt-4 font-mono text-sm">{formula}</p>
      <div className="mt-4 space-y-4">{children}</div>
    </section>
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

  const reached = resultRows(DEFAULT_INPUT, output).filter((row) => row.age !== null);
  const regularAge = results.regular.reachAge ?? MAX_SIMULATION_AGE;

  return (
    <div className="mx-auto max-w-6xl px-4 pt-5 sm:pt-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: pageJson }} />

      <PageHeader title="FIRE types explained: what does each one need?" crumbs={[{ name: "FIRE Types", path: PATH }]} updated={PAGE_UPDATED}>
        FIRE stands for financial independence, retire early. The five types differ in one question: how much of your spending does the portfolio
        have to pay?
      </PageHeader>

      <div className="mt-8 max-w-3xl">
        <TypesTable caption={`Data breakdown for ${FIRE_TYPES_ANSWER.query}`} rows={TYPE_ROWS} />
        <AgeLine
          className="mt-6"
          from={currentAge}
          to={MAX_SIMULATION_AGE}
          segment={[currentAge, regularAge]}
          marks={reached.map((row) => ({ key: row.type, age: row.age!, color: FIRE_COLORS[row.type], strong: row.type === "regular" }))}
          label={`Ages from ${currentAge} to ${MAX_SIMULATION_AGE}. Reached: ${reached.map((row) => `${row.name} at ${row.ageText}`).join(", ")}.`}
        />
        <p className="mt-3 max-w-note text-sm text-muted-foreground">
          For {usd(annualExpenses)} of yearly spending at a {swrText} withdrawal rate. The ages are for a {currentAge}-year-old with{" "}
          {usd(DEFAULT_INPUT.currentNetWorth)} invested who saves {usd(yearlySavings(DEFAULT_INPUT))} a year out of{" "}
          {usd(DEFAULT_INPUT.annualIncome)} before tax.
        </p>
      </div>

      <div className="mt-16 space-y-16">
        <div>
          <AnswerBlock entity={FIRE_TYPES_ANSWER} idPrefix="fire-types-geo" summaryOnly />
          <h3 className="mt-8 text-lg font-semibold">Factors that affect this number</h3>
          <ul className="mt-3 max-w-read list-disc space-y-1 pl-5">
            {FIRE_TYPES_ANSWER.factors.map((factor) => (
              <li key={factor}>{factor}</li>
            ))}
          </ul>
        </div>

        <ChartFigure chart={fireTypesChart()} />

        <TypeSection
          type="lean"
          formula={`Target = annual expenses × ${FIRE_MULTIPLIERS.lean} ÷ withdrawal rate`}
          intro={
            <>
              Lean FIRE pays for {share("lean")} of what you spend now. It suits people whose costs will fall for good, for example when a
              mortgage is paid off.
            </>
          }
        >
          <p>
            A small budget also changes your health insurance. For one person in the 48 states and D.C., an income of{" "}
            {usd(annualExpenses * FIRE_MULTIPLIERS.lean)} is above {usd(single.medicaidLine)}, the Medicaid line on the 2026 poverty figures where
            the state expanded it. It is inside the range for Marketplace savings, unless your state covers that income with a program of its
            own.{" "}
            <Link href="/healthcare-bridge#income-heading" className={LINK}>See the 2027 income lines</Link>.
          </p>
        </TypeSection>

        <TypeSection
          type="regular"
          formula="Target = annual expenses ÷ withdrawal rate"
          intro={
            <>
              Regular FIRE pays for all of your current spending, so your way of life stays the same. The other types are measured against it.
            </>
          }
        >
          <p>
            The withdrawal rate sets the multiple: {multipleAt(0.04)} yearly spending at 4%, {multipleAt(0.035)} at 3.5% and {multipleAt(0.03)} at
            3%. The <Link href="/safe-withdrawal-rate-backtest" className={LINK}>backtest</Link> shows how long each rate has lasted.
          </p>
        </TypeSection>

        <TypeSection
          type="fat"
          formula={`Target = annual expenses × ${FIRE_MULTIPLIERS.fat} ÷ withdrawal rate`}
          intro={
            <>
              Fat FIRE pays for {share("fat")} of your current spending. The extra half can go to travel, help at home or a bad year in the market.
            </>
          }
        >
          <p>
            Watch the point where the federal credit for a Marketplace plan stops. For 2027 that is {usd(single.creditLimit)} of yearly income for one person in the 48
            states and D.C.{" "}
            {fatBudget < single.creditLimit
              ? `A Fat FIRE budget of ${usd(fatBudget)} is ${usd(single.creditLimit - fatBudget)} under it. Tax on withdrawals from a traditional IRA or 401(k) comes on top of your spending, so the income you need can pass the line, and then there is no federal credit.`
              : `An income that covers a Fat FIRE budget of ${usd(fatBudget)} is past it.`}{" "}
            Qualified Roth withdrawals do not count as income.
          </p>
        </TypeSection>

        <TypeSection
          type="coast"
          formula="Coast seed = Regular FIRE target ÷ (1 + real return)^(years to retirement)"
          intro={
            <>
              Coast FIRE is the amount that, left untouched, grows into the Regular target by the age you plan to retire. You still work to pay
              today&apos;s bills, but you no longer have to save for retirement.
            </>
          }
        >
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
        </TypeSection>

        <TypeSection
          type="barista"
          formula={`Target = annual expenses × ${FIRE_MULTIPLIERS.barista} ÷ withdrawal rate`}
          intro={
            <>
              Barista FIRE pays for half of your spending from the portfolio. Part-time work or a side income pays the other half.
            </>
          }
        >
          <p>
            The pay also counts for Medicaid. If your state expanded it and your income is under the Medicaid line (taxable IRA and 401(k)
            withdrawals, Roth conversions, gains, dividends, interest and all Social Security benefits count; qualified Roth withdrawals do
            not), pay of at least {usd(ledgerNumber("cms-medicaid-work-income"))} a month, which is{" "}
            {ledgerNumber("cms-medicaid-work-hours")} times the ${ledgerNumber("dol-federal-minimum-wage")} federal minimum wage, meets the{" "}
            <Link href="/healthcare-bridge#work-rule-heading" className={LINK}>work requirement</Link> that starts in 2027. {WORK_LOOKBACK}
          </p>
        </TypeSection>

        <p className="max-w-note text-sm text-muted-foreground">
          The full derivation is on <Link href="/methodology" className={LINK}>the methodology page</Link>, and the{" "}
          <Link href="/guide" className={LINK}>FIRE guides</Link>{" "}
          hub lists the site&apos;s guides.
        </p>

        <NextStep items={fireTypesNextSteps()} />

        <FAQSection items={FIRE_TYPES_FAQ} title="FIRE Types FAQ" idPrefix="fire-types-faq" />

        <DisclaimerBanner />

        <AdvisorCta />

        <SourcesReferences sources={SOURCES} />
      </div>
    </div>
  );
}
