/**
 * T15 (share button) / T16 (Continue-where-you-left-off banner) wiring audit
 * (부속U U-04).
 *
 * 부속U U-04 asks each repo to AUDIT whether the existing 부속I T15/T16
 * components actually render in the result area and to wire ONLY whatever
 * is un-wired (no re-implementation). This repo's audit result: BOTH are
 * already fully wired —
 *   - ShareResultButtons (T15) renders under the result rows in ResultsPanel,
 *     which both the home calculator (CalculatorClient) and /result
 *     (ResultClient) render, and fires `result_share` on click.
 *   - ContinueBanner (T16) renders above the calculator whenever
 *     useCalculatorPersistence() finds a saved state (CalculatorClient), and
 *     applying it fires `state_restored` (see use-calculator-persistence.ts).
 *
 * This test is the source-level regression guard that LOCKS IN that audit
 * finding — matching this repo's documented no-jsdom/no-RTL convention (see
 * ad-slot.test.ts), so it's a "render test" via source inspection of the
 * actual page/component files, not a rendered DOM. If a future change ever
 * un-wires either component from the result area, this test fails loudly.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const CALCULATOR_DIR = join(__dirname, '..', '..', 'features', 'calculator');

function read(relPath: string): string {
  return readFileSync(join(CALCULATOR_DIR, relPath), 'utf-8');
}

describe('T15 — ShareResultButtons renders in the result area (부속I T15 / 부속U U-04 audit)', () => {
  it('CalculatorClient (home page, "/") renders the ResultsPanel, which renders <ShareResultButtons /> under the result rows', () => {
    expect(read('calculator-client.tsx')).toMatch(/<ResultsPanel/);
    const src = read('results-panel.tsx');
    expect(src).toMatch(/import \{ ShareResultButtons \}/);
    const rowsIdx = src.indexOf('<FIREResultRows');
    const shareIdx = src.indexOf('<ShareResultButtons');
    expect(rowsIdx).toBeGreaterThan(-1);
    expect(shareIdx).toBeGreaterThan(rowsIdx);
    // Rendered in the same block as the result, not buried elsewhere on the page.
    expect(shareIdx - rowsIdx).toBeLessThan(500);
  });

  it('ResultClient (/result, shared-link destination) renders the same ResultsPanel, so it has the same buttons', () => {
    const src = read('result-client.tsx');
    expect(src).toMatch(/import \{ ResultsPanel \}/);
    expect(src).toMatch(/<ResultsPanel/);
  });

  it('share-result-buttons.tsx fires the result_share GA4 event on both the copy-link and Web Share paths', () => {
    const src = read('share-result-buttons.tsx');
    expect(src.match(/trackEvent\('result_share'/g)?.length).toBe(2);
  });
});

describe('T16 — ContinueBanner renders above the calculator when a saved state exists (부속I T16 / 부속U U-04 audit)', () => {
  it('CalculatorClient imports ContinueBanner and wires it to useCalculatorPersistence()\'s pendingRestore/applyRestore/dismissRestore', () => {
    const src = read('calculator-client.tsx');
    expect(src).toMatch(/import \{ ContinueBanner \}/);
    expect(src).toMatch(/useCalculatorPersistence/);
    expect(src).toMatch(/pendingRestore !== null/);
    expect(src).toMatch(/<ContinueBanner onApply=\{applyRestore\} onDismiss=\{dismissRestore\}/);
  });

  it('applyRestore() fires state_restored (use-calculator-persistence.ts)', () => {
    const src = readFileSync(join(__dirname, '..', '..', '..', 'hooks', 'use-calculator-persistence.ts'), 'utf-8');
    expect(src).toMatch(/trackEvent\('state_restored'/);
  });
});
