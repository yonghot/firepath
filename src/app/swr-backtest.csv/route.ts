import { backtestCsv } from '@/lib/data/swr-backtest';

export const dynamic = 'force-static';

export function GET(): Response {
  return new Response(backtestCsv(), {
    status: 200,
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'cache-control': 'public, max-age=86400',
      'content-disposition': 'inline; filename="firepath-swr-backtest.csv"',
    },
  });
}
