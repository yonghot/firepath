import type { ReactNode } from 'react';
import { tableShape } from '@/lib/utils/table-shape';
import { cn } from '@/lib/utils';

interface DataTableProps {
  caption: string;
  headers: string[];
  /** The first cell of each row is its label. */
  rows: ReactNode[][];
  id?: string;
}

// The column name comes from an attribute, so the page text does not repeat it in every row.
const LINE =
  'max-sm:flex max-sm:justify-between max-sm:gap-x-4 max-sm:py-1 max-sm:before:shrink-0 max-sm:before:max-w-[50%] max-sm:before:text-left max-sm:before:font-normal max-sm:before:text-muted-foreground max-sm:before:content-[attr(data-label)]';

/** On a phone a table too wide for the screen becomes one block per row: scrolled sideways, its last columns were out of sight. */
export function DataTable({ caption, headers, rows, id }: DataTableProps) {
  const { stack, numeric } = tableShape(headers, rows);
  const role = (name: string) => (stack ? name : undefined);
  const side = (c: number) => cn(c > 0 && 'pl-3 sm:pl-6', numeric[c] && 'text-right', stack && 'max-sm:pl-0');
  const body = (content: ReactNode, c: number) =>
    stack ? <span className={cn('max-sm:[overflow-wrap:anywhere]', numeric[c] ? 'max-sm:text-right' : 'max-sm:text-left')}>{content}</span> : content;
  return (
    <div role="group" aria-label={caption} tabIndex={0} className="not-prose max-w-3xl overflow-x-auto rounded-sm">
      <table role={role('table')} data-table={id} className={cn('w-full border-collapse tabular-nums', stack && 'max-sm:block')}>
        <caption className="sr-only">{caption}</caption>
        <thead role={role('rowgroup')} className={stack ? 'max-sm:sr-only' : undefined}>
          <tr role={role('row')}>
            {headers.map((header, c) => (
              <th
                key={header}
                scope="col"
                role={role('columnheader')}
                className={cn('pb-2 text-left align-bottom text-sm font-normal text-muted-foreground', side(c))}
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role={role('rowgroup')} className={stack ? 'max-sm:block' : undefined}>
          {rows.map(([label, ...cells], r) => (
            <tr key={r} role={role('row')} className={cn('border-t', stack && 'max-sm:block max-sm:py-3')}>
              <th scope="row" role={role('rowheader')} className={cn('py-2.5 text-left align-baseline font-medium', stack && 'max-sm:block max-sm:py-1')}>
                {label}
              </th>
              {cells.map((content, c) => (
                <td key={c} role={role('cell')} data-label={role(headers[c + 1])} className={cn('py-2.5 text-left align-baseline', side(c + 1), stack && LINE)}>
                  {body(content, c + 1)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface TwoLinesProps {
  value: ReactNode;
  note: ReactNode;
}

/** A value with a smaller second line under it. */
export function TwoLines({ value, note }: TwoLinesProps) {
  return (
    <>
      <span>{value}</span> <span className="block text-sm font-normal text-muted-foreground">{note}</span>
    </>
  );
}
