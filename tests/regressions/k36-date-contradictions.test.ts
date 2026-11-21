import { describe, expect, it, vi } from 'vitest';
import sitemap from '@/app/sitemap';
import { ALL_CONTENT_PAGES, getIndexablePages } from '@/lib/content-pages';
import { CORE_ASSUMPTIONS_AS_OF } from '@/lib/figures';
import { SITE_URL } from '@/lib/site';
import { UPDATES } from '@/lib/data/updates';
import { DEPLOY_DAY } from './fixtures/updates-evidence';
import { PAGE_LOADERS, preloadPages, renderPage } from './helpers/render-pages';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

await preloadPages();

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const LABEL = '(Updated|As of|Last updated|Last reviewed|Effective date|Effective|Checked|in force as of|in force)';
const DATE = String.raw`((?:January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}, \d{4}|\d{4}-\d{2}-\d{2})`;
const LABELLED = new RegExp(String.raw`${LABEL}:?\s+${DATE}`, 'gi');

const decode = (v: string) => v.replace(/&#x27;|&apos;/g, "'").replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&mdash;/g, '-');
const visible = (html: string) =>
  decode(html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');
const withoutTables = (html: string) => html.replace(/<table[\s\S]*?<\/table>/g, ' ');

function toIso(text: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  const m = /^([A-Za-z]+) (\d{1,2}), (\d{4})$/.exec(text) as RegExpExecArray;
  return `${m[3]}-${String(MONTHS.indexOf(m[1].toLowerCase()) + 1).padStart(2, '0')}-${m[2].padStart(2, '0')}`;
}

export interface LabelledDate {
  label: string;
  iso: string;
}

export function labelledDates(html: string): LabelledDate[] {
  return [...visible(withoutTables(html)).matchAll(LABELLED)].map((m) => ({ label: m[1].toLowerCase(), iso: toIso(m[2]) }));
}

function ldDateModified(html: string): string[] {
  const out: string[] = [];
  const walk = (value: unknown): void => {
    if (Array.isArray(value)) value.forEach(walk);
    else if (value && typeof value === 'object') {
      for (const [key, child] of Object.entries(value)) {
        if (key === 'dateModified' && typeof child === 'string') out.push(child);
        else walk(child);
      }
    }
  };
  for (const m of html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) walk(JSON.parse(m[1]));
  return out;
}

function tableDates(html: string): string[] {
  return [...(html.match(/<table[\s\S]*?<\/table>/g) ?? []).join(' ').matchAll(/<time[^>]*?dateTime="([^"]+)"/g)].map((m) => m[1]);
}

export function contradictions(path: string, html: string, registryDate: string | undefined): string[] {
  const found: string[] = [];
  const labelled = labelledDates(html);
  const text = visible(html);
  if (registryDate) {
    for (const d of labelled.filter((x) => x.label === 'updated' || x.label === 'as of')) {
      if (d.iso !== registryDate) found.push(`${path}: "${d.label}" ${d.iso} differs from registry ${registryDate}`);
    }
    for (const value of ldDateModified(html)) if (value !== registryDate) found.push(`${path}: dateModified ${value} differs from registry ${registryDate}`);
    for (const value of tableDates(html)) if (value > registryDate) found.push(`${path}: source-check date ${value} is after the page date ${registryDate}`);
  } else {
    const updated = labelled.filter((x) => x.label === 'last updated').map((x) => x.iso);
    const effective = labelled.filter((x) => x.label.startsWith('effective')).map((x) => x.iso);
    for (const e of effective) for (const u of updated) if (e > u) found.push(`${path}: effective ${e} is after last updated ${u}`);
    for (const value of tableDates(html)) for (const u of updated) if (value > u) found.push(`${path}: table date ${value} is after last updated ${u}`);
  }
  for (const d of labelled) if (d.iso > DEPLOY_DAY) found.push(`${path}: ${d.label} ${d.iso} is after the deploy day`);
  if (/in force(?: as of)?\s/i.test(text) && /\b(?:in force as of)\b/i.test(text)) found.push(`${path}: prints an in-force date as a freshness signal`);
  if (text.includes(CORE_ASSUMPTIONS_AS_OF)) found.push(`${path}: prints ${CORE_ASSUMPTIONS_AS_OF}`);
  return found;
}

const registry = new Map<string, string | undefined>();
for (const p of ALL_CONTENT_PAGES) if (!registry.get(p.canonicalPath)) registry.set(p.canonicalPath, p.lastModified);

describe('K36: dates on one page and across the registry, page and sitemap do not contradict', () => {
  for (const path of Object.keys(PAGE_LOADERS)) {
    it(`${path}: labelled dates, structured data and source-check dates agree`, async () => {
      expect(contradictions(path, await renderPage(path), registry.get(path))).toEqual([]);
    });
  }

  it('sitemap lastmod equals the registry date for every listed registry page', () => {
    const lastmod = new Map(sitemap().map((e) => [e.url, e.lastModified]));
    for (const [path, date] of registry) {
      if (!getIndexablePages().some((p) => p.canonicalPath === path)) continue;
      const url = path === '/' ? SITE_URL : `${SITE_URL}${path}`;
      expect(String(lastmod.get(url)), path).toBe(String(date));
    }
  });

  it('every indexable registry date is a real date no later than the deploy day', () => {
    for (const [path, date] of registry) {
      if (!getIndexablePages().some((p) => p.canonicalPath === path)) continue;
      expect(date, path).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect((date as string) <= DEPLOY_DAY, path).toBe(true);
    }
  });

  it('indexable pages shown with a date show the registry date', async () => {
    for (const page of getIndexablePages()) {
      if (!PAGE_LOADERS[page.canonicalPath]) continue;
      const dates = labelledDates(await renderPage(page.canonicalPath)).filter((d) => d.label === 'updated');
      for (const d of dates) expect(d.iso, page.canonicalPath).toBe(registry.get(page.canonicalPath));
    }
  });

  it('no page listed on an update event prints a last-updated date earlier than that event', async () => {
    const hits: string[] = [];
    for (const event of UPDATES) {
      for (const page of event.pages) {
        if (!PAGE_LOADERS[page.path]) continue;
        for (const d of labelledDates(await renderPage(page.path))) {
          if (d.label !== 'updated' && d.label !== 'last updated') continue;
          if (d.iso < event.date) hits.push(`${event.id} lists ${page.path} printing ${d.iso}`);
        }
      }
    }
    expect(hits).toEqual([]);
  });

  it('the scan detects a contradicting Updated date, a later source check and a printed default date', () => {
    const base = '<p>Updated <time dateTime="2026-11-22">November 22, 2026</time></p>';
    expect(contradictions('/x', base, '2026-11-22')).toEqual([]);
    expect(contradictions('/x', base, '2026-10-07')).toHaveLength(1);
    expect(contradictions('/x', `${base}<table><tr><td><time dateTime="2026-11-23">x</time></td></tr></table>`, '2026-11-22')).toHaveLength(1);
    expect(contradictions('/x', `${base}<p>Default values in force as of ${CORE_ASSUMPTIONS_AS_OF}</p>`, '2026-11-22').length).toBeGreaterThan(0);
  });
});
