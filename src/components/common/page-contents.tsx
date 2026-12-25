import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface ContentsItem {
  id: string;
  label: string;
}

interface PageContentsProps {
  items: ContentsItem[];
  heading?: string;
  className?: string;
}

export function PageContents({ items, heading = 'On this page', className }: PageContentsProps) {
  return (
    <nav aria-labelledby="page-contents-heading" className={className}>
      <p id="page-contents-heading" className="text-sm font-medium">
        {heading}
      </p>
      <ul className="mt-1">
        {items.map(({ id, label }) => (
          <li key={id}>
            <a
              href={`#${id}`}
              className="inline-flex min-h-9 items-center rounded-sm py-1 underline underline-offset-4 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none lg:text-sm"
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

interface WithContentsProps extends PageContentsProps {
  children: ReactNode;
}

/** Contents under the lead on a phone, in a rail beside the text from 1024px. */
export function WithContents({ items, heading, children, className }: WithContentsProps) {
  return (
    <div className={cn('mt-8 lg:mt-12 lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] lg:items-start lg:gap-x-12', className)}>
      <PageContents items={items} heading={heading} className="lg:sticky lg:top-24" />
      <div className="mt-12 min-w-0 space-y-16 lg:mt-0">{children}</div>
    </div>
  );
}
