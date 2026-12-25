import { describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { calculateFIRE } from '@/lib/engine/fire-calculator';
import { gateResult } from '@/lib/engine/example-scenarios';
import { resultRows } from '@/lib/engine/result-view';
import { DEFAULT_INPUT } from '@/constants/fire-defaults';
import { FIRE_COLORS, FIRE_LABELS, FIRE_TYPES } from '@/constants/fire-colors';
import type { FIREInput, FIREOutput } from '@/types/fire.types';
import { ResultsPanel } from '@/components/features/calculator/results-panel';
import { preloadPages, renderPage, renderWithProviders } from './helpers/render-pages';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

await preloadPages(['/']);
const home = await renderPage('/');

const decode = (value: string) => value.replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"');
const textOf = (html: string) => decode(html.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

const short = (type: (typeof FIRE_TYPES)[number]) => FIRE_LABELS[type].replace(' FIRE', '');
const custom: FIREInput = { ...DEFAULT_INPUT, currentAge: 38, annualExpenses: 64_000, savingsRate: 0.15 };

function panelHtml(input: FIREInput, accepted: boolean | null, output?: FIREOutput): string {
  const computed = output ?? calculateFIRE(input);
  const gated = gateResult({ input, output: computed, accepted });
  return renderWithProviders(createElement(ResultsPanel, { gated, accepted }));
}

/** "Name age" for each row of the server table, in the order shown. */
function ageRows(html: string): string[] {
  const body = html.match(/<table[^>]*data-result-rows[\s\S]*?<\/table>/)![0].split('<tbody')[1];
  return [...body.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map((m) => {
    const name = textOf(m[1].match(/<a [^>]*>([\s\S]*?)<\/a>/)![1]);
    const age = textOf(m[1].match(/<td[^>]*>([\s\S]*?)<\/td>/)![1]);
    return `${name} ${age}`;
  });
}

const expectedRows = (input: FIREInput) => resultRows(input, calculateFIRE(input)).map((row) => `${row.name} ${row.ageText}`);
const ageLineLabel = (html: string) => decode(html.match(/aria-label="(Ages from [^"]*)"/)![1]);

describe('UX P0-1: all five FIRE ages are on the answer panel at once, one row each', () => {
  it('shows all five ages, earliest first', () => {
    const { results } = calculateFIRE(DEFAULT_INPUT);
    const byAge = [...FIRE_TYPES].sort((a, b) => (results[a].reachAge ?? Infinity) - (results[b].reachAge ?? Infinity));
    expect(ageRows(panelHtml(DEFAULT_INPUT, false))).toEqual(byAge.map((type) => `${short(type)} ${results[type].reachAge}`));
  });

  it('the age line says every age in words, so it is not a picture only', () => {
    const { results } = calculateFIRE(DEFAULT_INPUT);
    const label = ageLineLabel(panelHtml(DEFAULT_INPUT, false));
    for (const type of FIRE_TYPES) expect(label).toContain(`${short(type)} at ${results[type].reachAge}`);
  });

  it('a type that is not reached reads "After 80" rather than a blank, and comes last', () => {
    const output = calculateFIRE(DEFAULT_INPUT);
    const unreached = { ...output, results: { ...output.results, lean: { ...output.results.lean, reachAge: null } } };
    const rows = ageRows(panelHtml(DEFAULT_INPUT, false, unreached));
    expect(rows).toHaveLength(5);
    expect(rows[rows.length - 1]).toBe('Lean After 80');
  });

  it('an unreached Coast seed names the target retirement age, the last age it is looked for', () => {
    const none = { ...DEFAULT_INPUT, currentNetWorth: 0, savingsRate: 0 };
    expect(ageRows(panelHtml(none, true))).toContain('Coast Not before 65');
    expect(ageRows(panelHtml({ ...none, currentAge: 68 }, true))).toContain('Coast Not yet');
  });

  it('carries the Example label before agreement and withholds the visitor\'s own ages', () => {
    const ownRows = expectedRows(custom);
    const exampleRows = expectedRows(DEFAULT_INPUT);
    expect(ownRows).not.toEqual(exampleRows);

    const withheld = panelHtml(custom, false);
    expect(textOf(withheld)).toContain('Example, not your numbers');
    expect(ageRows(withheld)).toEqual(exampleRows);

    const agreed = panelHtml(custom, true);
    expect(textOf(agreed)).toContain('Your inputs');
    expect(ageRows(agreed)).toEqual(ownRows);
  });

  it('marks each type with its locked colour and does not rely on colour alone', () => {
    const html = panelHtml(DEFAULT_INPUT, true);
    for (const type of FIRE_TYPES) {
      expect(html).toContain(`background-color:${FIRE_COLORS[type]}`);
      expect(textOf(html)).toContain(short(type));
    }
  });

  it('explains what the Coast row means', () => {
    expect(textOf(panelHtml(DEFAULT_INPUT, true))).toContain(`Coast saving can stop, work goes on until ${DEFAULT_INPUT.retirementAge}`);
  });

  it('numbers use tabular-nums', () => {
    expect(panelHtml(DEFAULT_INPUT, true)).toMatch(/<table class="[^"]*\btabular-nums\b[^"]*"/);
  });
});

describe('UX P0-1: phone order is question, fields, examples, answer, chart', () => {
  it('the home page serves them in that order', () => {
    const order = ['data-answer-lead', 'data-calculator-inputs', 'data-testid="calculator-presets"', 'data-answer-number', 'data-result-rows', 'id="growth-chart-heading"'];
    const positions = order.map((marker) => home.indexOf(marker));
    for (const [i, marker] of order.entries()) expect(positions[i], marker).toBeGreaterThan(-1);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });

  it('the rows are rendered on the server, so the page has the ages without scripts', () => {
    expect(ageRows(home)).toHaveLength(5);
  });
});
