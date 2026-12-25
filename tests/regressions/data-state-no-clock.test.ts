import { afterEach, describe, expect, it, vi } from 'vitest';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SeasonBadge } from '@/components/common/season-badge';
import { renderWithProviders } from './helpers/render-pages';

const ROOT = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(ROOT, rel), 'utf8');
const stripComments = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

const MODULE = '@/lib/data/retirement-limits';
const GUIDE = '@/app/(main)/fire-guide/page';

const badgeText = () => renderToStaticMarkup(createElement(SeasonBadge)).replace(/<[^>]*>/g, '').trim();

async function guidePage(): Promise<{ html: string; text: string }> {
  const { default: Page } = (await import(GUIDE)) as { default: () => ReactNode };
  const html = renderWithProviders(Page());
  const text = html
    .replace(/<script[\s\S]*?<\/script>/g, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, ' ');
  return { html, text };
}

afterEach(() => {
  vi.useRealTimers();
  vi.doUnmock(MODULE);
  vi.resetModules();
});

describe('K31: the season badge is driven by data state, not by the clock', () => {
  it('renders identical text on Nov 15 and Dec 2 2026 and on unrelated dates', () => {
    const texts = ['2026-07-18T12:00:00Z', '2026-11-15T12:00:00Z', '2026-12-02T12:00:00Z', '2027-06-01T12:00:00Z'].map(
      (iso) => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date(iso));
        const text = badgeText();
        vi.useRealTimers();
        return text;
      }
    );
    expect(new Set(texts).size).toBe(1);
  });

  it('names the current limits year and predicts no announcement date', async () => {
    const { getRetirementLimitsState } = await import(MODULE);
    const text = badgeText();
    expect(text).toContain(`${getRetirementLimitsState().irs.current.year} figures`);
    expect(text).not.toMatch(/typically|Nov 20\d\d|October or November/);
  });
});

describe('K31/K4: retirement-limits data module holds published values with sources and nulls for the unpublished year', () => {
  it('2027 Social Security figures carry the values read from the Federal Register notice, their publication date and source URLs', async () => {
    const { ssa } = (await import(MODULE)).getRetirementLimitsState();
    expect(ssa.current).toMatchObject({ year: 2027, status: 'published' });
    expect(ssa.current.data).toMatchObject({ colaPercent: 3.6, taxableWageBase: 192300, publishedOn: '2026-10-26' });
    expect(ssa.current.data.colaSourceUrl).toMatch(/^https:[/][/]www[.]federalregister[.]gov[/]/);
    expect(ssa.current.data.wageBaseSourceUrl).toMatch(/^https:[/][/]www[.]federalregister[.]gov[/]/);
  });

  it('2027 IRS announcement is recorded with notice number, release number, date and source URL', async () => {
    const { irs } = (await import(MODULE)).getRetirementLimitsState();
    expect(irs.current).toMatchObject({ year: 2027, status: 'published' });
    expect(irs.current.data).toMatchObject({
      noticeNumber: 'Notice 2026-66',
      pressRelease: 'IR-2026-136',
      announcedOn: '2026-11-12',
    });
    expect(irs.current.data.sourceUrl).toMatch(/^https:\/\/www\.irs\.gov\//);
  });

  it('2028 is unpublished for both agencies: null data, no estimate', async () => {
    const { ssa, irs } = (await import(MODULE)).getRetirementLimitsState();
    for (const agency of [ssa, irs]) {
      expect(agency.next).toEqual({ year: 2028, status: 'unpublished', data: null });
    }
  });

  it('state does not move with the clock', async () => {
    const { getRetirementLimitsState } = await import(MODULE);
    const before = JSON.stringify(getRetirementLimitsState());
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2027-01-15T00:00:00Z'));
    expect(JSON.stringify(getRetirementLimitsState())).toBe(before);
  });
});

describe('K31: the year, limits and Social Security figures on /fire-guide come from the module', { timeout: 60_000 }, () => {
  it('real module: prints the published 2027 figures and links their notice', async () => {
    const { ssa } = (await import(MODULE)).getRetirementLimitsState();
    const { html, text } = await guidePage();
    expect(text).toContain('For 2027, benefits rise 3.6% and the 12.4% payroll tax, split between worker and employer, stops at $192,300 of earnings.');
    expect(text).toContain('How much can you save in tax-advantaged accounts in 2027?');
    expect(html).toContain(`href="${ssa.current.data.colaSourceUrl}"`);
    expect(text).not.toMatch(/\b(null|undefined|NaN)\b/);
  });

  it('a different published year changes every one of them', async () => {
    const actual = await vi.importActual<typeof import('@/lib/data/retirement-limits')>(MODULE);
    const { ssa, irs } = actual.getRetirementLimitsState();
    const next = { year: 2031, status: 'unpublished' as const, data: null };
    const synthetic = {
      ssa: {
        current: { ...ssa.current, year: 2030, data: { ...ssa.current.data, colaPercent: 9.9, taxableWageBase: 999_999, colaSourceUrl: 'https://www.ssa.gov/test-cola' } },
        next,
      },
      irs: {
        current: { ...irs.current, year: 2030, data: { ...irs.current.data, deferralLimit: 99_100, iraLimit: 9_910, catchUp50: 9_920, superCatchUp6063: 19_930, iraCatchUp50: 1_940 } },
        next,
      },
    };
    vi.resetModules();
    vi.doMock(MODULE, async () => ({ ...actual, getRetirementLimitsState: () => synthetic }));
    const { html, text } = await guidePage();
    for (const shown of ['For 2030, benefits rise 9.9%', '$999,999 of earnings', 'accounts in 2030?', '$99,100', '$9,910', '$9,920 from 50, or $19,930 at 60 to 63', '$1,940 from 50']) {
      expect(text, shown).toContain(shown);
    }
    for (const old of ['3.6%', '$192,300', '$25,500', '$7,500', '$8,500', '$11,750', '$1,100']) expect(text, old).not.toContain(old);
    expect(html).toContain('href="https://www.ssa.gov/test-cola"');
  });
});

describe('K31: source guards', () => {
  it('season-badge.tsx reads no clock and takes no `now` prop', () => {
    const src = stripComments(read('src/components/common/season-badge.tsx'));
    expect(src).not.toMatch(/new Date\(|Date\.now\(|getMonth\(|getFullYear\(|\bnow\b/);
    expect(src).toContain('getRetirementLimitsState');
  });

  it('fire-guide/sections.tsx holds no literal COLA percentage, wage base or contribution limit', () => {
    const src = stripComments(read('src/app/(main)/fire-guide/sections.tsx'));
    expect(src).not.toMatch(/3\.6|192,?300|25,?500|11,?750/);
    expect(src).toContain('getRetirementLimitsState');
  });

  it('the module holds no clock either', () => {
    const src = stripComments(read('src/lib/data/retirement-limits.ts'));
    expect(src).not.toMatch(/new Date\(\)|Date\.now\(|getFullYear\(/);
  });
});
