import type { Metadata } from 'next';
import { ContactForm } from '@/components/features/contact/contact-form';
import { buildMeta } from '@/lib/seo';
import { PUBLISHER } from '@/lib/site';
import { isMessageEndpointConfigured } from '@/lib/feedback-endpoint';
import { robotsForPath } from '@/lib/noindex-paths';
import { PageHeader } from '@/components/common/page-header';

export const metadata: Metadata = buildMeta({
  title: 'Contact FIREPath: Email the Publisher or Report an Error',
  description:
    'Email the FIREPath publisher with a question, feedback or a correction. Include the page address and the figure or statement in question.',
  path: '/contact',
  robots: robotsForPath('/contact'),
});

export default function ContactPage() {
  const formEnabled = isMessageEndpointConfigured();

  return (
    <div className="mx-auto max-w-6xl px-4 pt-5 sm:pt-10">
      <PageHeader title="Contact FIREPath" crumbs={[{ name: 'Contact', path: '/contact' }]}>
        <p>
          FIREPath is published by{' '}
          <a href={PUBLISHER.url} rel="noopener noreferrer" className="underline underline-offset-4 hover:text-primary">
            {PUBLISHER.name}
          </a>
          . For questions or feedback about the calculator, email the publisher.
        </p>
      </PageHeader>

      <div className="mt-8 max-w-read">
        <a
          href={`mailto:${PUBLISHER.email}`}
          className="inline-flex min-h-11 items-center font-medium underline underline-offset-4 hover:text-primary"
        >
          {PUBLISHER.email}
        </a>
        <p className="mt-3 max-w-note text-sm text-muted-foreground">{PUBLISHER.correctionRequest}</p>

        {formEnabled && (
          <section aria-labelledby="contact-form-heading" className="mt-16 max-w-md">
            <h2 id="contact-form-heading" className="text-2xl font-semibold">
              Or send a message here
            </h2>
            <div className="mt-4">
              <ContactForm />
            </div>
          </section>
        )}

        <p className="mt-16 max-w-note text-sm text-muted-foreground">
          FIREPath is an educational tool — we do not provide personalized financial
          advice. For investment-specific guidance, please consult a qualified financial
          advisor.
        </p>
      </div>
    </div>
  );
}
