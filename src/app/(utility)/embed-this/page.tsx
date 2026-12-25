import type { Metadata } from 'next';
import { EmbedSnippet } from '@/components/common/embed-snippet';
import { PageHeader } from '@/components/common/page-header';
import { buildMeta } from '@/lib/seo';
import { robotsForPath } from '@/lib/noindex-paths';

export const metadata: Metadata = buildMeta({
  title: 'Embed the FIRE Calculator: Free Widget for Your Site',
  description:
    'Add the free FIREPath calculator to your own website or blog with a simple iframe embed. Copy the snippet — includes the attribution link.',
  path: '/embed-this',
  robots: robotsForPath('/embed-this'),
});

export default function EmbedThisPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-5 sm:pt-10">
      <PageHeader title="Embed the FIRE Calculator" crumbs={[{ name: 'Embed the Calculator', path: '/embed-this' }]}>
        <p>
          Add the free FIREPath calculator to your own site or blog. It works on any
          platform that allows an <code>&lt;iframe&gt;</code> — no account required.
        </p>
      </PageHeader>

      <div className="mt-10 space-y-16">
        <EmbedSnippet />

        <section aria-labelledby="embed-how-heading" className="max-w-read">
          <h2 id="embed-how-heading" className="text-2xl font-semibold">
            How it works
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5">
            <li>Paste the snippet anywhere in your page&apos;s HTML.</li>
            <li>
              The calculator loads from <code>/embed</code> with minimal chrome (no
              navigation, no ads).
            </li>
            <li>
              Keep the &quot;Powered by FIREPath&quot; line: it sits in your page (not
              inside the iframe) and stays visible to your readers.
            </li>
            <li>
              Adjust the <code>height</code> if your layout needs more room.
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}
