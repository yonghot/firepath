import { describe, expect, it, vi } from 'vitest';
import { SOURCE_LEDGER } from '@/lib/data/source-ledger';
import { sourceLogRows } from '@/lib/seo/source-log';
import { getPageLastModified } from '@/lib/content-pages';
import { calculateFIRE } from '@/lib/engine/fire-calculator';
import { DEFAULT_INPUT } from '@/constants/fire-defaults';
import { formatCurrencyFull } from '@/lib/utils/format';
import { preloadPages, renderPage } from './helpers/render-pages';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

await preloadPages(['/methodology']);

const decode = (v: string) => v.replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ');
const strip = (h: string) => decode(h.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

async function logRows(): Promise<string[][]> {
  const html = await renderPage('/methodology');
  const table = [...html.matchAll(/<table[\s\S]*?<\/table>/g)].map((m) => m[0]).find((t) => t.includes('>Source check log</caption>'));
  if (!table) throw new Error('no source check log table');
  const body = table.slice(table.indexOf('<tbody>'));
  return [...body.matchAll(/<tr[\s\S]*?<\/tr>/g)].map((tr) => [...tr[0].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map((c) => strip(c[1])));
}

describe('methodology source check log renders from the ledger', () => {
  it('has one row per ledger row, each carrying the ledger date, id, host, method and value read', async () => {
    const rows = await logRows();
    expect(rows).toHaveLength(SOURCE_LEDGER.length);
    for (const row of SOURCE_LEDGER) {
      const found = rows.filter((r) => r[1].includes(`(${row.id})`));
      expect(found, row.id).toHaveLength(1);
      expect(found[0][0]).toBe(new Date(`${row.retrievedOn}T00:00:00Z`).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }));
      expect(found[0][2]).toBe(new URL(row.sourceUrl).hostname);
      expect(found[0][4]).toContain(row.valueRead.slice(0, 40).replace(/\s+/g, ' '));
      if (row.method === 'not-read') expect(found[0][3]).toBe('not read');
    }
  });

  it('is ordered newest first and no check is dated after the page', () => {
    const dates = sourceLogRows().map((r) => r.date);
    expect([...dates].sort().reverse()).toEqual(dates);
    const page = getPageLastModified('/methodology') as string;
    for (const d of dates) expect(d <= page).toBe(true);
  });

  it('a blanked method or value would show as not read', () => {
    const rows = sourceLogRows([{ ...SOURCE_LEDGER[0], method: 'not-read', valueRead: 'x' }]);
    expect(rows[0].method).toBe('not read');
    expect(rows[0].valueRead).toBe('Not read. x');
  });
});

describe('methodology dates and claims', () => {
  it('shows no default-values date and no "every number" claim', async () => {
    const text = strip(await renderPage('/methodology'));
    expect(text).not.toMatch(/in force as of|June 29, 2026|2026-06-29/i);
    expect(text).not.toMatch(/every number|every figure/i);
  });

  it('contains each formula with the worked numbers from the engine', async () => {
    const text = strip(await renderPage('/methodology'));
    const d = calculateFIRE(DEFAULT_INPUT).results;
    expect(text).toContain(formatCurrencyFull(d.regular.targetAmount));
    expect(text).toContain(formatCurrencyFull(d.coast.targetAmount));
    for (const f of ['Coast seed =', 'Coast-ready rule', 'Bridge years =', 'Real return =', "Next year's net worth"]) expect(text).toContain(f);
  });
});
