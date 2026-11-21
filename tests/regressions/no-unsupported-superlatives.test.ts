import { describe, expect, it, vi } from 'vitest';
import { PAGE_LOADERS, preloadPages, renderPage } from './helpers/render-pages';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

await preloadPages();

const SUPERLATIVE = /\b(fastest|soonest|largest effect|greatest effect|most FIRE calculators|most calculators|the best|single most|most common|core original|highest-risk|famous|most FIRE)\b/gi;

const ALLOWED: RegExp[] = [/The Best of 25 Years/];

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

describe('F5/X-W4: no unsupported superlative or absolute claim on a rendered page', () => {
  for (const path of Object.keys(PAGE_LOADERS)) {
    it(path, async () => {
      const text = visibleText(await renderPage(path));
      const hits: string[] = [];
      for (const m of text.matchAll(SUPERLATIVE)) {
        const context = text.slice(Math.max(0, m.index! - 60), m.index! + 60);
        if (!ALLOWED.some((a) => a.test(context))) hits.push(context);
      }
      expect(hits).toEqual([]);
    });
  }
});
