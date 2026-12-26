import { describe, expect, it, vi } from 'vitest';
import { GUIDE_SOURCES } from '@/app/(main)/fire-guide/content';
import { SOURCE_LEDGER, isReadMethod, ledgerRow, type LedgerRow } from '@/lib/data/source-ledger';
import { PUBLISHER, SITE_URL } from '@/lib/site';
import { preloadPages, renderPage } from './helpers/render-pages';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

const PAGES = ['/fire-guide', '/healthcare-bridge', '/poverty-guidelines-2027'];
await preloadPages(PAGES);

const readUrls = (rows: readonly LedgerRow[]) => new Set(rows.filter((r) => isReadMethod(r.method)).map((r) => r.sourceUrl));
const READ = readUrls(SOURCE_LEDGER);
// Where readers get their own quote, not the source of a figure.
const QUOTES = 'https://www.healthcare.gov';
const outside = (html: string) =>
  [...new Set([...html.matchAll(/<a\s[^>]*href="(https?:[^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, '&')))].filter(
    (url) => !url.startsWith(SITE_URL) && !url.startsWith(PUBLISHER.url) && url !== QUOTES,
  );

describe('K38: every outside page linked as a source has a ledger row that was read', () => {
  it.each(PAGES)('%s', async (page) => {
    const links = outside(await renderPage(page));
    expect(links.length).toBeGreaterThan(10);
    expect(links.filter((url) => !READ.has(url))).toEqual([]);
  });

  it('the guide lists each source once', () => {
    const urls = GUIDE_SOURCES.map((s) => s.url);
    expect(new Set(urls).size).toBe(urls.length);
  });

  it('a row that was not read does not count', () => {
    expect(readUrls([ledgerRow('aaii-1998-table-1')]).size).toBe(0);
  });
});
