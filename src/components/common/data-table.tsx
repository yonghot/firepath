import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface DataTableProps {
  caption: string;
  headers: string[];
  /** The first cell of each row is its label. */
  rows: ReactNode[][];
  /** Inside a card that already has its own border. */
  bare?: boolean;
  id?: string;
}

// The column name comes from an attribute, so the page text does not repeat it in every row.
const LINE =
  'max-sm:grid max-sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] max-sm:gap-x-3 max-sm:py-1 max-sm:before:font-normal max-sm:before:text-muted-foreground max-sm:before:content-[attr(data-label)]';

/** On a phone a table of four or more columns becomes one block per row: scrolled sideways, its last columns were out of sight. */
export function DataTable({ caption, headers, rows, bare = false, id }: DataTableProps) {
  const stack = headers.length > 3;
  const role = (name: string) => (stack ? name : undefined);
  const side = bare ? 'pr-4 max-sm:pr-2' : stack ? 'px-4' : 'px-2 sm:px-4';
  const cell = (label: string, weight?: string) => ({
    'data-label': role(label),
    className: cn('py-2 text-left align-top tabular-nums', side, stack && LINE, weight),
  });
  const body = (content: ReactNode) => (stack ? <span className="max-sm:[overflow-wrap:anywhere]">{content}</span> : content);
  return (
    <div role="group" aria-label={caption} tabIndex={0} className={cn('not-prose overflow-x-auto', !bare && 'rounded-xl border bg-card')}>
      <table role={role('table')} data-table={id} className={cn('w-full border-collapse text-sm', stack && 'max-sm:block')}>
        <caption className="sr-only">{caption}</caption>
        <thead role={role('rowgroup')} className={stack ? 'max-sm:sr-only' : undefined}>
          <tr role={role('row')} className="border-b border-border">
            {headers.map((header) => (
              <th
                key={header}
                scope="col"
                role={role('columnheader')}
                className={cn('py-2 text-left align-bottom text-xs font-semibold text-muted-foreground', side)}
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role={role('rowgroup')} className={stack ? 'max-sm:block' : undefined}>
          {rows.map(([label, ...cells], r) => (
            <tr key={r} role={role('row')} className={cn('border-b border-border/60 last:border-b-0', stack && 'max-sm:block max-sm:py-2')}>
              <th scope="row" role={role('rowheader')} {...cell(headers[0], 'font-medium')}>
                {body(label)}
              </th>
              {cells.map((content, c) => (
                <td key={c} role={role('cell')} {...cell(headers[c + 1])}>
                  {body(content)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A value with a smaller second line under it. */
export function TwoLines({ value, note }: { value: ReactNode; note: ReactNode }) {
  return (
    <>
      <span className="font-medium">{value}</span>{' '}
      <span className="block text-xs font-normal text-muted-foreground">{note}</span>
    </>
  );
}
