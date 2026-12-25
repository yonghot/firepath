import type { Metadata } from 'next';
import Link from 'next/link';
import { NextStep } from '@/components/common/next-step';
import { WithContents } from '@/components/common/page-contents';
import { PageHeader } from '@/components/common/page-header';
import { UpdatedBadge } from '@/components/common/updated-badge';
import { buildMeta } from '@/lib/seo';
import { getPageLastModified } from '@/lib/content-pages';
import { UPDATES, updateAnchor } from '@/lib/data/updates';
import { guideHubNextSteps } from '@/lib/next-steps';
import { formatIsoDate } from '@/lib/utils/format';

export const metadata: Metadata = buildMeta({
  title: 'FIREPath Updates: Dated Changes to Pages and Data',
  description: 'Dated list of changes to FIREPath pages, data and sources, newest first, with an Atom feed.',
  path: '/updates',
});

const NEWEST = UPDATES.slice(0, 7).map((event) => ({ id: updateAnchor(event), label: event.title }));

export default function UpdatesPage() {
  const modified = getPageLastModified('/updates');
  const link = 'underline underline-offset-4 hover:text-primary';
  return (
    <div className="mx-auto max-w-6xl px-4 pt-5 sm:pt-10">
      <PageHeader title="Updates" crumbs={[{ name: 'Updates', path: '/updates' }]}>
        <p>Dated changes to FIREPath pages, data and sources, newest first.</p>
      </PageHeader>
      <UpdatedBadge lastUpdated={modified} className="mt-3" />
      <p className="mt-4 max-w-read">
        Feed:{' '}
        <a href="/updates.xml" className={link}>
          Atom
        </a>
        . To request a correction, see{' '}
        <Link href="/about" className={link}>
          About FIREPath
        </Link>
        .
      </p>
      <WithContents items={NEWEST} heading="Newest changes">
        <ol className="max-w-read list-none space-y-16 p-0">
          {UPDATES.map((event) => (
            <li key={updateAnchor(event)} id={updateAnchor(event)} className="scroll-mt-20">
              <h2 className="text-2xl font-semibold text-balance">{event.title}</h2>
              <p className="mt-3 text-sm text-muted-foreground">
                <time dateTime={event.date}>{formatIsoDate(event.date)}</time>
              </p>
              <p className="mt-3">{event.summary}</p>
              {event.pages.length > 0 && (
                <p className="mt-3">
                  Pages:{' '}
                  {event.pages.map((page, index) => (
                    <span key={page.path}>
                      {index > 0 ? ', ' : ''}
                      <Link href={page.path} className={link}>
                        {page.label}
                      </Link>
                    </span>
                  ))}
                </p>
              )}
            </li>
          ))}
        </ol>
        <NextStep items={guideHubNextSteps()} />
      </WithContents>
    </div>
  );
}
