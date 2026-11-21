import { describe, expect, it } from 'vitest';
import { GET } from '@/app/llms.txt/route';
import sitemap from '@/app/sitemap';
import { getListedContentPages } from '@/lib/indexable-pages';
import { SITE_URL } from '@/lib/site';

async function llmsLines(): Promise<string[]> {
  return (await GET().text()).split('\n').filter((l) => l.startsWith('- ['));
}

describe('K23: llms.txt lists only pages that resolve and does not overclaim', () => {
  it('every llms.txt URL is a sitemap URL', async () => {
    const sitemapUrls = new Set(sitemap().map((e) => e.url));
    const lines = await llmsLines();
    expect(lines.length).toBeGreaterThan(0);
    for (const line of lines) {
      const url = line.match(/\]\((https?:\/\/[^)]+)\)/)![1];
      expect(url.startsWith(SITE_URL), url).toBe(true);
      expect(sitemapUrls.has(url), url).toBe(true);
    }
  });

  it('every listed page is in the content-page registry', async () => {
    const registry = new Set(getListedContentPages().map((p) => `${SITE_URL}${p.canonicalPath === '/' ? '' : p.canonicalPath}`));
    for (const line of await llmsLines()) {
      const url = line.match(/\]\((https?:\/\/[^)]+)\)/)![1].replace(/\/$/, '');
      expect(registry.has(url), url).toBe(true);
    }
  });

  it('no description says "All ... articles" or claims "every" number', async () => {
    const body = await GET().text();
    expect(body).not.toMatch(/\bAll [A-Za-z ]*articles\b/);
    expect(body).not.toMatch(/behind every/i);
  });
});
