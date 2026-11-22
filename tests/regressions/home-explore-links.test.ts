import { describe, expect, it, vi } from 'vitest';
import { ALL_CONTENT_PAGES } from '@/lib/content-pages';
import { SWR_BACKTEST, MAIN_VARIANT, horizonsOf, pct2, safemaxCell } from '@/lib/data/swr-backtest';
import { HOME_EXPLORE_PATHS, homeExploreItems } from '@/lib/home-explore';
import { preloadPages, renderPage } from './helpers/render-pages';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

await preloadPages(['/']);
const home = await renderPage('/');

const decode = (value: string) => value.replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"');
const section = decode(home.match(/<section[^>]*data-home-explore[^>]*>[\s\S]*?<\/section>/)?.[0] ?? '');

describe('home body links to the backtest, the scenarios page and the guide hub', () => {
  it('the block is in the server HTML with one link per target', () => {
    expect(section).not.toBe('');
    for (const path of HOME_EXPLORE_PATHS) expect(section.match(new RegExp(`href="${path}"`, 'g')) ?? [], path).toHaveLength(1);
    expect(HOME_EXPLORE_PATHS).toContain('/safe-withdrawal-rate-backtest');
  });

  it('K4-a: the backtest card prints the two figures of the 50% stocks row of the backtest table', () => {
    const h = horizonsOf(SWR_BACKTEST);
    const short = pct2(safemaxCell(SWR_BACKTEST, MAIN_VARIANT, h[0], 50).safemaxPct);
    const long = pct2(safemaxCell(SWR_BACKTEST, MAIN_VARIANT, h[h.length - 1], 50).safemaxPct);
    const card = homeExploreItems().find((i) => i.path === '/safe-withdrawal-rate-backtest')!;
    expect(card.text).toContain(`${short} over ${h[0]} years`);
    expect(card.text).toContain(`${long} over ${h[h.length - 1]} years`);
    expect((card.text.match(/\d+\.\d+%/g) ?? []).sort()).toEqual([short, long].sort());
    expect(section).toContain(card.text);
  });

  it('the other cards print the registered title and description of their page, nothing else', () => {
    for (const item of homeExploreItems()) {
      const page = ALL_CONTENT_PAGES.find((p) => p.path === item.path)!;
      expect(item.title).toBe(page.title);
      if (item.path !== '/safe-withdrawal-rate-backtest') expect(item.text).toBe(page.description);
      expect(section).toContain(item.title);
      expect(section).toContain(item.text);
    }
  });
});
