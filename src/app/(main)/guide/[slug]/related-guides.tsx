'use client';

import Link from 'next/link';
import { trackEvent } from '@/lib/analytics';

interface RelatedGuideItem {
  slug: string;
  title: string;
  description: string;
}

interface RelatedGuidesProps {
  guides: RelatedGuideItem[];
}

export function RelatedGuides({ guides }: RelatedGuidesProps) {
  if (guides.length === 0) return null;

  return (
    <aside aria-labelledby="related-guides-heading" data-visit-section="related-guides" className="mt-16 max-w-read">
      <h2 id="related-guides-heading" className="text-2xl font-semibold">
        Related Guides
      </h2>
      <ul className="mt-3 space-y-4">
        {guides.map((g) => (
          <li key={g.slug}>
            <Link
              href={`/guide/${g.slug}`}
              onClick={() => trackEvent('related_click', { link_module: 'hub', link_url: `/guide/${g.slug}` })}
              className="inline-flex min-h-8 items-center rounded-sm font-medium underline underline-offset-4 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              {g.title}
            </Link>
            <p className="text-sm text-muted-foreground">{g.description}</p>
          </li>
        ))}
      </ul>
    </aside>
  );
}
