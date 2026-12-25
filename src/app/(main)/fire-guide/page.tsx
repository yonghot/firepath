import type { Metadata } from 'next';
import { DisclaimerBanner } from '@/components/common/disclaimer-banner';
import { AdvisorCta } from '@/components/common/advisor-cta';
import { SourcesReferences } from '@/components/common/sources-references';
import { PageHeader } from '@/components/common/page-header';
import { WithContents } from '@/components/common/page-contents';
import { NextStep } from '@/components/common/next-step';
import { fireGuideNextSteps } from '@/lib/next-steps';
import { buildMeta } from '@/lib/seo';
import { chartImage, savingsRateChart } from '@/lib/seo/charts';
import { safeJsonLd } from '@/lib/utils/json-ld';
import { articleJsonLd } from '@/components/common/json-ld';
import { getPageLastModified } from '@/lib/content-pages';
import { GUIDE_DESCRIPTION, GUIDE_PUBLISHED, GUIDE_SOURCES } from './content';
import { GUIDE_CONTENTS, GuideSections } from './sections';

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
    <div className="mx-auto max-w-6xl px-4 pt-5 sm:pt-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <PageHeader title="The Complete FIRE Guide" crumbs={[{ name: 'The Complete FIRE Guide', path: PAGE_PATH }]} updated={PAGE_UPDATED}>
        FIRE (financial independence, retire early) means saving and investing until your portfolio can pay your living costs. The 4% rule sets
        the target at 25 times your yearly spending: take out 4% in the first year, then raise that amount with inflation.
      </PageHeader>

      <WithContents items={GUIDE_CONTENTS}>
        <GuideSections />

        <NextStep items={fireGuideNextSteps()} />

        <DisclaimerBanner />

        <AdvisorCta />

        <SourcesReferences sources={GUIDE_SOURCES} />
      </WithContents>
    </div>
  );
}
