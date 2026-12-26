import type { ReactNode } from 'react';
import { AuthorByline } from '@/components/common/author-byline';
import { Breadcrumbs, type BreadcrumbItem } from '@/components/common/breadcrumbs';
import { cn } from '@/lib/utils';

interface PageHeaderProps {
  title: ReactNode;
  crumbs?: BreadcrumbItem[];
  /** The lead: the answer in one or two sentences. */
  children?: ReactNode;
  /** ISO date of the page's last real content change. */
  updated?: string;
  className?: string;
}

export function PageHeader({ title, crumbs, children, updated, className }: PageHeaderProps) {
  return (
    <header data-visit-section="top" className={className}>
      {crumbs && <Breadcrumbs items={crumbs} />}
      <h1 className="max-w-4xl text-3xl font-bold text-balance sm:text-4xl">{title}</h1>
      {children && <div className="mt-3 max-w-2xl text-lg text-pretty">{children}</div>}
      {updated && <AuthorByline lastUpdated={updated} className={cn(children ? 'mt-3' : 'mt-2')} />}
    </header>
  );
}
