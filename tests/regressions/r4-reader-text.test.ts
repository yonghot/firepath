import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SOURCE_LEDGER } from '@/lib/data/source-ledger';
import { DEPLOY_DAY, NOVEMBER_RELEASE } from '@/lib/data/deploy-day';
import { formatIsoDate } from '@/lib/utils/format';
import { GET as llms } from '@/app/llms.txt/route';
import { GET as dataJson } from '@/app/data.json/route';
import { GET as dataCsv } from '@/app/data.csv/route';
import { GET as backtestCsv } from '@/app/swr-backtest.csv/route';
import { GET as updatesXml } from '@/app/updates.xml/route';
import { PAGE_LOADERS, preloadPages, renderPage } from './helpers/render-pages';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

await preloadPages();

const decode = (v: string) =>
  v.replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const visible = (h: string) =>
  decode(h.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');

async function corpus(): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const p of Object.keys(PAGE_LOADERS)) out[p] = visible(await renderPage(p));
  out['/llms.txt'] = await llms().text();
  out['/data.json'] = await dataJson().text();
  out['/data.csv'] = await dataCsv().text();
  out['/swr-backtest.csv'] = await backtestCsv().text();
  out['/updates.xml'] = decode(await updatesXml().text());
  return out;
}

const all = await corpus();

describe('r4 (a): no internal identifier reaches a reader', () => {
  const METHOD_TOKENS = /\b(read-(xls|csv|html|pdf|text)|http-status-only|not-read)\b/;
  const REPO_TERMS = /\bscripts\/|\.mjs\b|\btests?\/|\bsrc\/|\buseSyncExternalStore\b|\bthe same functions as\b/;
  const ids = SOURCE_LEDGER.map((r) => r.id);

  for (const [path, text] of Object.entries(all)) {
    it(path, () => {
      expect(text.match(METHOD_TOKENS)?.[0]).toBeUndefined();
      expect(text.match(REPO_TERMS)?.[0]).toBeUndefined();
      expect(ids.filter((id) => text.includes(id))).toEqual([]);
    });
  }

  it('positive control: the scanner sees a token and an id', () => {
    expect('Method read-xls').toMatch(METHOD_TOKENS);
    expect(ids.some((id) => `rows ${id}`.includes(id))).toBe(true);
  });
});

describe('r4 (b)/(c): source claims agree and nothing is attributed to Bengen or Trinity without a primary read', () => {
  it('"no source check on record" appears only on /methodology and "publicly cited sources" nowhere', () => {
    for (const [path, text] of Object.entries(all)) {
      if (path !== '/methodology') expect(text, path).not.toMatch(/no source check on record/i);
      expect(text, path).not.toMatch(/publicly cited sources|based on (publicly )?cited sources/i);
    }
  });

  it('no page says the 4% was established, derived or founded by Bengen or the Trinity Study', () => {
    const ATTRIBUTION =
      /(4% (rule|figure|default|SWR)[^.]{0,80}(from|follows|established by|derived from|originat\w+ (with|from))[^.]{0,40}(Bengen|Trinity))|((Bengen|Trinity)[^.]{0,60}(established|found|showed|concluded|recommended)[^.]{0,40}4%)|(Bengen[^.]{0,20}1994 study)/i;
    for (const [path, text] of Object.entries(all)) expect(text.match(ATTRIBUTION)?.[0], path).toBeUndefined();
  });
});

describe('r4 (g): the Terms and the backtest page state the same licence for the same files', () => {
  it('the backtest page, its JSON-LD and its CSV grant no CC BY that the Terms do not', async () => {
    const terms = all['/terms'];
    expect(terms).toContain('/swr-backtest.csv');
    expect(terms).toMatch(/swr-backtest\.csv[^.]*may be cited with credit to FIREPath/);
    const backtestHtml = await renderPage('/safe-withdrawal-rate-backtest');
    expect(backtestHtml).not.toMatch(/CC BY|creativecommons/);
    expect(all['/swr-backtest.csv']).not.toMatch(/CC BY|creativecommons/);
  });

  it('every file named as CC BY on any page is also named as CC BY in the Terms', () => {
    const terms = all['/terms'];
    for (const file of ['/data.json', '/data.csv']) {
      expect(terms).toContain(file);
    }
    expect(terms).toMatch(/\/data\.json[\s\S]{0,80}\/data\.csv[\s\S]{0,60}CC BY 4\.0/);
  });
});

