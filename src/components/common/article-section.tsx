import type { ReactNode } from 'react';
import { ledgerRead } from '@/lib/data/source-ledger';

interface ArticleSectionProps {
  id: string;
  heading: string;
  children: ReactNode;
}

export function ArticleSection({ id, heading, children }: ArticleSectionProps) {
  return (
    <section
      aria-labelledby={id}
      data-visit-section={id.replace(/-heading$/, '')}
      className="space-y-4 [&>ol]:max-w-read [&>p]:max-w-read [&>p.text-sm]:max-w-note [&>ul]:max-w-read"
    >
      <h2 id={id} className="max-w-read scroll-mt-20 text-2xl font-semibold text-balance">
        {heading}
      </h2>
      {children}
    </section>
  );
}

/** A link to the official page a ledger row was read from. */
export function Cite({ id, children }: { id: string; children: ReactNode }) {
  return (
    <a href={ledgerRead(id).sourceUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
      {children}
    </a>
  );
}
