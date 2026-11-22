import { describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { calculateFIRE } from '@/lib/engine/fire-calculator';
import { DEFAULT_INPUT } from '@/constants/fire-defaults';
import { GUIDE_SOURCES } from '@/app/(main)/fire-guide/content';
import { metadata as homeMetadata } from '@/app/(main)/page';
import { metadata as guideMetadata } from '@/app/(main)/fire-guide/page';
import { FAQSection } from '@/components/common/faq-section';
import sitemap from '@/app/sitemap';
import noindexed from '@/data/noindex-paths.json';
import { SITE_URL } from '@/lib/site';
import { PAGE_LOADERS, preloadPages, renderPage, renderWithProviders } from './helpers/render-pages';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

await preloadPages();

const rendered: Record<string, string> = {};
for (const route of Object.keys(PAGE_LOADERS)) rendered[route] = await renderPage(route);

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

function firstWords(html: string, count: number): string {
  return visibleText(html).split(' ').slice(0, count).join(' ');
}

function h1Text(html: string): string {
  const match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
  expect(match, 'page has an h1').not.toBeNull();
  return visibleText(match![1]);
}

function hrefsIn(html: string): string[] {
  return [...html.matchAll(/\shref="([^"]*)"/g)].map((m) => decode(m[1]));
}

function titleOf(metadata: { title?: unknown }): string {
  const title = metadata.title as string | { absolute?: string } | undefined;
  return typeof title === 'string' ? title : (title?.absolute ?? '');
}

const fmtShort = (n: number) => (n >= 1_000_000 ? `$${(n / 1_000_000).toFixed(2)}M` : `$${Math.round(n / 1000)}K`);

describe('K23/K26-1: the home page answers the query before the calculator', () => {
  const home = rendered['/'];

  it('H1 names the FIRE calculator question, and the title is the same words', () => {
    const h1 = h1Text(home);
    expect(h1).toMatch(/FIRE calculator/i);
    expect(h1).toMatch(/retire early/i);
    expect(titleOf(homeMetadata)).toBe(h1);
    expect(String(homeMetadata.description)).toMatch(/FIRE calculator/i);
  });

  it('the first 100 words carry a dollar figure, its condition and a stated basis', () => {
    const lead = firstWords(home, 100);
    expect(lead).toMatch(/\$\d[\d,.]*[KM]?/);
    expect(lead).toMatch(/default inputs/i);
    expect(lead).toMatch(/\bage \d+/i);
    expect(lead).toMatch(/safe withdrawal rate/i);
    expect(lead).toMatch(/FIREPath assumption/);
    expect(lead).not.toMatch(/Trinity/);
  });

  it('the figures in that lead are the engine outputs at the default inputs', () => {
    const { results } = calculateFIRE(DEFAULT_INPUT);
    const lead = firstWords(home, 100);
    for (const type of ['regular', 'lean', 'fat'] as const) {
      expect(lead, type).toContain(fmtShort(results[type].targetAmount));
    }
  });

  it('the lead comes before the calculator controls', () => {
    const text = visibleText(home);
    expect(text.indexOf('FIREPath assumption')).toBeGreaterThan(-1);
    expect(text.indexOf('FIREPath assumption')).toBeLessThan(text.indexOf('Frequently Asked Questions'));
    const answerAt = home.indexOf('FIREPath assumption');
    const firstControl = home.search(/<(input|button|select)\b/);
    expect(firstControl).toBeGreaterThan(-1);
    expect(answerAt).toBeLessThan(firstControl);
  });

  it('the home first paragraph links to the guide and the FIRE types page', () => {
    const beforeCalculator = home.slice(0, home.search(/<(input|button|select)\b/));
    const hrefs = hrefsIn(beforeCalculator);
    expect(hrefs).toContain('/fire-guide');
    expect(hrefs).toContain('/fire-types');
  });
});

describe('K23: FAQ answers are in the server HTML, with no FAQ schema', () => {
  it('every FAQ question has its answer panel in the markup (home, fire-types, healthcare-bridge)', () => {
    for (const route of ['/', '/fire-types', '/healthcare-bridge']) {
      const html = rendered[route];
      const triggers = (html.match(/data-slot="accordion-trigger"/g) ?? []).length;
      const panels = (html.match(/data-slot="accordion-content"/g) ?? []).length;
      expect(triggers, `${route} has FAQ questions`).toBeGreaterThan(0);
      expect(panels, `${route} panels equal questions`).toBe(triggers);
    }
  });

  it('answer text is present in the HTML text of the home page', () => {
    const text = visibleText(rendered['/']);
    expect(text).toContain('The 4% rule is a guideline of withdrawing 4% of your portfolio annually');
    expect(text).toContain('FIRE is saving and investing so that your investment returns');
    expect(text).toContain('Clear my saved calculator data');
  });

  it('closed panels stay hidden for sighted users (hidden attribute, not removed from the DOM)', () => {
    const html = renderWithProviders(createElement(FAQSection));
    const panels = [...html.matchAll(/<div[^>]*data-slot="accordion-content"[^>]*>/g)].map((m) => m[0]);
    expect(panels.length).toBeGreaterThan(0);
    for (const tag of panels) expect(tag).toMatch(/\shidden/);
  });

  it('no FAQPage or HowTo structured data is emitted on any rendered page', () => {
    for (const [route, html] of Object.entries(rendered)) {
      const blocks = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
      for (const block of blocks) expect(block, route).not.toMatch(/"@type":"(FAQPage|HowTo)"/);
    }
  });
});

describe('K23: /llms.txt lists exactly the indexable URLs', () => {
  const route = path.resolve(__dirname, '../../src/app/llms.txt/route.ts');
  const specifier = '@/app/llms.txt/route';

  it('the route exists and serves plain text', async () => {
    expect(existsSync(route), 'src/app/llms.txt/route.ts').toBe(true);
    const mod = await import(/* @vite-ignore */ specifier);
    const response = await mod.GET();
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toMatch(/^text\/plain/);
  });

  it('URLs equal the sitemap URLs and exclude every noindexed path', async () => {
    const mod = await import(/* @vite-ignore */ specifier);
    const body = await (await mod.GET()).text();
    const listed = [...body.matchAll(/^- \[[^\]]*\]\((https?:\/\/[^)\s]+)\)/gm)].map((m) => m[1]).sort();
    const expected = sitemap().map((entry) => entry.url).sort();
    expect(expected.length).toBeGreaterThanOrEqual(8);
    expect(listed).toEqual(expected);
    for (const entry of noindexed) expect(body).not.toContain(`${SITE_URL}${entry.path}`);
    expect(body).toMatch(/^# FIREPath/m);
    expect(body).toContain('Actigence');
  });
});

