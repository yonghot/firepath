import type { Metadata } from 'next';
import { CalculatorClient } from '@/components/features/calculator/calculator-client';
import { FAQSection } from '@/components/common/faq-section';
import { calculatorAppJsonLd, breadcrumbJsonLd } from '@/components/common/json-ld';
import { ResultMonetization } from '@/components/monetization/ResultMonetization';
import { parseFeaturedPartners } from '@/lib/monetization';
import { EmailMyResultsGate } from '@/components/features/calculator/email-my-results-gate';
import { HowItWorksFire } from '@/components/common/how-it-works-fire';
import { RecentCalculations } from '@/components/common/recent-calculations';
import { EmbedSnippet } from '@/components/common/embed-snippet';
import { AnswerBlock } from '@/components/common/answer-block';
import { HomeExplore } from '@/components/common/home-explore';
import { HOME_ANSWER_LEAD, MAIN_CALCULATOR_ANSWER } from '@/lib/seo/geo-entities';
import { getPremiumStatus } from '@/lib/subscription/premium';
import { isPremiumPurchasable } from '@/lib/premium-availability';
import { getPageLastModified } from '@/lib/content-pages';
import { buildMeta } from '@/lib/seo';

// Absolute title bypasses the "%s | FIREPath" template; it is the same text as the H1 so search engines have nothing to rewrite.
const HOME_TITLE = 'FIRE Calculator: How Much Do You Need to Retire Early?';

const homeMeta = buildMeta({
  title: HOME_TITLE,
  description:
    'Free FIRE calculator: enter your age, expenses and savings to see how much you need to retire early under Lean, Regular, Fat, Coast and Barista FIRE.',
  path: '/',
});

export const metadata: Metadata = {
  ...homeMeta,
  title: { absolute: HOME_TITLE },
};

export default async function CalculatorPage() {
  // Free tier sees ads; premium is ad-free.
  const { isPremium } = await getPremiumStatus();
  const pageUpdated = getPageLastModified('/');

  return (
    <>
      {/* 부속P CODE-02: FAQPage JSON-LD is no longer emitted here (deprecated
          for SERP display in 2026) — FAQSection below still renders the same
          Q&A as on-page H2/H3 text for GEO. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(calculatorAppJsonLd({ dateModified: pageUpdated })),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd([{ name: 'Home', path: '/' }])),
        }}
      />
      <div className="mx-auto max-w-6xl px-4 pt-5 sm:pt-10">
        <h1 className="max-w-4xl text-3xl font-bold text-balance sm:text-4xl">{HOME_TITLE}</h1>
        <p data-answer-lead="true" data-visit-section="top" className="mt-2 max-w-2xl text-pretty lg:mt-3 lg:text-lg">
          Spending {HOME_ANSWER_LEAD.spending} a year takes {HOME_ANSWER_LEAD.target} at a {HOME_ANSWER_LEAD.rate} withdrawal
          rate. Enter your numbers to see your amount and age.
        </p>

        <div className="mt-5 lg:mt-10">
          <CalculatorClient premiumAvailable={isPremiumPurchasable()} lastUpdated={pageUpdated} />
        </div>

        {/* Below the result and at least 150px from any button or link of it (docs/ad-exclusion-zones.md). */}
        <ResultMonetization
          isPremium={isPremium}
          featuredPartners={parseFeaturedPartners(process.env.MON_FEATURED_PARTNERS)}
        />
        <div className="mt-6">
          <EmailMyResultsGate />
        </div>

        <div className="mt-16 space-y-16">
          <RecentCalculations />
          <AnswerBlock entity={MAIN_CALCULATOR_ANSWER} idPrefix="home-geo" />
          <HowItWorksFire />
          <FAQSection />
          <EmbedSnippet />
          <HomeExplore />
        </div>
      </div>
    </>
  );
}
