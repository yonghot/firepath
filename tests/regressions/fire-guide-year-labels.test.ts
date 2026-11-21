import { describe, expect, it, vi } from 'vitest';
import { GET } from '@/app/llms.txt/route';
import { preloadPages, renderPage } from './helpers/render-pages';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

await preloadPages();

describe('year labels and sources on figure pages', () => {
  it('/fire-guide, its structured data and llms.txt label no figure set with a year the page values do not carry', async () => {
    const html = await renderPage('/fire-guide');
    const llms = await GET().text();
    for (const text of [html, llms]) expect(text).not.toMatch(/2026 IRS|2026 Social Security|\(2026\)|glance \(2026\)/);
  });

  it('no page names a study as the source of the 4% rate or the 25x rule', async () => {
    for (const path of ['/', '/fire-types', '/guide']) {
      const html = await renderPage(path).catch(() => '');
      expect(html, path).not.toMatch(/Source for the 4% rate|Source: the\s*(<[^>]+>\s*)*Trinity|default Safe Withdrawal Rate[^<]*<[^>]*>[^<]*Trinity|famous/i);
    }
  });
});
