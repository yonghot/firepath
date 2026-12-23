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

/** The first cell of each row is its label. */
export function FactTable({ caption, headers, rows }: { caption: string; headers: string[]; rows: string[][] }) {
  return (
    <div role="group" aria-label={caption} tabIndex={0} className="overflow-x-auto rounded-xl border bg-card">
      <table className="w-full border-collapse text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-border">
            {headers.map((h) => (
              <th key={h} scope="col" className="px-4 py-2 text-left align-bottom text-xs font-semibold text-muted-foreground">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, ...cells], r) => (
            <tr key={`${label}-${r}`} className="border-b border-border/60 last:border-b-0">
              <th scope="row" className="px-4 py-2 text-left align-top font-medium tabular-nums">
                {label}
              </th>
              {cells.map((cell, i) => (
                <td key={headers[i + 1]} className="px-4 py-2 align-top tabular-nums">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