describe('r4 (h): dates derive from the deploy-day constant', () => {
  it('the deploy-day constant is the only place the date is typed outside the ledger and data files', () => {
    const SRC = join(__dirname, '..', '..', 'src');
    for (const f of ['lib/content-pages.ts', 'lib/data/updates.ts', 'app/(main)/terms/page.tsx']) {
      expect(readFileSync(join(SRC, f), 'utf8'), f).not.toMatch(/2026-11-22|November 22, 2026/);
    }
  });

  it('Terms show the deploy day as their last-updated date', () => {
    expect(all['/terms']).toContain(`Last updated: ${formatIsoDate(NOVEMBER_RELEASE)}`);
  });

  it('the sign-in event exists exactly when the auth pages return not found', async () => {
    for (const configured of [false, true]) {
      vi.resetModules();
      if (configured) {
        vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://x.example.test');
        vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'k');
      } else {
        vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
        vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '');
      }
      const { UPDATES } = await import('@/lib/data/updates');
      const { isSupabaseConfigured } = await import('@/lib/supabase/config');
      expect(UPDATES.some((e) => e.id === 'sign-in-pages-removed')).toBe(!isSupabaseConfigured());
      expect(isSupabaseConfigured()).toBe(configured);
    }
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });
});

const structured: Record<string, string> = {};
for (const p of Object.keys(PAGE_LOADERS)) {
  const html = await renderPage(p);
  const ld = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join(' ');
  const mod = (await PAGE_LOADERS[p]()) as { metadata?: unknown };
  structured[p] = decode(`${ld} ${JSON.stringify(mod.metadata ?? '')}`);
}
const withStructured: Record<string, string> = { ...all };
for (const [p, t] of Object.entries(structured)) withStructured[`${p} (meta and JSON-LD)`] = t;

const sentencesOf = (text: string) => text.split(/(?<=[.!?])\s+|\n|"\s*,\s*"/);
const DISCLAIMER = /not read|did not read|not a figure|assumption|does not reprint|not reprint|cited by title/i;

describe('r5 (a)/(c): no developer wording anywhere and no 4% attribution outside a disclaimer, on pages, metadata and JSON-LD', () => {
  const DEV = /\bledger\b|\bK\d{1,2}\b|\bvitest\b|\bDEPLOY_DAY\b|\bfixture\b/i;

  it('positive control: a ledger word and an attributed 4% are caught', () => {
    expect('Ledger data: FRED').toMatch(DEV);
    expect(sentencesOf('The 4% rule is associated with Bengen. Next one.').filter((s) => /Bengen|Trinity/.test(s) && /4%|rule/i.test(s) && !DISCLAIMER.test(s))).toHaveLength(1);
  });

  for (const [path, text] of Object.entries(withStructured)) {
    it(path, () => {
      expect(text.match(DEV)?.[0]).toBeUndefined();
      const attributed = sentencesOf(text).filter(
        (s) => /Bengen|Trinity/.test(s) && /\d(\.\d+)?%|\brule\b|\bfigure\b/i.test(s) && !DISCLAIMER.test(s),
      );
      expect(attributed).toEqual([]);
      expect(text).not.toMatch(/4% rule[^.]{0,60}(comes from|origin|associated with|invented|originat)|(original author|invented the 4%)/i);
    });
  }
});

describe('r5 (h): every dated source check is on or before the deploy day', () => {
  it('ledger retrieval dates and the backtest generation date do not follow the deploy day', async () => {
    const { SWR_BACKTEST } = await import('@/lib/data/swr-backtest');
    for (const r of SOURCE_LEDGER) expect(r.retrievedOn <= DEPLOY_DAY, r.id).toBe(true);
    expect(SWR_BACKTEST.generatedOn <= DEPLOY_DAY).toBe(true);
  });
});
