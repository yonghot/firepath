import { describe, expect, it, vi } from 'vitest';
import { calculateFIRE } from '@/lib/engine/fire-calculator';
import { DEFAULT_INPUT } from '@/constants/fire-defaults';
import { formatCurrencyFull as money } from '@/lib/utils/format';
import { fireTypesChart } from '@/lib/seo/charts';
import { GET as getDataJson } from '@/app/data.json/route';
import { GET as getDataCsv } from '@/app/data.csv/route';
import { preloadPages, renderPage } from './helpers/render-pages';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

await preloadPages(['/', '/fire-types', '/fire-statistics']);

const { coast, lean } = calculateFIRE(DEFAULT_INPUT).results;

const decode = (value: string) =>
  value.replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ');

function visibleText(html: string): string {
  return decode(
    html
      .replace(/<script[\s\S]*?<\/script>/g, ' ')
      .replace(/<style[\s\S]*?<\/style>/g, ' ')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/\s+/g, ' ')
    .trim();
}

const COAST_ROW_TAIL = `${money(coast.targetAmount)} ${money(coast.monthlyPassiveIncome)} from age ${DEFAULT_INPUT.retirementAge}`;

describe('W1 (K4): the Coast seed never sits next to a bare "Target" or "Monthly" label', () => {
  it('the /fire-types table names the seed and the coast-ready age, and no other row uses those words', async () => {
    const text = visibleText(await renderPage('/fire-types'));
    expect(text).toContain(`Coast FIRE (seed needed today) discounted seed ${money(coast.targetAmount)} Coast-ready at age ${coast.reachAge}`);
    expect(text).toContain(`Lean FIRE 60% ${money(lean.targetAmount)} Age ${lean.reachAge}`);
    expect(text).not.toMatch(/\bTarget\b[^.]{0,40}\$263/);
  });

  it('the table on / says when the Coast amount is needed and when its income starts', async () => {
    expect(visibleText(await renderPage('/'))).toContain(`Coast (needed today, at ${DEFAULT_INPUT.currentAge}) ${COAST_ROW_TAIL}`);
  });

  it('/fire-statistics keeps the seed out of the target table and names it in its own', async () => {
    const html = await renderPage('/fire-statistics');
    const tables = [...html.matchAll(/<table[\s\S]*?<\/table>/g)].map((m) => decode(m[0].replace(/<[^>]+>/g, '|')));
    const targets = tables.find((t) => t.includes('FIRE targets by withdrawal rate'))!;
    expect(targets).not.toMatch(/coast/i);
    const seeds = tables.find((t) => t.includes(money(coast.targetAmount)))!;
    expect(seeds).toContain('Coast FIRE seed by years to retirement and nominal return');
    const headers = [...html.matchAll(/<th scope="col"[^>]*>([^<]*)<\/th>/g)].map((m) => decode(m[1]).trim());
    expect(headers.length).toBeGreaterThan(10);
    expect(headers).not.toContain('Coast');
  });

  it('the bar chart says when its Coast amount is needed', () => {
    const chart = fireTypesChart();
    expect(chart.alt).toContain(`Coast FIRE needs ${money(coast.targetAmount)} today at age ${DEFAULT_INPUT.currentAge}`);
    expect(chart.caption).toMatch(/Coast FIRE bar is what a 30-year-old needs today/);
  });

  it('/data.json and /data.csv say what the Coast amounts mean, and call the others targets', async () => {
    const rows = (await getDataJson().json()).fireTypes as Array<{ type: string; targetMeaning: string }>;
    expect(rows).toHaveLength(5);
    for (const row of rows) expect(row.targetMeaning, row.type).toMatch(row.type === 'coast' ? /^Seed needed today/ : /^Target amount$/);
    const lines = (await getDataCsv().text()).trim().split('\n').slice(1).map((line) => line.split(','));
    const coastRows = lines.filter((r) => r[1] === 'coast');
    expect(coastRows.length).toBeGreaterThan(0);
    for (const r of coastRows) expect(r[3]).toMatch(/^Seed needed today/);
  });
});
