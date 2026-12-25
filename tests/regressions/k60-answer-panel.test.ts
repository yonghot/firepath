import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { calculateFIRE } from '@/lib/engine/fire-calculator';
import { gateResult } from '@/lib/engine/example-scenarios';
import { DEFAULT_INPUT } from '@/constants/fire-defaults';
import type { FIREInput } from '@/types/fire.types';
import { Header } from '@/components/layouts/header';
import { ResultsPanel } from '@/components/features/calculator/results-panel';
import { preloadPages, renderPage, renderWithProviders } from './helpers/render-pages';

const route = vi.hoisted(() => ({ path: '/' }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => route.path,
  useSearchParams: () => new URLSearchParams(),
}));

await preloadPages(['/']);
const home = await renderPage('/');

const SRC = join(__dirname, '..', '..', 'src');
const sources = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? sources(join(dir, e.name)) : e.name.endsWith('.tsx') ? [join(dir, e.name)] : []));

const textOf = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

describe('K60: one question, the fields, then one answer', () => {
  it('serves the first field before the consent row, the button and the answer', () => {
    const order = ['data-field="true"', 'id="terms-gate-checkbox"', 'Agree and view results', 'data-answer-number="true"'].map((mark) => home.indexOf(mark));
    expect(order).not.toContain(-1);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it('has one biggest number, in the answer panel', () => {
    expect(home.match(/data-answer-number="true"/g)).toHaveLength(1);
    const biggest = [...home.matchAll(/<(\w+)\b[^>]*class="(?:[^"]*\s)?(?:lg:)?text-(?:5xl|6xl|7xl)(?:\s[^"]*)?"[^>]*>/g)];
    expect(biggest).toHaveLength(1);
    expect(biggest[0][0]).toContain('data-answer-number="true"');
    const panel = home.slice(home.indexOf('id="fire-results"'), home.indexOf('data-next-step'));
    expect(panel).toContain('data-answer-number="true"');
  });

  it('lists the five FIRE types one row each, sorted by age, with the Regular row in bold', () => {
    const body = home.match(/<table[^>]*data-result-rows[\s\S]*?<\/table>/)![0].split('<tbody')[1];
    const rows = [...body.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map((m) => m[1]);
    expect(rows).toHaveLength(5);
    const ages = rows.map((row) => Number(textOf(row.match(/<td[^>]*>[\s\S]*?<\/td>/)![0])));
    expect(ages).toEqual([...ages].sort((a, b) => a - b));
    const bold = rows.filter((row) => /<th[^>]*class="[^"]*\bfont-semibold\b/.test(row));
    expect(bold).toHaveLength(1);
    expect(textOf(bold[0])).toContain('Regular');
  });
});

describe('K60: ads stay out of the way of the inputs', () => {
  it('puts no ad inside the input column or between the inputs and the answer', () => {
    const between = home.slice(home.indexOf('data-calculator-form'), home.indexOf('data-next-step'));
    expect(between).not.toMatch(/adsbygoogle|aria-label="Advertisement/);
    for (const file of ['calculator-client', 'calculator-panel', 'calculator-presets', 'number-field', 'results-panel', 'fire-result-rows', 'result-caption']) {
      const source = readFileSync(join(SRC, 'components', 'features', 'calculator', `${file}.tsx`), 'utf8');
      expect(source, file).not.toMatch(/AdSlot|DisplaySlot|ResultMonetization|AdProvider/);
    }
  });
});

describe('K58: the answer panel puts no value of the visitor in a link', () => {
  const custom: FIREInput = { ...DEFAULT_INPUT, currentAge: 41, annualExpenses: 64_000, annualIncome: 123_456, currentNetWorth: 777_777 };
  const gated = gateResult({ input: custom, output: calculateFIRE(custom), accepted: true });
  const panel = renderWithProviders(createElement(ResultsPanel, { gated, accepted: true }));

  it('links only to the disclaimer and to the FIRE type sections, and holds no form', () => {
    const hrefs = [...panel.matchAll(/<a\b[^>]*href="([^"]*)"/g)].map((m) => m[1]);
    expect(hrefs).toHaveLength(6);
    for (const href of hrefs) expect(href).toMatch(/^(#results-disclaimer|\/fire-types#(lean|regular|fat|coast|barista))$/);
    expect(panel).not.toMatch(/<form\b/);
  });
});

describe('K59: a link to a place on the same page is a plain <a>', () => {
  it('no source file sends a # link through the router', () => {
    const files = sources(SRC);
    expect(files.length).toBeGreaterThan(50);
    const offenders = files.filter((file) => /<Link\b[^>]*?\bhref=\{?["'`]\/?#/.test(readFileSync(file, 'utf8')));
    expect(offenders.map((file) => relative(SRC, file))).toEqual([]);
  });
});

describe('K60: the header', () => {
  const header = (path: string) => {
    route.path = path;
    return renderToStaticMarkup(createElement(Header));
  };
  const links = (html: string) => [...html.match(/<nav aria-label="Main"[\s\S]*?<\/nav>/)![0].matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)].map((m) => ({ tag: m[1], text: textOf(m[2]) }));

  it('has at most five links, the calculator first', () => {
    const shown = links(header('/'));
    expect(shown.length).toBeLessThanOrEqual(5);
    expect(shown[0].text).toBe('Calculator');
    expect(shown[0].tag).toContain('href="/"');
  });

  it('marks the current page, and only it', () => {
    const marked = (path: string) => links(header(path)).filter((link) => link.tag.includes('aria-current')).map((link) => link.text);
    expect(marked('/')).toEqual(['Calculator']);
    expect(marked('/fire-types')).toEqual(['FIRE types']);
    expect(marked('/guide/coast-fire')).toEqual(['Guides']);
    expect(marked('/privacy')).toEqual([]);
  });

  it('has a phone button that says "Menu"', () => {
    expect(header('/')).toMatch(/<button\b[^>]*class="[^"]*\bmd:hidden\b[^"]*"[^>]*>Menu<\/button>/);
  });
});
