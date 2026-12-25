import { FIRE_COLORS, FIRE_LABELS } from '@/constants/fire-colors';
import { MAX_SIMULATION_AGE } from '@/constants/fire-defaults';
import type { FIREType } from '@/types/fire.types';

export interface TypeRow {
  type: FIREType;
  share: string;
  amount: string;
  reachAge: number | null;
}

interface TypesTableProps {
  caption: string;
  rows: TypeRow[];
}

const HEAD = 'pb-2 text-right align-bottom font-normal sm:pl-6';
const CELL = 'py-3 text-right align-top sm:pl-6';

/** Four short columns: stays a table at 360px, where the shared DataTable would stack it. */
export function TypesTable({ caption, rows }: TypesTableProps) {
  return (
    <table className="w-full border-collapse tabular-nums max-[359px]:text-sm">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr className="text-sm text-muted-foreground">
          <th scope="col" className="pb-2 text-left align-bottom font-normal min-[360px]:max-sm:w-24">
            FIRE type
          </th>
          <th scope="col" className={`${HEAD} pl-1`}>
            Pays for
          </th>
          <th scope="col" className={`${HEAD} pl-1`}>
            Needed
          </th>
          <th scope="col" className={HEAD}>
            Age
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ type, share, amount, reachAge }) => {
          const coast = type === 'coast';
          const [name, fire] = FIRE_LABELS[type].split(' ');
          return (
            <tr key={type} className="border-t">
              <th scope="row" className="py-1 text-left align-top font-medium">
                <a
                  href={`#${type}`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-sm hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <span aria-hidden="true" className="size-3 shrink-0 rounded-full" style={{ backgroundColor: FIRE_COLORS[type] }} />
                  <span className="underline underline-offset-4">
                    {name}
                    <span className="max-sm:sr-only">{` ${fire}`}</span>
                  </span>
                </a>
                {coast && (
                  <>
                    {' '}
                    <span className="block pb-1 text-sm font-normal text-muted-foreground">(seed needed today)</span>
                  </>
                )}
              </th>
              <td className={`${CELL} pl-1`}>{coast ? <span className="text-sm text-muted-foreground">{share}</span> : share}</td>
              <td className={`${CELL} pl-2 whitespace-nowrap`}>{amount}</td>
              <td className={CELL}>
                {reachAge === null ? (
                  `After ${MAX_SIMULATION_AGE}`
                ) : coast ? (
                  <span className="flex flex-col-reverse items-end">
                    <span className="text-sm text-muted-foreground">
                      Coast-ready<span className="sr-only">{' at age '}</span>
                    </span>
                    <span>{reachAge}</span>
                  </span>
                ) : (
                  <>
                    <span className="sr-only">Age </span>
                    {reachAge}
                  </>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
