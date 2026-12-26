import { describe, expect, it, vi } from 'vitest';
import { GET as llms } from '@/app/llms.txt/route';
import { GET as dataCsv } from '@/app/data.csv/route';
import { GET as dataJson } from '@/app/data.json/route';
import { GET as updatesXml } from '@/app/updates.xml/route';
import { GET as backtestCsv } from '@/app/swr-backtest.csv/route';
import { PAGE_LOADERS, preloadPages, renderPage } from './helpers/render-pages';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

await preloadPages();

const WORDS = [
  'every', 'everyone', 'everything', 'everywhere', 'always', 'never', 'only', 'indefinitely', 'forever', 'unique', 'uniquely',
  'solid', 'sooner', 'soonest', 'faster', 'fastest', 'quicker', 'most', 'best', 'better', 'largest', 'biggest', 'greatest', 'highest',
  'lowest', 'smallest', 'ranked', 'ranking', 'rank', 'exactly', 'universally', 'objectively', 'significantly', 'typically',
  'widely', 'famous', 'common', 'commonly', 'popular', 'guaranteed', 'guarantee', 'safest', 'cheapest', 'easiest', 'simplest',
  'unlike', 'whereas', 'costs more', 'more than', 'less than', 'lower than', 'higher than', 'greater than', 'all five', 'all 5',
  'matters more', 'matters most', 'trade full retirement', 'good news', 'surest',
  'employer-subsidized', 'core original', 'more margin', 'many people', 'practical habit', 'typically announces', 'ranked comparison',
];
const SUPERLATIVE = new RegExp(String.raw`\b(${WORDS.map((w) => w.replace(/ /g, String.raw`\s+`)).join('|')})\b`, 'gi');

export function superlativeHits(text: string, path = ''): string[] {
  const hits: string[] = [];
  for (const m of text.matchAll(SUPERLATIVE)) {
    const context = text.slice(Math.max(0, m.index! - 60), m.index! + 60);
    const own = PATH_ALLOWED[path] ?? [];
    if (![...ALLOWED, ...own].some((a) => a.test(context))) hits.push(`${m[0]} :: ${context}`);
  }
  return hits;
}

const ALLOWED: RegExp[] = [
  /The Best of 25 Years/,
  /\b(not|no|nor|cannot|do not|does not)\b[^.]{0,50}guarantee/i,
  /(purposes|information|estimates?) only|(self|fee|decline)-only|border:1px solid|every individual who|Always consult|(cross-check|context) only|by title only/i,
  /all (five|5)( FIRE)? (types|timelines)/i,
  /all five types/i,
  /highest (withdrawal )?rate|lowest of those rates|largest (rate|difference|relative)|every (start month|withdrawal)/i,
];

const PATH_ALLOWED: Record<string, RegExp[]> = {
  '/fire-statistics': [/\b(ranked|ranking|rank|highest|lowest)\b/i],
  '/fire-types': [/\b(second-lowest|lowest|highest|ranking)\b/i],
};

PATH_ALLOWED['/safe-withdrawal-rate-backtest'] = [/every (month|start month|withdrawal)/i, /highest first-year withdrawal rate that lasted|the lowest points are/i];
PATH_ALLOWED['/healthcare-bridge'] = [/\blowest-cost bronze plan/i];
PATH_ALLOWED['/methodology'] = [/\blowest-cost (bronze|silver)\b/i, /lowest age-40 premium among/i, /not less than 80 hours|not more than 400 percent|vary by more than 3:1|"HHS typically issues poverty guidelines/];

const LEGAL_PATHS = new Set(['/privacy', '/terms', '/embed-this', '/contact', '/premium']);

const decode = (value: string) =>
  value.replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>');

function visibleText(html: string): string {
  const jsonLd = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join(' ');
  return decode(
    html
      .replace(/<script[\s\S]*?<\/script>/g, ' ')
      .replace(/<style[\s\S]*?<\/style>/g, ' ')
      .replace(/<[^>]+>/g, ' ') + ' ' + jsonLd,
  )
    .replace(/\s+/g, ' ')
    .trim();
}

async function metaText(path: string): Promise<string> {
  const mod = (await PAGE_LOADERS[path]()) as { metadata?: unknown };
  return mod.metadata ? JSON.stringify(mod.metadata) : '';
}

describe('no unsupported superlative, universal or comparative claim on a rendered page, its metadata or JSON-LD', () => {
  for (const path of Object.keys(PAGE_LOADERS).filter((p) => !LEGAL_PATHS.has(p))) {
    it(path, async () => {
      const text = visibleText(await renderPage(path)) + ' ' + (await metaText(path));
      expect(superlativeHits(text, path)).toEqual([]);
    });
  }
});

describe('the scanner sees page content and the non-page files', () => {
  it('positive control: every word class is flagged', () => {
    for (const w of WORDS) expect(superlativeHits(`Alpha ${w} beta`), w).toHaveLength(1);
    expect(superlativeHits('numbers that change every FIRE plan')).toHaveLength(1);
    expect(superlativeHits('cover your living expenses indefinitely')).toHaveLength(1);
    expect(superlativeHits('the employer-subsidized rate; buying it costs more')).toHaveLength(2);
  });

  it('/fire-guide renders its section prose, so the scan reads it', async () => {
    const text = visibleText(await renderPage('/fire-guide'));
    expect(text).toContain('It is the risk that bad years come right after you retire');
    expect(text).toContain('FIREPath starts at 4%, which is an assumption you can set');
  });

  for (const [name, get] of [
    ['/llms.txt', llms],
    ['/data.csv', dataCsv],
    ['/data.json', dataJson],
    ['/swr-backtest.csv', backtestCsv],
    ['/updates.xml', updatesXml],
  ] as const) {
    it(name, async () => {
      expect(superlativeHits(decode(await get().text()))).toEqual([]);
    });
  }
});
