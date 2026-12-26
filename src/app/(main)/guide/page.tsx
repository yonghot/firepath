import { createClient, isSupabaseConfigured } from '@/lib/supabase/server';
import { createGuideService, GuideService } from '@/lib/services/guide.service';
import { GuideCardLink } from './guide-card-link';
import Link from 'next/link';
import type { Metadata } from 'next';
import { resolveAdSlot } from '@/lib/ad-slots';
import { AdSlot } from '@/components/common/ad-slot';
import { getPremiumStatus } from '@/lib/subscription/premium';
import { safeJsonLd } from '@/lib/utils/json-ld';
import { buildMeta } from '@/lib/seo';
import { PageHeader } from '@/components/common/page-header';
import { NextStep } from '@/components/common/next-step';
import { guideHubNextSteps } from '@/lib/next-steps';
import { AnswerBlock } from '@/components/common/answer-block';
import { buildAnswerBlock, type GeoAnswerEntity } from '@/lib/seo/geo';
import { guideAnswers } from '@/lib/seo/guide-answers';
import { calculateFIRE } from '@/lib/engine/fire-calculator';
import { DEFAULT_INPUT } from '@/constants/fire-defaults';
import { formatCurrencyFull, formatPercent } from '@/lib/utils/format';
import { SWR_STAT } from '@/lib/figures';
import { getPageLastModified } from '@/lib/content-pages';
import { SITE_URL } from '@/lib/site';
import { backtestCardDescription } from '@/lib/data/swr-backtest';

export const metadata: Metadata = buildMeta({
  title: 'FIRE Guides: Short Answers to Early Retirement Questions',
  description:
    'Short answers on the five FIRE types, the 4% rule, 401(k) withdrawals before 59½, 2027 limits and health insurance before Medicare, with the page behind each.',
  path: '/guide',
  ogType: 'article',
});

const { annualExpenses, safeWithdrawalRate } = DEFAULT_INPUT;

const GUIDE_HUB_ANSWER: GeoAnswerEntity = buildAnswerBlock({
  query: 'Where should you start if you are new to FIRE?',
  answer:
    `With your own number: yearly spending divided by a withdrawal rate. At ${formatPercent(safeWithdrawalRate)}, spending of ${formatCurrencyFull(annualExpenses)} a year needs ` +
    `${formatCurrencyFull(calculateFIRE(DEFAULT_INPUT).results.regular.targetAmount)}. Then check two things that can change it: how long that rate has lasted in the past, and what health insurance costs before Medicare starts at 65.`,
  lastUpdated: getPageLastModified('/guide'),
  tableHeaders: [],
  tableRows: [],
  factors: [],
  stats: [SWR_STAT],
});

const PUBLISHED_GUIDES = [
  { href: '/fire-guide', title: 'The Complete FIRE Guide', description: 'How long 4% has lasted, using a 401(k) before 59½, 2027 contribution limits, health insurance and Social Security.' },
  { href: '/fire-types', title: 'Compare the Five FIRE Types', description: 'The formula for each type, the amount it needs, and what to check on health insurance.' },
  { href: '/healthcare-bridge', title: 'Healthcare Before Medicare', description: 'Add up the premiums from the day you stop work to 65, with the 2027 rules for savings, Medicaid and sign-up.' },
  { href: '/poverty-guidelines-2027', title: '2027 Federal Poverty Guidelines', description: 'The 2027 guidelines (our estimate until HHS publishes them), the Medicaid line and the income line for 2027 health plans.' },
  { href: '/methodology', title: 'How We Calculate', description: 'The formulas, the default inputs, and the source behind each published figure.' },
  { href: '/safe-withdrawal-rate-backtest', title: 'Safe Withdrawal Rate Backtest', description: backtestCardDescription() },
  { href: '/fire-statistics', title: 'FIRE Target Scenarios', description: 'Targets at nine withdrawal rates, Coast FIRE amounts by years to retirement, and the tables to download.' },
];

export default async function GuidesIndexPage() {
  // createClient() calls cookies(); wrapping it in try/catch swallows Next's dynamic bailout and 500s the static page.
  let guides: Awaited<ReturnType<GuideService['listAll']>> = [];
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    try {
      guides = await createGuideService(supabase).listAll();
    } catch {
      guides = [];
    }
  }

  const { isPremium } = await getPremiumStatus();

  const publishedGuides = [
    ...PUBLISHED_GUIDES,
    ...guides.map((guide) => ({ ...guide, href: `/guide/${guide.slug}` })),
  ];
  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'FIRE Guides',
    itemListElement: publishedGuides.map((g, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: g.title,
      url: `${SITE_URL}${g.href}`,
    })),
  };

  const [startGuide, ...otherGuides] = publishedGuides;

  return (
    <div className="mx-auto max-w-6xl px-4 pt-5 sm:pt-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(itemListJsonLd) }}
      />
      <PageHeader title="FIRE Guides" crumbs={[{ name: 'FIRE Guides', path: '/guide' }]} updated={getPageLastModified('/guide')}>
        <p>
          FIRE means financial independence, retire early. Start with a guide, or go straight to a short answer that links to the full
          explanation and its sources.
        </p>
      </PageHeader>

      <div data-guide-list="true" className="mt-10 max-w-read">
        <h2 className="text-2xl font-semibold">
          <GuideCardLink
            href={startGuide.href}
            className="inline-block rounded-sm underline underline-offset-4 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            {startGuide.title}
          </GuideCardLink>
        </h2>
        <p className="mt-3">{startGuide.description}</p>
        <ul className="mt-8 space-y-4">
          {otherGuides.map((guide) => (
            <li key={guide.href}>
              <GuideCardLink
                href={guide.href}
                className="inline-flex min-h-8 items-center rounded-sm font-medium underline underline-offset-4 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                {guide.title}
              </GuideCardLink>
              <p className="text-sm text-muted-foreground">{guide.description}</p>
            </li>
          ))}
        </ul>
      </div>

      <AnswerBlock entity={GUIDE_HUB_ANSWER} idPrefix="guide-hub-geo" className="mt-16" summaryOnly />

      <section aria-labelledby="short-answers-heading" data-visit-section="short-answers" className="mt-16">
        <h2 id="short-answers-heading" className="text-2xl font-semibold">
          Short answers
        </h2>
        <div className="mt-4 grid gap-x-16 gap-y-8 lg:grid-cols-2">
          {guideAnswers().map(({ question, answer, href, page }) => (
            <div key={href} className="max-w-read">
              <h3 className="text-lg font-semibold text-balance">{question}</h3>
              <p className="mt-3">{answer}</p>
              <p className="mt-2">
                <Link href={href} className="inline-block underline underline-offset-4 hover:text-primary">
                  {page}
                </Link>
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Ad (free tier only) */}
      {!isPremium && <AdSlot slot={resolveAdSlot('guide')} />}

      <NextStep items={guideHubNextSteps()} className="mt-24" />
    </div>
  );
}
