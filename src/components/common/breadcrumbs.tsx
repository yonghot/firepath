'use client';

import Link from 'next/link';
import { trackEvent } from '@/lib/analytics';
import { breadcrumbJsonLd } from '@/components/common/json-ld';
import { safeJsonLd } from '@/lib/utils/json-ld';
import { cn } from '@/lib/utils';

export interface BreadcrumbItem {
  name: string;
  path: string;
}

interface BreadcrumbsProps {
  /** Crumbs AFTER "Home" — e.g. [{ name: 'FIRE Guides', path: '/guide' }, { name: 'What is Coast FIRE?', path: '/guide/what-is-coastfire' }]. */
  items: BreadcrumbItem[];
  className?: string;
}

export function Breadcrumbs({ items, className }: BreadcrumbsProps) {
  const crumbs: BreadcrumbItem[] = [{ name: 'Home', path: '/' }, ...items];
  const jsonLd = safeJsonLd(breadcrumbJsonLd(crumbs));

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <nav aria-label="Breadcrumb" className={cn('mb-2 text-sm text-muted-foreground', className)}>
        <ol className="flex flex-wrap items-center gap-x-2">
          {crumbs.map((crumb, i) => (
            <li key={crumb.path} className="flex items-center gap-x-2">
              {i > 0 && <span aria-hidden="true">/</span>}
              {i === crumbs.length - 1 ? (
                <span aria-current="page">{crumb.name}</span>
              ) : (
                <Link
                  href={crumb.path}
                  onClick={() => trackEvent('related_click', { link_module: 'breadcrumb', link_url: crumb.path })}
                  className="inline-flex min-h-8 items-center underline underline-offset-2 hover:text-foreground"
                >
                  {crumb.name}
                </Link>
              )}
            </li>
          ))}
        </ol>
      </nav>
    </>
  );
}
