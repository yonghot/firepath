import { describe, expect, it, vi } from 'vitest';
import { GET as llms } from '@/app/llms.txt/route';
import { GET as dataCsv } from '@/app/data.csv/route';
import { GET as updatesXml } from '@/app/updates.xml/route';
import { PAGE_LOADERS, preloadPages, renderPage } from './helpers/render-pages';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

await preloadPages();

const SUPERLATIVE = /\b(fastest|soonest|largest effect|greatest effect|most FIRE calculators|most calculators|the best|single most|most common|core original|highest-risk|famous|most FIRE|matters (more|most|almost)|exactly when|more margin|costs more|employer-subsidized|universally|objectively|significantly|ranked, side-by-side|typically announces|widely (used|recognized)|biggest|many people|the good news|practical habit|everywhere in FIRE|ranked comparison)\b/gi;

export function superlativeHits(text: string): string[] {
  const hits: string[] = [];
  for (const m of text.matchAll(SUPERLATIVE)) {
    const context = text.slice(Math.max(0, m.index! - 60), m.index! + 60);
    if (!ALLOWED.some((a) => a.test(context))) hits.push(context);
  }
  return hits;
}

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
      expect(superlativeHits(text)).toEqual([]);
    });
  }
});

describe('F5/X-W4: the scanner sees fire-guide content and the non-page files', () => {
  it('positive control: flagged phrases are found', () => {
    expect(superlativeHits('Account type matters more than anything')).toHaveLength(1);
    expect(superlativeHits('that is the employer-subsidized rate; buying it costs more')).toHaveLength(2);
    expect(superlativeHits('See a ranked comparison of all 5')).toHaveLength(1);
  });

  it('/fire-guide renders its section prose, so the scan reads it', async () => {
    const text = visibleText(await renderPage('/fire-guide'));
    expect(text).toContain('Sequence-of-returns risk is the risk that');
  });

  for (const [name, get] of [['/llms.txt', llms], ['/data.csv', dataCsv], ['/updates.xml', updatesXml]] as const) {
    it(name, async () => {
      expect(superlativeHits(decode(await get().text()))).toEqual([]);
    });
  }
});
