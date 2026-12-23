import {
  MAIN_VARIANT,
  SAME_WINDOW_VARIANTS,
  allocationsOf,
  failedStarts,
  horizonsOf,
  int,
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

const TH = 'text-left font-semibold py-2 px-4 text-xs uppercase tracking-wide text-muted-foreground';
const WRAP = 'overflow-x-auto rounded-xl border bg-card';

function SuccessGrid({ data, variant, horizon, caption, id }: { data: BacktestDataset; variant: string; horizon: number; caption: string; id: string }) {
  const allocations = allocationsOf(data, variant);
  return (
    <div className={WRAP}>
      <table className="w-full text-sm border-collapse" data-swr-table={id}>
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-border">
            <th scope="col" className={TH}>Withdrawal rate</th>
            {allocations.map((a) => (
              <th key={a} scope="col" className={TH}>{stocksLabel(a)} stocks/bonds</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ratesOf(data, variant).map((rate) => (
            <tr key={rate} className="border-b border-border/60">
              <th scope="row" className="text-left font-medium py-2 px-4 tabular-nums">{pct2(rate)}</th>
              {allocations.map((a) => {
                const c = successCell(data, variant, horizon, a, rate);
                return (
                  <td key={a} className="py-2 px-4 tabular-nums">
                    <span className="font-medium">{pct2(c.successPct)}</span>
                    <span className="block text-xs text-muted-foreground">{int(c.successes)}/{int(c.windows)}</span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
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
    <div className={WRAP}>
      <table className="w-full text-sm border-collapse" data-swr-table="failed-starts">
        <caption className="sr-only">Start years in which a {data.fixedRate.ratePct}% withdrawal ran out of money, by stock/bond mix</caption>
        <thead>
          <tr className="border-b border-border">
            <th scope="col" className={TH}>Stocks/bonds</th>
            {horizons.map((h) => (
              <th key={h} scope="col" className={TH}>Empty within {h} years</th>
            ))}
            <th scope="col" className={TH}>Shortest run</th>
          </tr>
        </thead>
        <tbody>
          {allocationsOf(data).map((a) => {
            const shortest = shortestRun(data, a);
            return (
              <tr key={a} className="border-b border-border/60 align-top">
                <th scope="row" className="text-left font-medium py-2 px-4 tabular-nums">{stocksLabel(a)}</th>
                {horizons.map((h) => {
                  const failed = failedStarts(data, h, a);
                  return (
                    <td key={h} className="py-2 px-4 tabular-nums">
                      <span className="font-medium">{int(failed.failures)} start months</span>
                      <span className="block text-xs text-muted-foreground">{yearSpans(failed.years).map(spanText).join(', ')}</span>
                    </td>
                  );
                })}
                <td className="py-2 px-4 tabular-nums">
                  <span className="font-medium">{paidFor(shortest)}</span>
                  <span className="block text-xs text-muted-foreground">from {shortest.start}</span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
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
      caption={`FIREPath recomputation, returns ${v.firstReturn} to ${v.lastReturn}, ${v.frequency} start dates`}
    />
  );
}

function SafemaxGrid({ data, rows, id, caption, firstHeader }: { data: BacktestDataset; rows: { key: string; label: string; variant: string; horizon: number }[]; id: string; caption: string; firstHeader: string }) {
  const allocations = allocationsOf(data, rows[0].variant);
  return (
    <div className={WRAP}>
      <table className="w-full text-sm border-collapse" data-swr-table={id}>
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-border">
            <th scope="col" className={TH}>{firstHeader}</th>
            {allocations.map((a) => (
              <th key={a} scope="col" className={TH}>{stocksLabel(a)} stocks/bonds</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key} className="border-b border-border/60">
              <th scope="row" className="text-left font-medium py-2 px-4 tabular-nums">{row.label}</th>
              {allocations.map((a) => {
                const c = safemaxCell(data, row.variant, row.horizon, a);
                return (
                  <td key={a} className="py-2 px-4 tabular-nums">
                    <span className="font-medium">{pct2(c.safemaxPct)}</span>
                    <span className="block text-xs text-muted-foreground">worst start {c.worstStart}</span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SafemaxTable({ data }: { data: BacktestDataset }) {
  return (
    <SafemaxGrid
      data={data}
      id="safemax"
      firstHeader="Horizon"
      caption="Highest withdrawal rate with no failed start date, by horizon and stock/bond mix"
      rows={horizonsOf(data).map((h) => ({ key: String(h), label: `${h} years`, variant: MAIN_VARIANT, horizon: h }))}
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
      rows={ids.map((id) => ({ key: id, label: data.variants.find((x) => x.id === id)!.frequency === 'annual' ? 'Calendar-year' : 'Monthly', variant: id, horizon: 30 }))}
    />
  );
}

export function SampleTable({ data }: { data: BacktestDataset }) {
  const rows = variantRows(MAIN_VARIANT, 'safemax', data);
  return (
    <div className={WRAP}>
      <table className="w-full text-sm border-collapse" data-swr-table="sample">
        <caption className="sr-only">Start months tested and non-overlapping windows by horizon</caption>
        <thead>
          <tr className="border-b border-border">
            <th scope="col" className={TH}>Horizon</th>
            <th scope="col" className={TH}>Start months tested</th>
            <th scope="col" className={TH}>First start</th>
            <th scope="col" className={TH}>Last start</th>
            <th scope="col" className={TH}>Non-overlapping windows</th>
          </tr>
        </thead>
        <tbody>
          {horizonsOf(data).map((h) => {
            const r = rows.find((x) => x.horizonYears === h)!;
            const range = startRange(data, MAIN_VARIANT, h);
            return (
              <tr key={h} className="border-b border-border/60">
                <th scope="row" className="text-left font-medium py-2 px-4 tabular-nums">{h} years</th>
                <td className="py-2 px-4 tabular-nums">{int(r.windows)}</td>
                <td className="py-2 px-4 tabular-nums">{range.first}</td>
                <td className="py-2 px-4 tabular-nums">{range.last}</td>
                <td className="py-2 px-4 tabular-nums">{r.nonOverlappingWindows}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
