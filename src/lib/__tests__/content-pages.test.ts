import { describe, expect, it } from 'vitest';
import sitemap from '@/app/sitemap';
import { ALL_CONTENT_PAGES, GUIDE_PAGES, getIndexablePages, getPageLastModified } from '@/lib/content-pages';
import { getListedContentPages, pageUrl } from '@/lib/indexable-pages';

const INDEXED = [
  '/',
  '/about',
  '/fire-guide',
  '/fire-statistics',
  '/fire-types',
  '/guide',
  '/healthcare-bridge',
  '/methodology',
  '/poverty-guidelines-2027',
  '/safe-withdrawal-rate-backtest',
  '/updates',
];

describe('the pages offered for indexing', () => {
  it('are this list, so an edit to a page cannot add or drop one', () => {
    expect(getIndexablePages().map((p) => p.canonicalPath).sort()).toEqual(INDEXED);
    expect(getListedContentPages().map((p) => p.canonicalPath).sort()).toEqual(INDEXED);
    expect(sitemap().map((entry) => entry.url).sort()).toEqual(INDEXED.map(pageUrl).sort());
  });

  it('each have a title, a description and a date', () => {
    for (const page of getIndexablePages()) {
      expect(page.title.length, page.path).toBeGreaterThan(0);
      expect(page.description.length, page.path).toBeGreaterThan(0);
      expect(getPageLastModified(page.canonicalPath), page.path).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
    expect(() => getPageLastModified('/no-such-page')).toThrow('/no-such-page');
  });

  it('leave out the guides whose text is a database row: without the row the address is a 404', () => {
    expect(GUIDE_PAGES.map((p) => p.canonicalPath).sort()).toEqual([
      '/guide/coast-vs-barista-fire',
      '/guide/lean-vs-fat-fire',
      '/guide/what-is-baristafire',
      '/guide/what-is-coastfire',
      '/guide/what-is-fatfire',
      '/guide/what-is-leanfire',
      '/guide/what-is-regular-fire',
    ]);
    expect(GUIDE_PAGES.every((p) => p.requiresDbContent)).toBe(true);
    expect(ALL_CONTENT_PAGES.filter((p) => p.requiresDbContent)).toEqual(GUIDE_PAGES);
  });
});
