import { describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { calculateFIRE } from '@/lib/engine/fire-calculator';
import { resultRows } from '@/lib/engine/result-view';
import { DEFAULT_INPUT } from '@/constants/fire-defaults';
import { FIREResultRows } from '@/components/features/calculator/fire-result-rows';
import { renderWithProviders } from './helpers/render-pages';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

const rows = resultRows(DEFAULT_INPUT, calculateFIRE(DEFAULT_INPUT));
const html = renderWithProviders(createElement(FIREResultRows, { rows }));
const classes = [...html.matchAll(/class="([^"]*)"/g)].map((m) => m[1].split(/\s+/));

describe('UX P1-2: the five result rows never push the page sideways', () => {
  it('no element carries a fixed minimum width', () => {
    expect(classes.flat().filter((token) => /(^|:)min-w-\[\d/.test(token))).toEqual([]);
  });

  it('is one table that takes the width of its column, not a card grid or a sideways strip', () => {
    expect(html).toMatch(/^<table class="[^"]*\bw-full\b/);
    expect(classes.flat().join(' ')).not.toMatch(/overflow-x|snap-|grid-cols-/);
  });

  it('the name cell can shrink, so a long meaning wraps instead of widening the table', () => {
    expect(html.match(/<span class="min-w-0">/g)).toHaveLength(5);
    expect(html).not.toMatch(/<th[^>]*scope="row"[^>]*whitespace-nowrap/);
  });

  it('has three columns, and only the amount is kept on one line', () => {
    expect(html.match(/<th[^>]*scope="col"/g)).toHaveLength(3);
    expect(html.match(/whitespace-nowrap/g)).toHaveLength(5);
  });
});
