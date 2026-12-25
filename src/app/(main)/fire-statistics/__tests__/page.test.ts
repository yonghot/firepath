import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import FireStatisticsPage from '../page';
import { SCENARIO_HEADINGS } from '../scenario-grids';

const html = renderToStaticMarkup(FireStatisticsPage());

describe('/fire-statistics', () => {
  it('renders one table under each of the four scenario headings', () => {
    for (const heading of Object.values(SCENARIO_HEADINGS)) expect(html).toContain(heading);
    expect(html.match(/<table/g)).toHaveLength(Object.keys(SCENARIO_HEADINGS).length);
  });

  it('emits Dataset JSON-LD', () => {
    const [, json] = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)!;
    expect(JSON.parse(json)['@type']).toBe('Dataset');
  });

  it('links to both downloads', () => {
    for (const file of ['/data.json', '/data.csv']) expect(html).toContain(`href="${file}"`);
  });

  it('says the figures are calculated and carries the disclaimer', () => {
    expect(html).toContain('not survey data');
    expect(html).toMatch(/not (financial|personalized)[^<]*advice|educational/i);
  });
});
