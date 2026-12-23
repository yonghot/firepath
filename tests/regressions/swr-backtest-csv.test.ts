import { describe, expect, it } from 'vitest';
import { CSV_HEADER, SWR_BACKTEST, backtestCsv } from '@/lib/data/swr-backtest';
import { GET } from '@/app/swr-backtest.csv/route';

function parse(text: string): Record<string, string>[] {
  const [head, ...lines] = text.trimEnd().split('\n');
  const cols = head.split(',');
  return lines.map((l) => Object.fromEntries(l.split(',').map((v, i) => [cols[i], v])));
}

describe('swr-backtest.csv', () => {
  it('serves the dataset as text/csv', async () => {
    const res = GET();
    expect(res.headers.get('content-type')).toContain('text/csv');
    expect(await res.text()).toBe(backtestCsv());
  });

  it('has one row per dataset row and each row equals its JSON cell', () => {
    const rows = parse(backtestCsv());
    expect(Object.keys(rows[0])).toEqual([...CSV_HEADER]);
    expect(rows).toHaveLength(SWR_BACKTEST.rows.length);
    rows.forEach((row, i) => {
      const j = SWR_BACKTEST.rows[i];
      expect(row.variant).toBe(j.variant);
      expect(row.withdrawal_frequency).toBe(j.variant.startsWith('annual') ? 'annual' : 'monthly');
      expect(row.first_return_period).toMatch(j.variant.startsWith('annual') ? /^\d{4}$/ : /^\d{4}-\d{2}$/);
      expect(Number(row.horizon_years)).toBe(j.horizonYears);
      expect(Number(row.stocks_pct)).toBe(j.stocksPct);
      expect(Number(row.bonds_pct)).toBe(100 - j.stocksPct);
      expect(Number(row.start_windows)).toBe(j.windows);
      expect(row.generated_on).toBe(SWR_BACKTEST.generatedOn);
      if (j.kind === 'success') {
        expect(row.record_type).toBe('success_rate');
        expect(Number(row.withdrawal_rate_pct)).toBe(j.ratePct);
        expect(Number(row.successful_windows)).toBe(j.successes);
        expect(Number(row.success_rate_pct)).toBe(j.successPct);
      } else {
        expect(row.record_type).toBe('safemax');
        expect(Number(row.safemax_pct)).toBe(j.safemaxPct);
        expect(Number(row.non_overlapping_windows)).toBe(j.nonOverlappingWindows);
        expect(row.worst_start).toBe(j.worstStart);
      }
    });
  });
});
