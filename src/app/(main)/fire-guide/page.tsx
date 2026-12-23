import type { Metadata } from 'next';
import Link from 'next/link';
import { Calculator } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AuthorByline } from '@/components/common/author-byline';
import { DisclaimerBanner } from '@/components/common/disclaimer-banner';
import { AdvisorCta } from '@/components/common/advisor-cta';
import { SourcesReferences } from '@/components/common/sources-references';
import { Breadcrumbs } from '@/components/common/breadcrumbs';
import { NextStep } from '@/components/common/next-step';
import { fireGuideNextSteps } from '@/lib/next-steps';
import { buildMeta } from '@/lib/seo';
import { chartImage, savingsRateChart } from '@/lib/seo/charts';
import { safeJsonLd } from '@/lib/utils/json-ld';
import { articleJsonLd } from '@/components/common/json-ld';
import { getPageLastModified } from '@/lib/content-pages';
import { GUIDE_DESCRIPTION, GUIDE_PUBLISHED, GUIDE_SOURCES } from './content';
import { GuideSections } from './sections';

const PAGE_PATH = '/fire-guide';
const PAGE_UPDATED = getPageLastModified(PAGE_PATH);
const TITLE = 'The Complete FIRE Guide: 5 FIRE Types and Withdrawal Rates';
const IMAGE = chartImage(savingsRateChart());

export const metadata: Metadata = buildMeta({
  title: TITLE,
  description: GUIDE_DESCRIPTION,
  path: PAGE_PATH,
  ogType: 'article',
  image: IMAGE,
});

const jsonLd = safeJsonLd(
  articleJsonLd({
    headline: TITLE,
    description: GUIDE_DESCRIPTION,
    path: PAGE_PATH,
    image: IMAGE.url,
    datePublished: GUIDE_PUBLISHED,
    dateModified: PAGE_UPDATED,
  }),
);

export default function FireGuidePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <div className="border-b border-border bg-muted/20">
        <div className="mx-auto max-w-4xl px-4 py-10 sm:py-14">
          <Breadcrumbs items={[{ name: 'The Complete FIRE Guide', path: PAGE_PATH }]} />
          <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">The Complete FIRE Guide</h1>
          <p className="mt-3 max-w-2xl text-lg text-muted-foreground">
            FIRE (financial independence, retire early) means saving and investing until your portfolio can pay your living costs. The 4% rule
            sets the target at 25 times your yearly spending: take out 4% in the first year, then raise that amount with inflation. This guide
            covers what the rule leaves open, from how long 4% has lasted to health insurance before Medicare.
          </p>
          <AuthorByline lastUpdated={PAGE_UPDATED} className="mt-3" />
        </div>
      </div>

      <div className="mx-auto max-w-4xl space-y-10 px-4 py-10">
        <GuideSections />

        <NextStep items={fireGuideNextSteps()} />

        <DisclaimerBanner />

        <AdvisorCta />

        <SourcesReferences sources={GUIDE_SOURCES} />

        <div className="rounded-xl border border-primary/20 bg-primary/5 p-6 text-center">
          <h2 className="mb-2 text-2xl font-semibold">Run your own FIRE numbers</h2>
          <p className="mb-4 text-sm text-muted-foreground">
            See all 5 FIRE types on one interactive timeline, built from your own age, income, expenses, and savings rate.
          </p>
          <Link href="/">
            <Button>
              <Calculator className="mr-2 h-4 w-4" />
              Open the Calculator
            </Button>
          </Link>
        </div>
      </div>
    </>
  );
}
