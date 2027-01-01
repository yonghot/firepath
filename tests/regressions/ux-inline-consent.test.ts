import { describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { calculateFIRE } from '@/lib/engine/fire-calculator';
import { gateResult } from '@/lib/engine/example-scenarios';
import { DEFAULT_INPUT } from '@/constants/fire-defaults';
import { formatCurrencyFull } from '@/lib/utils/format';
import type { FIREInput } from '@/types/fire.types';
import { CalculatorClient } from '@/components/features/calculator/calculator-client';
import { ResultClient } from '@/components/features/calculator/result-client';
import { ResultsPanel } from '@/components/features/calculator/results-panel';
import { TermsConsentRow } from '@/components/compliance/TermsGate';
import { renderWithProviders } from './helpers/render-pages';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

const ROOT = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(ROOT, rel), 'utf8');
const stripComments = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

const decode = (value: string) =>
  value.replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ');
const textOf = (html: string) => decode(html.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

const home = renderWithProviders(createElement(CalculatorClient));
const resultPage = renderWithProviders(createElement(ResultClient));

const custom: FIREInput = { ...DEFAULT_INPUT, currentAge: 33, annualExpenses: 52_000, savingsRate: 0.4 };
const defaults = calculateFIRE(DEFAULT_INPUT);
const customOutput = calculateFIRE(custom);

function answerNumber(html: string): string {
  return textOf(html.match(/<p[^>]*data-answer-number="true"[^>]*>[\s\S]*?<\/p>/)![0]);
}

function resultRows(html: string): string[] {
  const table = html.match(/<table[^>]*data-result-rows[\s\S]*?<\/table>/)![0];
  return [...table.split('<tbody')[1].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map((m) => textOf(m[1]));
}

function consentSection(html: string): string {
  const match = html.match(/<section[^>]*id="terms-consent"[\s\S]*?<\/section>/);
  expect(match, 'the consent row is in the server HTML').not.toBeNull();
  return match![0];
}

function panelHtml(accepted: boolean | null, input: FIREInput): string {
  const gated = gateResult({ input, output: calculateFIRE(input), accepted });
  return renderWithProviders(
    createElement(ResultsPanel, { gated, accepted }),
  );
}

describe('UX P0-2 / D1: no veil over the results', () => {
  for (const [name, html] of [['home calculator', home], ['/result', resultPage]] as const) {
    it(`${name}: no dialog, overlay, blur or cover is rendered`, () => {
      expect(html).not.toMatch(/role="dialog"|aria-modal|backdrop-blur|absolute inset-0|bg-background\/90/);
      expect(html).not.toContain('Before you see results');
      expect(html).not.toContain('Adjust the sliders anytime');
    });

    it(`${name}: the results wrapper is not hidden, inert or blurred`, () => {
      const open = html.match(/<section[^>]*id="fire-results"[^>]*>/)?.[0] ?? '';
      expect(open).not.toBe('');
      expect(open).not.toMatch(/aria-hidden|inert|blur|opacity-|pointer-events-none|invisible/);
    });
  }

  it('the old overlay implementation is gone from the gate source', () => {
    const src = stripComments(read('src/components/compliance/TermsGate.tsx'));
    expect(src).not.toMatch(/role="dialog"|aria-modal|backdrop-blur|absolute inset-0|showGate/);
    expect(src).not.toMatch(/useEffect|queueMicrotask/);
  });
});

describe('UX P0-2 / D1: the example results are always visible and labelled', () => {
  it('a first-time visitor sees the default example, labelled directly above the big number, and five rows', () => {
    const caption = home.match(/<div[^>]*data-result-caption[^>]*>[\s\S]*?<\/div>/)![0];
    expect(textOf(caption)).toBe('Example: a 30-year-old');
    expect(home).toMatch(/Example: a 30-year-old<\/p><\/div><p[^>]*data-answer-number="true"/);
    expect(answerNumber(home)).toBe(formatCurrencyFull(defaults.results.regular.targetAmount));
    expect(resultRows(home)).toHaveLength(5);
  });

  it('the caption is a polite live region so a change from example to own numbers is announced', () => {
    expect(home).toMatch(/<div[^>]*data-result-caption[^>]*role="status"[^>]*aria-live="polite"|<div[^>]*role="status"[^>]*aria-live="polite"[^>]*data-result-caption/);
  });

  it('own numbers are withheld before agreement: the panel shows the default example, never the custom output', () => {
    expect(customOutput.results.regular.targetAmount).not.toBe(defaults.results.regular.targetAmount);
    for (const accepted of [false, null] as const) {
      const html = panelHtml(accepted, custom);
      expect(answerNumber(html)).toBe(formatCurrencyFull(defaults.results.regular.targetAmount));
      expect(textOf(html)).not.toContain(formatCurrencyFull(customOutput.results.regular.targetAmount));
      expect(html).toBe(panelHtml(accepted, { ...custom, annualExpenses: 61_000 }));
      expect(textOf(html)).toContain('Example, not your numbers');
      expect(html).toMatch(/data-answer-number="true"[^>]*text-muted-foreground/);
    }
  });

  it('the pointer to the consent row is a button, not an anchor, so the share hash is never replaced', () => {
    const html = panelHtml(false, custom);
    expect(html).not.toMatch(/href="#terms-consent"/);
    expect(html).toMatch(/<button[^>]*type="button"[^>]*>Agree to the terms<\/button>/);
  });

  it('something else on the page can say beside the box why the agreement is needed', () => {
    const html = renderWithProviders(createElement(TermsConsentRow, { reason: 'Agree to the terms to compare scenarios.' }));
    expect(html).toMatch(/<p id="terms-consent-alert" role="alert"[^>]*>Agree to the terms to compare scenarios\.<\/p>/);
    expect(html).toContain('aria-invalid="true"');
  });

  it('once the panel shows own numbers a phone visitor can go back to the inputs from it', () => {
    const panel = (accepted: boolean | null) =>
      renderWithProviders(createElement(ResultsPanel, { gated: gateResult({ input: custom, output: customOutput, accepted }), accepted, onChangeInputs: () => {} }));
    expect(textOf(panel(true))).toContain('Change my numbers');
    expect(textOf(panel(false))).not.toContain('Change my numbers');
  });

  it('a preset example is shown without agreement and labelled with the preset', () => {
    const preset: FIREInput = { ...DEFAULT_INPUT, currentAge: 40, annualIncome: 120000, savingsRate: 0.25 };
    const html = panelHtml(false, preset);
    expect(textOf(html)).toContain('Example: 40, $120k income, 25% savings');
    expect(textOf(html)).not.toContain('not your numbers');
    expect(html).toMatch(/data-answer-number="true"[^>]*text-primary/);
    expect(answerNumber(html)).toBe(formatCurrencyFull(calculateFIRE(preset).results.regular.targetAmount));
  });

  it('after agreement the visitor\'s own numbers show, labelled "Your inputs"', () => {
    const html = panelHtml(true, custom);
    expect(answerNumber(html)).toBe(formatCurrencyFull(customOutput.results.regular.targetAmount));
    expect(textOf(html)).toContain('Your inputs');
    expect(textOf(html)).not.toContain('Example');
  });
});

describe('UX P0-2 / D1: share and save stay behind agreement', () => {
  it('the first-time home render has no share or save control', () => {
    expect(textOf(home)).not.toMatch(/Copy link|Save Calculation/i);
    expect(home).not.toMatch(/aria-label="Copy link to this result"/);
  });

  it('the panel shows them only once agreement is known', () => {
    expect(panelHtml(false, DEFAULT_INPUT)).not.toContain('Copy link');
    expect(panelHtml(null, DEFAULT_INPUT)).not.toContain('Copy link');
    expect(panelHtml(true, DEFAULT_INPUT)).toContain('Copy link');
  });

  it('the input column has no share button, and keeps Reset', () => {
    const column = home.slice(home.indexOf('data-calculator-form'), home.indexOf('id="fire-results"'));
    expect(column).not.toMatch(/lucide-share-2|Copy link/);
    expect(textOf(column)).toContain('Reset all to the defaults');
    expect(stripComments(read('src/components/features/calculator/results-panel.tsx'))).toMatch(
      /accepted === true && \(\s*<div[^>]*>\s*<ShareResultButtons/,
    );
  });

  it('/result no longer shows the header share button before agreement', () => {
    expect(resultPage).not.toContain('Copy link');
  });
});

describe('UX P0-2 / D1: the inline consent row', () => {
  const section = consentSection(home);

  it('is server-rendered under the first field and before the answer', () => {
    const field = home.indexOf('data-field="true"');
    const consent = home.indexOf('id="terms-consent"');
    expect(field).toBeGreaterThan(-1);
    expect(consent).toBeGreaterThan(field);
    expect(home.indexOf('id="fire-results"')).toBeGreaterThan(consent);
    expect(home.match(/id="terms-consent"/g)).toHaveLength(1);
  });

  it('keeps the checkbox unticked, with the unchanged agreement wording and a Terms link', () => {
    const box = section.match(/<input[^>]*type="checkbox"[^>]*>/)?.[0] ?? '';
    expect(box).not.toBe('');
    expect(box).not.toMatch(/\schecked/);
    expect(box).toContain('id="terms-gate-checkbox"');
    const label = section.match(/<label[^>]*for="terms-gate-checkbox"[^>]*>([\s\S]*?)<\/label>/)![1];
    expect(textOf(label)).toBe('I agree to the Terms of Use and understand results are estimates, not professional advice.');
    expect(label).toMatch(/<a [^>]*href="\/terms"[^>]*>Terms of Use<\/a>/);
  });

  it('puts the primary button directly after the checkbox row with only the alert region between', () => {
    const afterLabel = section.slice(section.indexOf('</label>'));
    const beforeButton = afterLabel.slice(0, afterLabel.indexOf('<button'));
    expect(beforeButton).toContain('role="alert"');
    expect(beforeButton).not.toMatch(/<(input|button|a|select|textarea)\b/);
    expect(section.match(/<button\b/g)).toHaveLength(1);
    expect(textOf(afterLabel)).toContain('Agree and view results');
  });

  it('the primary button always looks enabled', () => {
    const button = section.match(/<button[^>]*>/)![0];
    expect(button).not.toMatch(/\sdisabled(?=[=\s>])|aria-disabled|data-disabled/);
    expect(button).toContain('type="button"');
    const plainClasses = (button.match(/class="([^"]*)"/)?.[1] ?? '').split(/\s+/).filter((token) => !token.includes(':'));
    expect(plainClasses.filter((token) => /^opacity-|^cursor-not-allowed$/.test(token))).toEqual([]);
  });

  it('has an empty role="alert" region and no separate Continue button', () => {
    const alert = section.match(/<p[^>]*role="alert"[^>]*>([\s\S]*?)<\/p>/);
    expect(alert).not.toBeNull();
    expect(textOf(alert![1])).toBe('');
    expect(textOf(section)).not.toMatch(/\bContinue\b/);
  });

  it('is also on /result, above the answer', () => {
    const consent = consentSection(resultPage);
    expect(consent).toContain('Agree and view results');
    expect(resultPage.indexOf('id="terms-consent"')).toBeLessThan(resultPage.indexOf('id="fire-results"'));
  });
});

describe('UX P0-2 / K26-7: the consent button keeps its distance from the ad slot', () => {
  it('the whole answer column and the full disclaimer come between the button and the ad area', () => {
    const order = ['id="terms-consent"', 'id="fire-results"', 'data-next-step', 'id="results-disclaimer"'].map((mark) => home.indexOf(mark));
    expect(order).not.toContain(-1);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    const page = stripComments(read('src/app/(main)/page.tsx'));
    expect(page.indexOf('<CalculatorClient')).toBeLessThan(page.indexOf('<ResultMonetization'));
    expect(stripComments(read('src/components/compliance/TermsGate.tsx'))).not.toMatch(/AdSlot|DisplaySlot/);
  });

  it('the exclusion-zone reference lists the consent row for the owner console', () => {
    expect(read('docs/ad-exclusion-zones.md')).toContain('#terms-consent');
  });
});

describe('UX P0-2 / D1: nothing is pre-agreed or injected', () => {
  it('rendering never touches localStorage', () => {
    const calls: string[] = [];
    vi.stubGlobal('localStorage', {
      getItem: () => {
        calls.push('get');
        return null;
      },
      setItem: () => {
        calls.push('set');
      },
      removeItem: () => undefined,
    });
    renderWithProviders(createElement(CalculatorClient));
    vi.unstubAllGlobals();
    expect(calls.filter((c) => c === 'set')).toEqual([]);
  });

  it('the agreement is recorded by the primary button, or by the tick that a refused press asked for', () => {
    const src = stripComments(read('src/components/compliance/TermsGate.tsx'));
    expect(src.match(/acceptTerms\(/g)).toHaveLength(1);
    expect(src.match(/\bagree\(\)/g)).toHaveLength(2);
    expect(src).toMatch(/if \(attempt\.accepted\) agree\(\)/);
    expect(src).toMatch(/if \(alert !== null\) agree\(\)/);
    expect(src).toMatch(/evaluateAgreeAttempt\(checked\)/);
    expect(src).toMatch(/checkboxRef\.current\?\.focus\(\)/);
    expect(src).not.toMatch(/useState\(true\)|defaultChecked|checked=\{true\}/);
  });
});

describe('UX P0-2 / D1: personalised output cannot reach the screen around the gate', () => {
  const client = stripComments(read('src/components/features/calculator/calculator-client.tsx'));

  it('the next-step module and the premium panels read the gated scenario, not the raw store output', () => {
    expect(client).toMatch(/<ResultRelated[\s\S]{0,120}output=\{gated\.output\}[\s\S]{0,40}input=\{gated\.input\}/);
    expect(client).not.toMatch(/<ResultRelated[\s\S]{0,120}output=\{output\}/);
    expect(client).toMatch(/<MonteCarloPanel[\s\S]*?input=\{gated\.input\}[\s\S]*?results=\{gated\.output\.results\}/);
    expect(client).toMatch(/<GrowthChartSection input=\{gated\.input\} output=\{gated\.output\} example=\{gated\.isExample\} \/>/);
  });

  it('the scenario comparison opens only after agreement', () => {
    expect(client).toMatch(/accepted === true/);
    expect(client).toMatch(/focusTermsConsent\(\)/);
  });
});
