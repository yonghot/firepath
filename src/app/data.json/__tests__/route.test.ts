import { describe, expect, it } from 'vitest';
import { GET } from '../route';
import { DEFAULT_INPUT } from '@/constants/fire-defaults';
import { buildFireStatisticsDataset } from '@/lib/seo/statistics';

describe('GET /data.json', () => {
  it('returns 200 as JSON', () => {
    const res = GET();
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('application/json');
  });

  it('carries the dataset of the page and nothing else, with its inputs and basis', async () => {
    const { source, basis, defaultInputs, license, ...rest } = await GET().json();
    expect(rest).toEqual(JSON.parse(JSON.stringify(buildFireStatisticsDataset())));
    expect(defaultInputs).toEqual(DEFAULT_INPUT);
    expect(new URL(source).pathname).toBe('/fire-statistics');
    expect(basis).toContain('not survey data');
    expect(license).toContain('creativecommons.org');
  });
});