describe('K24: no orphan pages', () => {
  it('every sitemap URL is linked from the body of at least one other rendered page', () => {
    const orphans: string[] = [];
    for (const entry of sitemap()) {
      const target = entry.url === SITE_URL ? '/' : entry.url.slice(SITE_URL.length);
      const linkedFrom = Object.entries(rendered).filter(
        ([page, html]) => page !== target && hrefsIn(html).some((href) => href.split(/[#?]/)[0] === target),
      );
      if (linkedFrom.length === 0) orphans.push(target);
    }
    expect(orphans).toEqual([]);
  });
});

describe('K17: /fire-guide first screen states the answer and the source count is true', () => {
  const guide = rendered['/fire-guide'];

  it('the first 100 words define FIRE, give the 25x target and name the 4% rule', () => {
    const lead = firstWords(guide, 100);
    expect(lead).toMatch(/financial independence, retire early/i);
    expect(lead).toMatch(/25 times/i);
    expect(lead).toMatch(/4% rule/);
    expect(lead).not.toMatch(/Bengen/);
  });

  it('the meta description counts the cited sources from the list and does not call them all official', () => {
    const description = String(guideMetadata.description);
    expect(description).toContain(`${GUIDE_SOURCES.length} cited sources`);
    expect(description).not.toMatch(/official sources/i);
  });
});

describe('X-C1: the multiplier sentence names exactly the types it holds for', () => {
  const MULTIPLIER_TYPES = ['Lean', 'Regular', 'Fat', 'Barista'];

  function sentenceNames(text: string): string[] {
    const m = text.match(/(?:the )?(Lean, [A-Za-z, ]+? and [A-Za-z]+) targets (?:are|equal) (?:annual )?expenses times the type's multiplier/);
    expect(m, 'multiplier sentence present').not.toBeNull();
    return m![1].split(/, | and /);
  }

  for (const route of ['/', '/fire-types']) {
    it(`${route} lists Lean, Regular, Fat and Barista and treats Coast as the discounted Regular target`, () => {
      const text = visibleText(rendered[route]);
      expect(sentenceNames(text).sort()).toEqual([...MULTIPLIER_TYPES].sort());
      expect(text).toMatch(/Coast (?:FIRE seed )?is the Regular (?:FIRE )?target discounted to today/);
      expect(text).not.toMatch(/each target (?:is|equals) annual expenses times a fixed multiplier/);
    });
  }

  it('/fire-types no longer points at per-type guide articles that do not exist', () => {
    expect(visibleText(rendered['/fire-types'])).not.toContain('Plain-language explainers for each type');
  });

  it('/fire-types states that Coast monthly income uses the Regular target', () => {
    expect(visibleText(rendered['/fire-types'])).toContain('for Coast FIRE the Regular FIRE target is used');
    expect(visibleText(rendered['/methodology'])).toContain('(Regular target × SWR) / 12');
  });
});

describe('X-W5: embed copy makes no search-engine or crediting claim', () => {
  it('home and /embed-this say the attribution link stays visible', () => {
    for (const route of ['/', '/embed-this']) {
      const text = visibleText(rendered[route]);
      expect(text, route).not.toMatch(/credited correctly|recognized by search engines/);
    }
    expect(visibleText(rendered['/embed-this'])).toContain('stays visible to your readers');
  });
});

describe('X-W3: the methodology page contains the formulas the site says it documents', () => {
  it('has the Coast seed formula, the Coast-ready rule and the bridge formula with worked numbers', () => {
    const text = visibleText(rendered['/methodology']);
    expect(text).toContain('Coast seed = Regular FIRE target ÷ (1 + real return)^(retirement age − current age)');
    expect(text).toContain('Coast-ready rule');
    expect(text).toContain('Bridge years = max(0, 65 − retirement age)');
    expect(text).toContain('Worked example: current age 30, retirement age 50');
    for (const route of ['/', '/about']) {
      expect(visibleText(rendered[route]), route).not.toMatch(/for every figure|verify every number|Every formula is documented/);
    }
  });
});

describe('X-W4/F5: the guide prints engine-derived reach ages and no ranking claim', () => {
  it('lists the reach ages from the engine and has no "fastest" or "largest effect"', () => {
    const text = visibleText(rendered['/fire-guide']);
    const { results } = calculateFIRE(DEFAULT_INPUT);
    expect(text).toContain(
      `Lean ${results.lean.reachAge}, Regular ${results.regular.reachAge}, Fat ${results.fat.reachAge}, Coast ${results.coast.reachAge} (coast-ready age) and Barista ${results.barista.reachAge}`,
    );
    expect(text).not.toMatch(/fastest|largest effect|Of every input in the FIRE formula|moves the needle twice/);
    const low = calculateFIRE({ ...DEFAULT_INPUT, savingsRate: 0.1 }).results.regular.reachAge;
    const high = calculateFIRE({ ...DEFAULT_INPUT, savingsRate: 0.6 }).results.regular.reachAge;
    expect(text).toContain(`moves the Regular FIRE reach age from ${low} to ${high}`);
  });

  it('the sensitivity table rows equal independent engine calls', () => {
    const html = rendered['/fire-guide'];
    const caption = html.indexOf('one input changes and the others stay at the defaults');
    expect(caption).toBeGreaterThan(0);
    const table = html.slice(caption, html.indexOf('</table>', caption));
    const rows = [...table.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].slice(1).map((m) =>
      [...m[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/g)].map((c) => visibleText(c[1])),
    );
    const expected = [
      ['Savings rate', 'savingsRate', [0.1, 0.3, 0.6]],
      ['Annual expenses', 'annualExpenses', [30000, 40000, 50000]],
      ['Nominal return', 'expectedReturn', [0.05, 0.07, 0.09]],
      ['Safe withdrawal rate', 'safeWithdrawalRate', [0.03, 0.04, 0.05]],
      ['Current net worth', 'currentNetWorth', [0, 50000, 150000]],
    ] as const;
    let i = 0;
    for (const [label, key, values] of expected) {
      for (const value of values) {
        const age = calculateFIRE({ ...DEFAULT_INPUT, [key]: value }).results.regular.reachAge;
        expect(rows[i][0]).toBe(label);
        expect(rows[i][2]).toBe(age === null ? '80+' : String(age));
        i += 1;
      }
    }
    expect(rows).toHaveLength(i);
  });
});
