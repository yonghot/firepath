import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(ROOT, rel), 'utf8');
const doc = read('docs/ad-exclusion-zones.md');

const SELECTORS: Array<{ selector: string; markup: string; file: string }> = [
  {
    selector: 'form[aria-label="Healthcare bridge cost estimator"]',
    markup: 'aria-label="Healthcare bridge cost estimator"',
    file: 'src/components/features/healthcare/healthcare-bridge-calculator.tsx',
  },
  {
    selector: '[data-testid="calculator-presets"]',
    markup: 'data-testid="calculator-presets"',
    file: 'src/components/features/calculator/calculator-presets.tsx',
  },
  {
    selector: '[data-calculator-form]',
    markup: 'data-calculator-form="true"',
    file: 'src/components/features/calculator/calculator-client.tsx',
  },
  {
    selector: '[data-field]',
    markup: 'data-field="true"',
    file: 'src/components/features/calculator/number-field.tsx',
  },
  {
    selector: '#fire-results',
    markup: 'id="fire-results"',
    file: 'src/components/features/calculator/results-panel.tsx',
  },
  {
    selector: '[data-next-step]',
    markup: 'data-next-step="true"',
    file: 'src/components/common/next-step.tsx',
  },
  {
    selector: '#terms-consent',
    markup: 'id="terms-consent"',
    file: 'src/components/compliance/TermsGate.tsx',
  },
];

describe('W10: the Auto ads exclusion list matches the markup it names', () => {
  for (const { selector, markup, file } of SELECTORS) {
    it(`${selector} is listed and the markup it targets exists`, () => {
      expect(doc).toContain(selector);
      expect(read(file)).toContain(markup);
    });
  }

  it('the selector that could never match (slider as a direct child of the sidebar div) is gone', () => {
    expect(doc).not.toContain('aside:has(> div > [role="slider"])');
  });

  it('selectors for the removed sidebar, bottom sheet and slider rows are gone', () => {
    for (const old of ['aside:has', 'data-slot="sheet-', '.space-y-2:has', 'input[aria-label$=']) expect(doc).not.toContain(old);
  });

  it('the input column is one element that holds the fields, and the owner is told the console step is theirs', () => {
    const client = read('src/components/features/calculator/calculator-client.tsx');
    expect(client).toMatch(/data-calculator-form="true"[\s\S]*?<CalculatorPanel \/>[\s\S]*?<TermsConsentRow[\s\S]*?<CalculatorPresets \/>/);
    expect(doc).toMatch(/owner registers these selectors in the AdSense console/);
  });

  it('the healthcare-bridge bullet admits that the page carries the Auto ads loader', () => {
    const bullet = doc.slice(doc.indexOf('**`/fire-types` and `/healthcare-bridge`**'));
    expect(bullet).toMatch(/loader/i);
    expect(bullet).not.toMatch(/so there is no\s+proximity surface/);
  });

  it('/result is documented as loader-free (utility group)', () => {
    const bullet = doc.slice(doc.indexOf('- **`/result`**'), doc.indexOf('- **`/guide` and `/guide/[slug]`**'));
    expect(bullet).toMatch(/no (ad )?loader/i);
  });
});
