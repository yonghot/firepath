import type { ReactNode } from 'react';
import { ledgerRead } from '@/lib/data/source-ledger';

export function ArticleSection({ id, heading, children }: { id: string; heading: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="space-y-3 text-base leading-relaxed">
      <h2 id={id} className="scroll-mt-20 text-2xl font-bold leading-tight tracking-tight">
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
