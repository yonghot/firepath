import type { Metadata } from "next";
import Link from "next/link";
import { DisclaimerBanner } from "@/components/common/disclaimer-banner";
import { SourcesReferences } from "@/components/common/sources-references";
import { ArticleSection } from "@/components/common/article-section";
import { NextStep } from "@/components/common/next-step";
import { PageHeader } from "@/components/common/page-header";
import { WithContents } from "@/components/common/page-contents";
import { fireStatisticsDatasetJsonLd } from "@/components/common/json-ld";
import { sourceList } from "@/lib/data/source-list";
import { fireGuideNextSteps, type NextStepItem } from "@/lib/next-steps";
import { buildMeta } from "@/lib/seo";
import { chartImage, coastHistoryChart } from "@/lib/seo/charts";
import { buildFireStatisticsDataset } from "@/lib/seo/statistics";
import { safeJsonLd } from "@/lib/utils/json-ld";
import { CoastAmounts, CoastHistory, ReachAges, SCENARIO_HEADINGS, ScenarioAnswer, TargetsByRate } from "./scenario-grids";

const IMAGE = chartImage(coastHistoryChart());

export const metadata: Metadata = buildMeta({
  title: "FIRE Target Scenarios: Amounts by Type and Withdrawal Rate",
  description:
    "Calculated scenarios, not survey data: what each FIRE type needs at nine withdrawal rates, Coast FIRE amounts and how often U.S. markets grew enough for them.",
  path: "/fire-statistics",
  ogType: "article",
  image: IMAGE,
});

const dataset = buildFireStatisticsDataset();

const DATASET_DESCRIPTION =
  "Target amounts for Barista, Lean, Regular and Fat FIRE at nine withdrawal rates, the Coast FIRE amount for 10 to 40 years at five returns, and the age at which the Regular FIRE target is reached by yearly spending and savings rate. Calculated by FIREPath at its default inputs, not survey data.";

const datasetJson = safeJsonLd(
  fireStatisticsDatasetJsonLd({
    dateModified: dataset.lastUpdated,
    description: DATASET_DESCRIPTION,
    image: IMAGE.url,
    variableMeasured: [SCENARIO_HEADINGS.swr, SCENARIO_HEADINGS.coast, SCENARIO_HEADINGS.reach],
  }),
);

const SOURCES = sourceList([
  ["shiller-ie-data", "Robert Shiller: U.S. stock market data", "Monthly stock, bond and price data behind the Coast FIRE history."],
  ["nyu-histretsp", "NYU Stern: Historical returns on stocks, bonds and bills", "Long-run U.S. stock return. The default return is a FIREPath assumption."],
  ["bls-cpi-u-cagr-1913-2026", "BLS: Consumer Price Index (CUUR0000SA0)", "Long-run U.S. inflation. The default inflation rate is a FIREPath assumption."],
]);

const CONTENTS = [
  { id: "swr-grid-heading", label: "By withdrawal rate" },
  { id: "coast-grid-heading", label: "Coast FIRE amounts" },
  { id: "reach-grid-heading", label: "Age you reach Regular FIRE" },
  { id: "coast-history-heading", label: "How often Coast FIRE grew enough" },
  { id: "downloads-heading", label: "Download the data" },
];

const [, typesStep, healthcareStep] = fireGuideNextSteps();
const NEXT_STEPS: NextStepItem[] = [
  {
    slot: "calc",
    href: "/",
    path: "/",
    title: "See your own numbers",
    reason: "Replace the default inputs with your own to see your FIRE targets.",
  },
  typesStep,
  healthcareStep,
];

const LINK = "underline underline-offset-4 hover:text-primary";
const DOWNLOAD = `inline-flex min-h-11 items-center rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${LINK}`;

export default function FireStatisticsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-5 sm:pt-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: datasetJson }} />

      <PageHeader
        title="How much do you need at each withdrawal rate, and for Coast FIRE over time?"
        crumbs={[{ name: "FIRE Target Scenarios", path: "/fire-statistics" }]}
        updated={dataset.lastUpdated}
      >
        <ScenarioAnswer dataset={dataset} />
        <p className="mt-2 max-w-note text-sm text-muted-foreground">
          Four tables that show how the amounts move when the inputs change. An input that a table does not name stays at the
          calculator&apos;s default. These are calculated scenarios, not survey data.
        </p>
      </PageHeader>

      <WithContents items={CONTENTS}>
        <TargetsByRate dataset={dataset} />
        <CoastAmounts dataset={dataset} />
        <ReachAges dataset={dataset} />
        <CoastHistory />

        <ArticleSection id="downloads-heading" heading="Download the data">
          <p>
            The target, Coast FIRE amount and age tables, free to reuse under{" "}
            <a href="https://creativecommons.org/licenses/by/4.0/" rel="noopener noreferrer" className={LINK}>
              CC BY 4.0
            </a>{" "}
            with credit to FIREPath. The market history table is not in the files.
          </p>
          <ul className="flex flex-wrap gap-x-8">
            {["data.json", "data.csv"].map((file) => (
              <li key={file}>
                <a href={`/${file}`} className={DOWNLOAD}>
                  {file}
                </a>
              </li>
            ))}
          </ul>
          <p>
            The formulas are on{" "}
            <Link href="/methodology" className={LINK}>
              the methodology page
            </Link>
            .
          </p>
        </ArticleSection>

        <NextStep items={NEXT_STEPS} />
        <DisclaimerBanner />
        <SourcesReferences sources={SOURCES} />
      </WithContents>
    </div>
  );
}
