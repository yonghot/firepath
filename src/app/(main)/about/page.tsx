import type { Metadata } from 'next';
import Link from 'next/link';
import { ButtonLink } from '@/components/common/button-link';
import { buildMeta } from '@/lib/seo';
import { PageHeader } from '@/components/common/page-header';
import { UpdatedBadge } from '@/components/common/updated-badge';
import { getPageLastModified } from '@/lib/content-pages';
import { PUBLISHER } from '@/lib/site';

export const metadata: Metadata = buildMeta({
  title: 'About FIREPath: Our Editorial Standards and Sources',
  description:
    'FIREPath is a free FIRE calculator comparing Lean, Regular, Fat, Coast, and Barista FIRE on one timeline. Read our mission, editorial standards, and sourcing.',
  path: '/about',
});

/**
 * /about page — publisher identity and E-E-A-T signals for AdSense approval.
 *
 * Establishes:
 * - What FIREPath is and who runs it
 * - Editorial independence and editorial standards
 * - Transparency about the tool's purpose and limitations
 * - Links to methodology, contact, and legal pages
 */
export default function AboutPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-5 sm:pt-10">
      <PageHeader title="About FIREPath" crumbs={[{ name: 'About', path: '/about' }]}>
        <p>
          FIREPath is a free, open-access FIRE (Financial Independence, Retire Early)
          calculator that compares all five FIRE types on one interactive timeline.
        </p>
      </PageHeader>
      <UpdatedBadge lastUpdated={getPageLastModified('/about')} className="mt-3" />

      <div className="mt-12 max-w-read space-y-16">
        <p>
          Our goal is to give anyone — whether a seasoned investor or a curious
          newcomer — a precise, transparent tool for exploring their path to financial
          independence.
        </p>

        {/* What we do */}
        <section className="space-y-4">
          <h2 className="text-2xl font-semibold">What we do</h2>
          <p>
            FIREPath calculates Lean, Regular, Fat, Coast, and Barista FIRE{' '}
            simultaneously, displaying the five on a single interactive timeline so you can
            see, at a glance, how each target compares under the same assumptions.
          </p>
          <p>
            All calculations run entirely in your browser. We do not send your financial
            inputs to a server or share them with advertisers. The math is{' '}
            <Link href="/methodology" className="underline underline-offset-4 hover:text-primary">
              fully documented
            </Link>
            .
          </p>
        </section>

        {/* Publisher */}
        <section className="space-y-4">
          <h2 className="text-2xl font-semibold">Who publishes FIREPath</h2>
          <p>
            FIREPath is published by {PUBLISHER.name} (
            <a href={PUBLISHER.url} rel="noopener noreferrer" className="underline underline-offset-4 hover:text-primary">
              {new URL(PUBLISHER.url).hostname}
            </a>
            ), an AI training and consulting company in Seoul, South Korea, opened in May 2022. The
            publisher is not a financial adviser, broker, insurer or bank. {PUBLISHER.correctionRequest}{' '}
            Dated changes to pages and data are listed on{' '}
            <Link href="/updates" className="underline underline-offset-4 hover:text-primary">
              Updates
            </Link>
            .
          </p>
        </section>

        {/* Editorial standards */}
        <section className="space-y-4">
          <h2 className="text-2xl font-semibold">Our editorial standards</h2>

          <div>
            <h3 className="text-lg font-semibold">Transparent math</h3>
            <p className="mt-3">
              The target, Coast seed, projection and healthcare bridge formulas are documented in our{' '}
              <Link href="/methodology" className="underline underline-offset-4 hover:text-primary">
                methodology
              </Link>
              . The default inputs are listed with their source checks.
            </p>
          </div>

          <div>
            <h3 className="text-lg font-semibold">Source checks</h3>
            <p className="mt-3">
              Default assumptions (4% SWR, 7% nominal return, 3% inflation) are
              adjustable starting points. The source checks on record are listed on the{' '}
              <Link href="/methodology" className="underline underline-offset-4 hover:text-primary">
                methodology page
              </Link>
              .
            </p>
          </div>

          <div>
            <h3 className="text-lg font-semibold">Honest limits</h3>
            <p className="mt-3">
              When a Lean, Regular, Fat or Barista target is not reached through
              age 80 under your inputs, we show &ldquo;After 80&rdquo; instead of an age. Projections are
              estimates, not guarantees.
            </p>
          </div>
        </section>

        {/* Educational purpose */}
        <section className="space-y-4">
          <h2 className="text-2xl font-semibold">Educational purpose</h2>
          <p>
            FIREPath is designed for educational and informational purposes
            only. The calculator helps you explore scenarios and understand
            the mechanics of long-term investing and retirement planning. It does not
            constitute financial advice, investment advice, tax advice, or legal advice.
          </p>
          <p>
            Real investment returns vary. Market conditions, taxes, sequence-of-returns
            risk, and personal circumstances all affect outcomes that no calculator can
            fully capture. Always consult a qualified financial advisor, tax professional,
            or attorney before making significant financial decisions.
          </p>
        </section>

        {/* Affiliate disclosure */}
        <section className="space-y-4">
          <h2 className="text-2xl font-semibold">Affiliate and advertising disclosure</h2>
          <p>
            FIREPath may display advertising (served by Google AdSense) and may include
            affiliate links to third-party products or services. If you click an affiliate
            link and make a purchase, we may receive a commission at no additional cost
            to you. Affiliate relationships do not influence the objectivity of our
            calculator formulas, methodology, or editorial content. We link to
            services we believe are relevant to FIRE planning.
          </p>
          <p>
            See our{' '}
            <Link href="/privacy" className="underline underline-offset-4 hover:text-primary">
              Privacy Policy
            </Link>{' '}
            for details on how advertising cookies are handled.
          </p>
        </section>

        {/* CTA row */}
        <div>
          <ButtonLink href="/">Open the Calculator</ButtonLink>
          <ul className="mt-4 space-y-3">
            <li>
              <Link href="/methodology" className="inline-block underline underline-offset-4 hover:text-primary">
                Read Our Methodology
              </Link>
            </li>
            <li>
              <Link href="/contact" className="inline-block underline underline-offset-4 hover:text-primary">
                Contact Us
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
