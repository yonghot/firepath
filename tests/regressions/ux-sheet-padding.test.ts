import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const read = (rel: string) => readFileSync(join(__dirname, '../..', rel), 'utf8');
const client = read('src/components/features/calculator/calculator-client.tsx');

describe('UX P1-4: the inputs are on the page, with nothing pinned over them', () => {
  it('has no bottom sheet and pins nothing to the screen', () => {
    expect(client).not.toMatch(/<Sheet\b|SheetContent/);
    expect(client).not.toMatch(/className="[^"]*(?<![\w-])fixed(?![\w-])/);
  });

  it('keeps labels and fields off the screen edge on a phone', () => {
    const page = read('src/app/(main)/page.tsx');
    expect(page).toContain('<div className="mx-auto max-w-6xl px-4 ');
    expect(page.indexOf('max-w-6xl px-4')).toBeLessThan(page.indexOf('<CalculatorClient'));
  });

  it('shows sliders only from 1024px, so a phone scroll cannot drag a value', () => {
    expect(read('src/components/features/calculator/number-field.tsx')).toMatch(/<Slider[\s\S]*?className="hidden [^"]*\blg:block\b[^"]*"/);
  });

  it('sticks the input column only from 1024px, in a tall window, with More options closed (W9)', () => {
    const column = client.match(/data-calculator-form="true"[^>]*?className="([^"]*)"/)![1].split(' ');
    const sticky = column.filter((token) => token.endsWith('sticky'));
    expect(sticky).toEqual(['lg:[@media(min-height:54rem)]:not-has-[details[open]]:sticky']);
  });
});
