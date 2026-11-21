import { buildDataCsv } from '@/lib/seo/data-csv';

export const dynamic = 'force-static';
export const revalidate = 86400;

export function GET(): Response {
  return new Response(buildDataCsv(), {
    status: 200,
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'cache-control': 'public, max-age=86400',
      'content-disposition': 'inline; filename="firepath-fire-statistics.csv"',
    },
  });
}
