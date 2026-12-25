import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { DEFAULT_INPUT } from '@/constants/fire-defaults';
import { shareUrl } from '@/lib/engine/url-state';

const CALCULATOR = join(__dirname, '..', '..', 'src', 'components', 'features', 'calculator');
const OWN = { ...DEFAULT_INPUT, currentAge: 41, annualExpenses: 64_000 };

describe('S3 (K20): shared result links carry the scenario and none of the sharer\'s attribution', () => {
  it('is the page the visitor is on, without its query or anchor, plus the scenario', () => {
    const at = (href: string) => shareUrl(OWN, new URL(href));
    expect(at('https://gofirepath.com/result?crew=1')).toBe('https://gofirepath.com/result#a=41&e=64000');
    expect(at('https://gofirepath.com/?utm_source=embed&utm_medium=widget&gclid=abc#results-disclaimer')).toBe(
      'https://gofirepath.com/#a=41&e=64000',
    );
  });

  it('at the default inputs it is the plain page', () => {
    expect(shareUrl(DEFAULT_INPUT, new URL('https://gofirepath.com/?fbclid=def'))).toBe('https://gofirepath.com/');
  });

  it('every way to share builds the link from the inputs, never from the address bar', () => {
    for (const file of ['share-result-buttons.tsx', 'email-my-results-form.tsx']) {
      expect(readFileSync(join(CALCULATOR, file), 'utf8'), file).toMatch(/shareUrl\(/);
    }
    const files = readdirSync(CALCULATOR).filter((name) => name.endsWith('.tsx'));
    expect(files.length).toBeGreaterThan(8);
    for (const file of files) expect(readFileSync(join(CALCULATOR, file), 'utf8'), file).not.toMatch(/location\.(href|hash)/);
  });
});
