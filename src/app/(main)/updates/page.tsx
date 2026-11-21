import type { Metadata } from 'next';
import Link from 'next/link';
import { Breadcrumbs } from '@/components/common/breadcrumbs';
import { UpdatedBadge } from '@/components/common/updated-badge';
import { buildMeta } from '@/lib/seo';
import { getPageLastModified } from '@/lib/content-pages';
import { UPDATES, updateAnchor } from '@/lib/data/updates';
import { formatIsoDate } from '@/lib/utils/format';

export const metadata: Metadata = buildMeta({
  title: 'FIREPath Updates: Dated Changes to Pages and Data',
  description: 'Dated list of changes to FIREPath pages, data and sources, newest first, with an Atom feed.',
  path: '/updates',
});

export default function UpdatesPage() {
  const modified = getPageLastModified('/updates');
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Breadcrumbs items={[{ name: 'Updates', path: '/updates' }]} />
      <div className="flex items-center gap-3 mb-2 flex-wrap">
        <h1 className="text-4xl font-bold">Updates</h1>
        <UpdatedBadge lastUpdated={modified} />
      </div>
      <p className="mb-6 text-muted-foreground">
        Dated changes to FIREPath pages, data and sources, newest first. Feed: <a href="/updates.xml">Atom</a>. To request a
        correction, see <Link href="/about">About FIREPath</Link>.
      </p>
      <ol className="space-y-8 list-none p-0">
        {UPDATES.map((event) => (
          <li key={updateAnchor(event)} id={updateAnchor(event)}>
            <h2 className="text-xl font-semibold">{event.title}</h2>
            <p className="text-sm text-muted-foreground">
              <time dateTime={event.date}>{formatIsoDate(event.date)}</time>
            </p>
            <p className="mt-2">{event.summary}</p>
            {event.pages.length > 0 && (
              <p className="mt-2 text-sm">
              Pages:{' '}
              {event.pages.map((page, index) => (
                <span key={page.path}>
                  {index > 0 ? ', ' : ''}
                  <Link href={page.path}>{page.label}</Link>
                </span>
              ))}
            </p>
)}
          </li>
        ))}
      </ol>
    </div>
  );
}
