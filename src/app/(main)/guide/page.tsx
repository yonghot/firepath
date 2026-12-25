import { createClient, isSupabaseConfigured } from '@/lib/supabase/server';
import { createGuideService, GuideService } from '@/lib/services/guide.service';
import { Badge } from '@/components/ui/badge';
import { GuideCardLink } from './guide-card-link';
import { BookOpen } from 'lucide-react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { resolveAdSlot } from '@/lib/ad-slots';
import { AdSlot } from '@/components/common/ad-slot';
import { getPremiumStatus } from '@/lib/subscription/premium';
import { safeJsonLd } from '@/lib/utils/json-ld';
import { buildMeta } from '@/lib/seo';
import { Breadcrumbs } from '@/components/common/breadcrumbs';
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
  { href: '/fire-guide', title: 'The Complete FIRE Guide', description: 'How long 4% has lasted, using a 401(k) before 59½, 2027 contribution limits, health insurance and Social Security.', fire_type: 'Guide' },
  { href: '/fire-types', title: 'Compare the Five FIRE Types', description: 'The formula for each type, the amount it needs, and what to check on health insurance.', fire_type: 'Comparison' },
  { href: '/healthcare-bridge', title: 'Healthcare Before Medicare', description: 'Add up the premiums from the day you stop work to 65, with the 2027 rules for savings, Medicaid and sign-up.', fire_type: 'Healthcare' },
  { href: '/methodology', title: 'How We Calculate', description: 'The formulas, the default inputs, and the source behind each published figure.', fire_type: 'Methodology' },
  { href: '/safe-withdrawal-rate-backtest', title: 'Safe Withdrawal Rate Backtest', description: backtestCardDescription(), fire_type: 'Data' },
  { href: '/fire-statistics', title: 'FIRE Target Scenarios', description: 'Targets at nine withdrawal rates, Coast FIRE amounts by years to retirement, and the tables to download.', fire_type: 'Data' },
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

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(itemListJsonLd) }}
      />
      <Breadcrumbs items={[{ name: 'FIRE Guides', path: '/guide' }]} />
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-2">
          <BookOpen className="h-6 w-6 text-[var(--brand-primary)]" />
          <h1 className="text-4xl font-bold">FIRE Guides</h1>
        </div>
        <p className="text-muted-foreground max-w-2xl">
          FIRE means financial independence, retire early. Start with a guide, or go straight to a short answer below. Each answer links to
          the page with the full explanation and its sources.
        </p>
      </div>

      <AnswerBlock entity={GUIDE_HUB_ANSWER} idPrefix="guide-hub-geo" className="mb-8" summaryOnly />

      <div className="grid gap-4 md:grid-cols-2">
        {publishedGuides.map((guide) => (
          <GuideCardLink
            key={guide.href}
            href={guide.href}
            className="group block rounded-xl border bg-card p-6 shadow-sm hover:shadow-md transition-shadow duration-200"
          >
            <Badge variant="secondary" className="mb-3 capitalize">
              {guide.fire_type}
            </Badge>
            <h2 className="text-xl font-semibold group-hover:text-[var(--brand-primary)] transition-colors duration-200">
              {guide.title}
            </h2>
            <p className="text-sm text-muted-foreground mt-2 line-clamp-3">
              {guide.description}
            </p>
          </GuideCardLink>
        ))}
      </div>

      <section aria-labelledby="short-answers-heading" className="mt-12">
        <h2 id="short-answers-heading" className="mb-6 text-2xl font-bold">
          Short answers
        </h2>
        <div className="grid gap-x-8 gap-y-6 md:grid-cols-2">
          {guideAnswers().map(({ question, answer, href, page }) => (
            <div key={href} className="space-y-2">
              <h3 className="text-lg font-semibold">{question}</h3>
              <p className="text-base leading-relaxed">{answer}</p>
              <p className="text-sm">
                <Link href={href} className="underline underline-offset-2 hover:text-primary">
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
