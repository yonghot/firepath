import { DEFAULT_INPUT } from '@/constants/fire-defaults';
import { buildFireStatisticsDataset } from '@/lib/seo/statistics';
import { SITE_URL } from '@/lib/site';

export const dynamic = 'force-static';
export const revalidate = 86400;

export function GET(): Response {
  const { lastUpdated, ...tables } = buildFireStatisticsDataset();
  const body = {
    source: `${SITE_URL}/fire-statistics`,
    basis: 'Scenario figures calculated by FIREPath from the default inputs below. Calculated, not survey data.',
    defaultInputs: DEFAULT_INPUT,
    lastUpdated,
    ...tables,
    license: 'CC BY 4.0 — https://creativecommons.org/licenses/by/4.0/',
  };
  return new Response(JSON.stringify(body, null, 2), {
    status: 200,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'public, max-age=86400',
    },
  });
}
