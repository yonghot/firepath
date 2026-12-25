'use client';

import Link from 'next/link';
import type { ResultRow } from '@/lib/engine/result-view';
import { FIRE_COLORS } from '@/constants/fire-colors';
import { trackEvent } from '@/lib/analytics';
import { embedLinkProps } from '@/lib/embed-links';
import { cn } from '@/lib/utils';

interface FIREResultRowsProps {
  rows: ResultRow[];
  embedded?: boolean;
}

export function FIREResultRows({ rows, embedded }: FIREResultRowsProps) {
  return (
    <table className="w-full border-collapse tabular-nums" data-result-rows="true">
      <caption className="sr-only">The age this scenario reaches each FIRE type, and the amount it needs by then</caption>
      <thead>
        <tr className="text-sm text-muted-foreground">
          <th scope="col" className="pb-2 text-left font-normal">
            FIRE type
          </th>
          <th scope="col" className="pb-2 pl-3 text-right font-normal">
            Age
          </th>
          <th scope="col" className="pb-2 pl-3 text-right font-normal">
            Needed
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => {
          const main = row.type === 'regular';
          return (
            <tr key={row.type} className="border-t align-baseline">
              <th scope="row" className={cn('py-2.5 text-left', main ? 'font-semibold' : 'font-normal')}>
                <span className="flex items-baseline gap-2">
                  <span aria-hidden="true" className="size-3 shrink-0 rounded-full" style={{ backgroundColor: FIRE_COLORS[row.type] }} />
                  <span className="min-w-0">
                    <Link
                      href={`/fire-types#${row.type}`}
                      {...embedLinkProps(embedded)}
                      onClick={() =>
                        trackEvent('related_click', {
                          link_module: 'compare_chain',
                          link_context: row.type,
                          link_url: `/fire-types#${row.type}`,
                        })
                      }
                      className="inline-block rounded-sm underline underline-offset-4 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {row.name}
                    </Link>{' '}
                    <span className="block text-sm font-normal text-muted-foreground">{row.meaning}</span>
                  </span>
                </span>
              </th>
              <td className={cn('py-2.5 pl-3 text-right', main && 'font-semibold')}>{row.ageText}</td>
              <td className={cn('py-2.5 pl-3 text-right whitespace-nowrap', main && 'font-semibold')}>{row.amountText}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
