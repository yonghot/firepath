import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CORE_FIGURES } from '@/lib/figures';
import raw from '@/lib/data/swr-backtest.json';
import { PAGE_LOADERS, preloadPages, renderPage } from './helpers/render-pages';

vi.mock('next/font/google', () => ({ Inter: () => ({ variable: 'font-sans', className: 'font-sans' }) }));

type SuccessRow = { variant: string; kind: string; horizonYears: number; stocksPct: number; ratePct?: number; successes?: number; windows: number };
const ROOT = join(__dirname, '..', '..');

const decode = (s: string) =>
  s
    .replace(/&#x27;|&apos;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');

const visibleText = (html: string) =>
  decode(
    html
      .replace(/<script[\s\S]*?<\/script>/g, ' ')
      .replace(/<style[\s\S]*?<\/style>/g, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' '),
  );

function listItems(html: string): string[] {
  // A list item or a paragraph: the answer block prints each cited figure as its own paragraph.
  return [...html.matchAll(/<(li|p)\b[^>]*>([\s\S]*?)<\/\1>/g)].map((m) => visibleText(m[2]).trim());
}

await preloadPages();

describe('K4: headline assumptions say what the cited sources support', () => {
  const paths = Object.keys(PAGE_LOADERS);

  for (const path of paths) {
    it(`${path}: no "peer-reviewed" claim and no unsupported 5.7% figure`, async () => {
      const text = visibleText(await renderPage(path));
      expect(text).not.toMatch(/peer-reviewed/i);
      expect(text).not.toContain('5.7%');
    });
  }

  for (const path of ['/', '/fire-types']) {
    it(`${path}: the 7% default is labelled as an adjustable FIREPath assumption set below long-run returns`, async () => {
      const items = listItems(await renderPage(path)).filter((t) => /^7% default/.test(t));
      expect(items.length).toBe(1);
      expect(items[0]).toMatch(/assumption/i);
      expect(items[0]).toMatch(/adjust/i);
      expect(items[0]).toMatch(/below long-run U\.S\. stock returns/);
      expect(items[0]).toContain('NYU Stern');
    });
  }

  it('/methodology presents the NYU Stern source as context, not as the origin of the 7%', async () => {
    const text = visibleText(await renderPage('/methodology'));
    expect(text).not.toMatch(/basis for the 7%/);
    expect(text).not.toMatch(/corroborates nominal return/);
    expect(text).toMatch(/7% nominal return default is a FIREPath assumption set below/);
  });

  it('/fire-guide and /methodology back the 4% default with the backtest, and quote no outside withdrawal-rate estimate', async () => {
    const lasted = (years: number) => {
      const cell = (raw.rows as unknown as SuccessRow[]).find((r) => r.variant === 'monthly_1871-2026' && r.kind === 'success' && r.horizonYears === years && r.stocksPct === 75 && r.ratePct === 4)!;
      return `${((cell.successes! / cell.windows) * 100).toFixed(2)}%`;
    };
    const guide = visibleText(await renderPage('/fire-guide'));
    const methodology = visibleText(await renderPage('/methodology'));
    expect(guide).toContain(`lasted 30 years from ${lasted(30)} of start months with 75% stocks, 40 years from ${lasted(40)} and 60 years from ${lasted(60)}.`);
    expect(guide).toContain('These are past results before fees and taxes, and they do not predict yours.');
    expect(methodology).toContain(`with 75% stocks, 4% lasted 30 years from ${lasted(30)} of start months and 60 years from ${lasted(60)}.`);
    for (const text of [guide, methodology]) expect(text).not.toMatch(/morningstar|napa net|j\.p\. morgan|nearly 6%/i);
  });

  it('/healthcare-bridge names the premiums an HSA can pay before 65 and the guide shows the 2027 limits', async () => {
    const text = visibleText(await renderPage('/healthcare-bridge'));
    expect(text).toContain('Not for an ordinary plan before 65.');
    expect(text).toMatch(/four kinds of coverage\s?: long-term care insurance, COBRA, a plan held while you receive unemployment benefits, and Medicare or other health coverage from age 65 \(not Medigap\)/);
    expect(text).not.toMatch(/HSAs?\b[^.]{0,40}can offset premium|Savings Accounts can offset/);
    expect(text).toMatch(/2027 limit\s? is \$4,500 if the plan covers one person or \$9,000 if it covers a family, plus \$1,000 from age 55/);
  });

  it('/about calls the defaults adjustable starting points and does not claim a source basis', async () => {
    const text = visibleText(await renderPage('/about'));
    expect(text).toMatch(/adjustable starting points. The source checks on record/);
    expect(text).not.toMatch(/publicly cited sources/);
  });

  it('the home explainer compounds at the real return, matching the engine and the methodology', async () => {
    const sentence = visibleText(await renderPage('/')).match(/Starting from the default net worth[^.]*\./)?.[0] ?? '';
    expect(sentence).not.toBe('');
    expect(sentence).toMatch(/real \(inflation-adjusted\) return/);
    expect(sentence).not.toMatch(/nominal/);

    const engine = readFileSync(join(ROOT, 'src/lib/engine/fire-calculator.ts'), 'utf8');
    expect(engine).toMatch(/netWorth\s*\*\s*\(1\s*\+\s*realReturn\)\s*\+\s*annualSavings/);
    expect(visibleText(await renderPage('/methodology'))).toMatch(/grow the balance by the real return/);
  });

  it('the expected-return figure metadata no longer claims an unverified corroboration', () => {
    const note = CORE_FIGURES.expectedReturn.note;
    expect(note).toMatch(/assumption/i);
    expect(note).not.toMatch(/corroborated/i);
  });

  it('docs/source-checks.md records URL, retrieval date and value for the sources the headline text cites', () => {
    const doc = readFileSync(join(ROOT, 'docs/source-checks.md'), 'utf8');
    expect(doc).toContain('https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/histretSP.html');
    expect(doc).toMatch(/\| nyu-histretsp \|[^\n]*\| 20\d\d-\d\d-\d\d \|/);
    expect(doc).toMatch(/\| irs-p969-premiums \|[^\n]*\| 20\d\d-\d\d-\d\d \|/);
    expect(doc).not.toMatch(/morningstar|napa-net|jpmorgan/i);
  });
});

describe('the "set below long-run returns" wording is true against the ledger', () => {
  it('7% is below the derived NYU Stern long-run nominal return', async () => {
    const { ledgerNumber } = await import('@/lib/data/source-ledger');
    const { CORE_FIGURES } = await import('@/lib/figures');
    expect(CORE_FIGURES.expectedReturn.value * 100).toBeLessThan(ledgerNumber('nyu-histretsp'));
  });
});
