import type { Metadata } from 'next';
import { ButtonLink } from '@/components/common/button-link';
import { DataTable, TwoLines } from '@/components/common/data-table';
import { UpgradeButton } from '@/components/features/subscription/upgrade-button';
import { isPremiumPurchasable } from '@/lib/premium-availability';
import { robotsForPath } from '@/lib/noindex-paths';
import { getPremiumStatus } from '@/lib/subscription/premium';
import { buildMeta } from '@/lib/seo';
import { PageHeader } from '@/components/common/page-header';

export async function generateMetadata(): Promise<Metadata> {
  return buildMeta({
    title: 'Premium Plans: FIREPath Calculator and Guides Are Free',
    description: isPremiumPurchasable()
      ? 'Compare the free FIREPath plan with Premium: Monte Carlo simulations, portfolio optimization, unlimited saves, and PDF reports.'
      : 'Premium plans are not offered right now. The FIREPath calculator, guides and data downloads are free to use.',
    path: '/premium',
    robots: robotsForPath('/premium'),
  });
}

const FEATURES = [
  { name: 'FIRE Calculator', free: true, premium: true },
  { name: 'Timeline Chart', free: true, premium: true },
  { name: 'URL Sharing', free: true, premium: true },
  { name: 'Save Calculations', free: '5 max', premium: 'Unlimited' },
  { name: 'Scenario Comparison', free: '2 max', premium: 'Unlimited' },
  { name: 'Monte Carlo Simulation', free: false, premium: true },
  { name: 'Portfolio Optimization', free: false, premium: true },
  { name: 'Inflation Scenarios', free: false, premium: true },
  { name: 'PDF Reports', free: false, premium: true },
  { name: 'Ad-Free Experience', free: false, premium: true },
];

function featureValue(value: boolean | string): string {
  if (typeof value === 'string') return value;
  return value ? 'Yes' : 'No';
}

export default async function PremiumPage() {
  if (!isPremiumPurchasable()) {
    return (
      <div className="mx-auto max-w-6xl px-4 pt-5 sm:pt-10">
        <PageHeader title="Premium Plans" crumbs={[{ name: 'Premium', path: '/premium' }]}>
          <p>Premium plans are not offered right now. The calculator, guides and data downloads are free.</p>
        </PageHeader>
        <ButtonLink href="/" className="mt-6">
          Open the calculator
        </ButtonLink>
      </div>
    );
  }

  const { isPremium } = await getPremiumStatus();

  return (
    <div className="mx-auto max-w-6xl px-4 pt-5 sm:pt-10">
      <PageHeader title="Premium Plans" crumbs={[{ name: 'Premium', path: '/premium' }]}>
        <p>Advanced simulations and unlimited saves for serious FIRE planners.</p>
      </PageHeader>

      <div className="mt-10 max-w-read">
        <DataTable
          caption="Free and Premium plans"
          headers={['Feature', 'Free', 'Premium']}
          rows={[
            ['Price', '$0', <TwoLines key="premium-price" value="$4.99/month" note="Most Popular" />],
            ...FEATURES.map((f) => [f.name, featureValue(f.free), featureValue(f.premium)]),
          ]}
        />
        <div className="mt-4 max-w-sm">
          <UpgradeButton enabled isPremium={isPremium} />
        </div>
      </div>
    </div>
  );
}
