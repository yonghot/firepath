import type { Metadata } from "next";
import Link from "next/link";
import { Calculator, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AuthorByline } from "@/components/common/author-byline";
import { DisclaimerBanner } from "@/components/common/disclaimer-banner";
import { SourcesReferences } from "@/components/common/sources-references";
import { Breadcrumbs } from "@/components/common/breadcrumbs";
import { fireStatisticsDatasetJsonLd } from "@/components/common/json-ld";
import { sourceList } from "@/lib/data/source-list";
import { buildMeta } from "@/lib/seo";
import { chartImage, coastHistoryChart } from "@/lib/seo/charts";
import { buildFireStatisticsDataset } from "@/lib/seo/statistics";
import { safeJsonLd } from "@/lib/utils/json-ld";
import { CoastAmounts, CoastHistory, ReachAges, SCENARIO_HEADINGS, TargetsByRate } from "./scenario-grids";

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
  ["fred-cpiaucns-cagr-1913-2026", "FRED: Consumer price index (CPIAUCNS)", "Long-run U.S. inflation. The default inflation rate is a FIREPath assumption."],
]);

export default function FireStatisticsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 space-y-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: datasetJson }} />

      <Breadcrumbs items={[{ name: "FIRE Target Scenarios", path: "/fire-statistics" }]} />

      <div>
        <div className="flex items-center gap-2 mb-2">
          <BarChart3 className="h-6 w-6 text-[var(--brand-primary)]" aria-hidden="true" />
          <h1 className="text-4xl font-bold">FIRE Target Scenarios</h1>
        </div>
        <AuthorByline lastUpdated={dataset.lastUpdated} className="mb-4" />
        <p className="text-muted-foreground">
          Four tables that show how the amounts move when the inputs change. An input that a table does not name stays at the calculator&apos;s
          default. These are calculated scenarios, not survey data.
        </p>
      </div>

      <TargetsByRate dataset={dataset} />
      <CoastAmounts dataset={dataset} />
      <CoastHistory />
      <ReachAges dataset={dataset} />

      <section aria-labelledby="downloads-heading" className="rounded-xl border bg-card p-6 space-y-3">
        <h2 id="downloads-heading" className="text-xl font-semibold">
          Download the data
        </h2>
        <p className="text-sm text-muted-foreground">
          The target, Coast FIRE amount and age tables, free to reuse under{" "}
          <a href="https://creativecommons.org/licenses/by/4.0/" rel="noopener noreferrer" className="underline underline-offset-2">
            CC BY 4.0
          </a>{" "}
          with credit to FIREPath. The market history table is not in the files.
        </p>
        <div className="flex flex-wrap gap-3">
          {["data.json", "data.csv"].map((file) => (
            <a
              key={file}
              href={`/${file}`}
              className="inline-flex items-center rounded-md border px-3 py-1.5 text-xs font-medium underline underline-offset-2 hover:shadow-md transition-shadow duration-150"
            >
              {file}
            </a>
          ))}
        </div>
      </section>

      <p className="text-sm text-muted-foreground">
        The formulas are on{" "}
        <Link href="/methodology" className="underline underline-offset-2">
          the methodology page
        </Link>
        .
      </p>

      <DisclaimerBanner />

      <SourcesReferences sources={SOURCES} />

      <div className="p-6 rounded-xl bg-primary/5 border border-primary/20 text-center">
        <h2 className="text-2xl font-semibold mb-2">See your own numbers</h2>
        <p className="text-sm text-muted-foreground mb-4">Replace the default inputs with your own to see your FIRE targets.</p>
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
