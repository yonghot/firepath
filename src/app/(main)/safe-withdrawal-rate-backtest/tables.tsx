import { DataTable, TwoLines } from '@/components/common/data-table';
import {
  MAIN_VARIANT,
  SAME_WINDOW_VARIANTS,
  allocationsOf,
  failedStarts,
  horizonsOf,
  int,
  monthName,
  paidFor,
  pct2,
  ratesOf,
  safemaxCell,
  shortestRun,
  spanText,
  startRange,
  stocksLabel,
  successCell,
  variantRows,
  yearSpans,
  type BacktestDataset,
} from '@/lib/data/swr-backtest';
import { cn } from '@/lib/utils';

const PAD = 'px-1 py-2 first:pl-0 last:pr-0 sm:px-3';
const HEAD = 'px-1 pb-2 align-bottom text-sm font-normal text-muted-foreground first:pl-0 last:pr-0 sm:px-3';

/** The mixes are read side by side, so on a phone this grid shrinks instead of turning into lines. */
function SuccessGrid({ data, variant, horizon, caption, id }: { data: BacktestDataset; variant: string; horizon: number; caption: string; id: string }) {
  const allocations = allocationsOf(data, variant);
  const rates = ratesOf(data, variant);
  const { windows } = successCell(data, variant, horizon, allocations[0], rates[0]);
  const starts = data.variants.find((v) => v.id === variant)!.frequency === 'annual' ? 'start years' : 'start months';
  return (
    <>
      <p className="text-sm text-muted-foreground">
        Share of the {int(windows)} {starts} from which the money lasted.
      </p>
      <div role="group" aria-label={caption} tabIndex={0} className="max-w-3xl overflow-x-auto rounded-sm">
        <table className="w-full border-collapse text-sm tabular-nums" data-table={id}>
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              <th scope="col" rowSpan={2} className={cn(HEAD, 'text-left')}>Rate</th>
              <th scope="colgroup" colSpan={allocations.length} className={cn(HEAD, 'text-center')}>Stocks/bonds</th>
            </tr>
            <tr>
              {allocations.map((a) => (
                <th key={a} scope="col" className={cn(HEAD, 'text-right')}>{stocksLabel(a)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rates.map((rate) => {
              const ruleRow = rate === data.fixedRate.ratePct;
              return (
                <tr key={rate} className="border-t">
                  <th scope="row" className={cn(PAD, 'text-left', ruleRow ? 'font-semibold' : 'font-medium')}>{pct2(rate)}</th>
                  {allocations.map((a) => {
                    const c = successCell(data, variant, horizon, a, rate);
                    return (
                      <td key={a} className={cn(PAD, 'text-right', ruleRow && 'font-semibold')}>
                        {c.successes === c.windows ? '100%' : pct2(c.successPct)}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

export function SuccessTable({ data, horizon }: { data: BacktestDataset; horizon: number }) {
  return (
    <SuccessGrid
      data={data}
      variant={MAIN_VARIANT}
      horizon={horizon}
      id={`success-${horizon}`}
      caption={`Historical success rate by withdrawal rate and stock/bond mix over ${horizon} years`}
    />
  );
}

export function FailedStartsTable({ data }: { data: BacktestDataset }) {
  const horizons = [horizonsOf(data)[0], data.highestRateByStart.horizonYears];
  return (
    <DataTable
      id="failed-starts"
      caption={`Start years in which a ${data.fixedRate.ratePct}% withdrawal ran out of money, by stock/bond mix`}
      headers={['Stocks/bonds', ...horizons.map((h) => `Empty within ${h} years`), 'Shortest run']}
      rows={allocationsOf(data).map((a) => {
        const shortest = shortestRun(data, a);
        return [
          stocksLabel(a),
          ...horizons.map((h) => {
            const failed = failedStarts(data, h, a);
            return <TwoLines key={h} value={`${int(failed.failures)} start months`} note={yearSpans(failed.years).map(spanText).join(', ')} />;
          }),
          <TwoLines key="shortest" value={paidFor(shortest)} note={`from ${monthName(shortest.start)}`} />,
        ];
      })}
    />
  );
}

export function SameWindowSuccessTable({ data, variant }: { data: BacktestDataset; variant: string }) {
  const v = data.variants.find((x) => x.id === variant)!;
  return (
    <SuccessGrid
      data={data}
      variant={variant}
      horizon={horizonsOf(data, variant)[0]}
      id={`same-${variant}`}
      caption={`FIREPath recomputation, returns ${monthName(v.firstReturn)} to ${monthName(v.lastReturn)}, ${v.frequency} start dates`}
    />
  );
}

function SafemaxGrid({ data, rows, id, caption, firstHeader }: { data: BacktestDataset; rows: { label: string; variant: string; horizon: number }[]; id: string; caption: string; firstHeader: string }) {
  const allocations = allocationsOf(data, rows[0].variant);
  return (
    <DataTable
      id={id}
      caption={caption}
      headers={[firstHeader, ...allocations.map((a) => `${stocksLabel(a)} stocks/bonds`)]}
      rows={rows.map((row) => [
        row.label,
        ...allocations.map((a) => {
          const c = safemaxCell(data, row.variant, row.horizon, a);
          return <TwoLines key={a} value={pct2(c.safemaxPct)} note={`worst start ${monthName(c.worstStart)}`} />;
        }),
      ])}
    />
  );
}

export function SafemaxTable({ data }: { data: BacktestDataset }) {
  return (
    <SafemaxGrid
      data={data}
      id="safemax"
      firstHeader="Horizon"
      caption="Highest withdrawal rate with no failed start date, by horizon and stock/bond mix"
      rows={horizonsOf(data).map((h) => ({ label: `${h} years`, variant: MAIN_VARIANT, horizon: h }))}
    />
  );
}

export function SameWindowSafemaxTable({ data }: { data: BacktestDataset }) {
  const ids = SAME_WINDOW_VARIANTS.filter((id) => id.endsWith('1992'));
  return (
    <SafemaxGrid
      data={data}
      id="same-safemax"
      firstHeader="Start dates"
      caption="FIREPath recomputation of the highest withdrawal rate with no failed start date, returns 1926 to 1992, 30 years"
      rows={ids.map((id) => ({ label: data.variants.find((x) => x.id === id)!.frequency === 'annual' ? 'Calendar-year' : 'Monthly', variant: id, horizon: 30 }))}
    />
  );
}

export function SampleTable({ data }: { data: BacktestDataset }) {
  const samples = variantRows(MAIN_VARIANT, 'safemax', data);
  return (
    <DataTable
      id="sample"
      caption="Start months tested and non-overlapping windows by horizon"
      headers={['Horizon', 'Start months tested', 'First start', 'Last start', 'Non-overlapping windows']}
      rows={horizonsOf(data).map((h) => {
        const r = samples.find((x) => x.horizonYears === h)!;
        const range = startRange(data, MAIN_VARIANT, h);
        return [`${h} years`, int(r.windows), monthName(range.first), monthName(range.last), String(r.nonOverlappingWindows)];
      })}
    />
  );
}
