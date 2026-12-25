import { describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SuccessTable, SafemaxTable } from '@/app/(main)/safe-withdrawal-rate-backtest/tables';
import {
  MAIN_VARIANT,
  SWR_BACKTEST,
  allocationsOf,
  backtestAnswer,
  backtestDescription,
  backtestLead,
  backtestTitle,
  horizonsOf,
  int,
  pct2,
  ratesOf,
  safemaxCell,
  startRange,
  successCell,
} from '@/lib/data/swr-backtest';
import { validateTitle, titleLeadPhrase } from '@/lib/seo';
import { getPageLastModified } from '@/lib/content-pages';
import { FIXTURE_ALLOCATIONS, FIXTURE_HORIZONS, FIXTURE_RATES, fixtureDataset, inWords, independentCell, syntheticRows } from './helpers/swr-fixture';
import { preloadPages, renderPage } from './helpers/render-pages';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

await preloadPages(['/safe-withdrawal-rate-backtest']);

function tableCells(html: string, id: string): string[][] {
  const m = html.match(new RegExp(`<table[^>]*data-table="${id}"[^>]*>([\\s\\S]*?)</table>`));
  if (!m) throw new Error(`table ${id} missing`);
  const body = m[1].split(/<tbody[^>]*>/)[1];
  return [...body.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map((tr) =>
    [...tr[1].matchAll(/<(?:td|th)[^>]*>([\s\S]*?)<\/(?:td|th)>/g)].map((c) =>
      c[1]
        .replace(/ <span class="block /g, '|$&')
        .replace(/<[^>]+>/g, '')
        .replace(/&amp;/g, '&')
        .replace(/\| /g, '|'),
    ),
  );
}

/** Every start date that worked reads "100%", so a share just below it is not mistaken for all of them. */
const shareText = (successes: number, windows: number) => (successes === windows ? '100%' : pct2(+((100 * successes) / windows).toFixed(2)));

describe('K37: rendered tables equal an independent recomputation over a fixture series', () => {
  const rows = syntheticRows(240);
  const fixture = fixtureDataset(rows);

  it('engine-built fixture cells equal the closed-form recomputation', () => {
    for (const h of FIXTURE_HORIZONS)
      for (const a of FIXTURE_ALLOCATIONS) {
        const ind = independentCell(rows, h, a, FIXTURE_RATES);
        const sm = safemaxCell(fixture, MAIN_VARIANT, h, a);
        expect(sm.windows, `${h}/${a}`).toBe(ind.windows);
        expect(sm.safemaxPct, `${h}/${a}`).toBe(ind.safemaxPct);
        const [y, mo] = sm.worstStart.split('-').map(Number);
        expect(rows.findIndex((r) => r.y === y && r.m === mo), `${h}/${a}`).toBe(ind.worstStart);
        FIXTURE_RATES.forEach((r, i) => expect(successCell(fixture, MAIN_VARIANT, h, a, r).successes, `${h}/${a}/${r}`).toBe(ind.bySuccess[i]));
      }
    const spread = FIXTURE_HORIZONS.flatMap((h) => FIXTURE_ALLOCATIONS.flatMap((a) => FIXTURE_RATES.map((r) => successCell(fixture, MAIN_VARIANT, h, a, r).successPct)));
    expect(new Set(spread).size).toBeGreaterThan(5);
  });

  it('the success and highest-rate tables print exactly the recomputed values', () => {
    for (const h of FIXTURE_HORIZONS) {
      const html = renderToStaticMarkup(createElement(SuccessTable, { data: fixture, horizon: h }));
      const cells = tableCells(html, `success-${h}`);
      expect(cells).toHaveLength(FIXTURE_RATES.length);
      FIXTURE_RATES.forEach((r, ri) => {
        expect(cells[ri][0]).toBe(pct2(r));
        FIXTURE_ALLOCATIONS.forEach((a, ai) => {
          const ind = independentCell(rows, h, a, [r]);
          expect(cells[ri][ai + 1], `${h}/${a}/${r}`).toBe(shareText(ind.bySuccess[0], ind.windows));
          expect(html).toContain(`Share of the ${int(ind.windows)} start months from which the money lasted.`);
        });
      });
    }
    const html = renderToStaticMarkup(createElement(SafemaxTable, { data: fixture }));
    const cells = tableCells(html, 'safemax');
    FIXTURE_HORIZONS.forEach((h, hi) =>
      FIXTURE_ALLOCATIONS.forEach((a, ai) => {
        const ind = independentCell(rows, h, a, []);
        const worst = rows[ind.worstStart];
        const label = inWords(`${worst.y}-${worst.m}`);
        expect(cells[hi][ai + 1], `${h}/${a}`).toBe(`${pct2(ind.safemaxPct)}|worst start ${label}`);
      }),
    );
  });

  it('a mutated cell no longer matches the recomputation', () => {
    const [h, a, row] = [FIXTURE_HORIZONS[0], FIXTURE_ALLOCATIONS[0], FIXTURE_RATES.length - 1];
    const ind = independentCell(rows, h, a, [FIXTURE_RATES[row]]);
    expect(ind.bySuccess[0]).toBeLessThan(ind.windows);
    const shown = (data: typeof fixture) => tableCells(renderToStaticMarkup(createElement(SuccessTable, { data, horizon: h })), `success-${h}`)[row][1];
    expect(shown(fixture)).toBe(shareText(ind.bySuccess[0], ind.windows));
    const mutated = structuredClone(fixture);
    successCell(mutated, MAIN_VARIANT, h, a, FIXTURE_RATES[row]).successPct += 0.01;
    expect(shown(mutated)).not.toBe(shareText(ind.bySuccess[0], ind.windows));
  });
});

describe('the rendered page prints the committed dataset', () => {
  it('every success, sample and highest-rate cell equals the JSON value', async () => {
    const html = await renderPage('/safe-withdrawal-rate-backtest');
    for (const h of horizonsOf(SWR_BACKTEST)) {
      const cells = tableCells(html, `success-${h}`);
      ratesOf(SWR_BACKTEST).forEach((r, ri) =>
        allocationsOf(SWR_BACKTEST).forEach((a, ai) => {
          const c = successCell(SWR_BACKTEST, MAIN_VARIANT, h, a, r);
          expect(cells[ri][ai + 1]).toBe(shareText(c.successes, c.windows));
        }),
      );
      const sample = tableCells(html, 'sample')[horizonsOf(SWR_BACKTEST).indexOf(h)];
      const range = startRange(SWR_BACKTEST, MAIN_VARIANT, h);
      expect(sample.slice(2, 4)).toEqual([inWords(range.first), inWords(range.last)]);
    }
    const safemax = tableCells(html, 'safemax');
    horizonsOf(SWR_BACKTEST).forEach((h, hi) =>
      allocationsOf(SWR_BACKTEST).forEach((a, ai) => {
        const c = safemaxCell(SWR_BACKTEST, MAIN_VARIANT, h, a);
        expect(safemax[hi][ai + 1]).toBe(`${pct2(c.safemaxPct)}|worst start ${inWords(c.worstStart)}`);
      }),
    );
  });

  it('title, description, lead sentence and JSON-LD derive from the dataset; title meets the length and H1 contract', async () => {
    const html = await renderPage('/safe-withdrawal-rate-backtest');
    expect(validateTitle(backtestTitle()).lengthOk).toBe(true);
    expect(titleLeadPhrase(backtestTitle())).toBe('Safe Withdrawal Rate Backtest');
    expect(html).toMatch(/<h1[^>]*>How safe is a 4% withdrawal rate\?<\/h1>/);
    const { answer, count } = backtestAnswer();
    expect(answer).toBe('In past U.S. data, spending 4% of your starting savings a year, adjusted for inflation, lasted 30 years about 96 times in 100.');
    expect(html).toContain(`${answer}</p>`);
    expect(html).toContain(count);
    const raw = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)!.map((s) => s.replace(/<\/?script[^>]*>/g, ''));
    const parsed = raw.map((r) => JSON.parse(r.replace(/\\u003c/g, '<').replace(/\\u003e/g, '>').replace(/\\u0026/g, '&')));
    const dataset = parsed.find((x) => x['@type'] === 'Dataset');
    expect(dataset.description).toBe(backtestLead());
    expect(dataset.dateModified).toBe(getPageLastModified('/safe-withdrawal-rate-backtest'));
    expect(dataset.dateModified >= SWR_BACKTEST.generatedOn).toBe(true);
    expect(dataset.distribution[0].contentUrl).toMatch(/\/swr-backtest\.csv$/);
    const m = backtestLead().match(/(\d[\d,]*) of (\d[\d,]*) .* \(([\d.]+)%\)/)!;
    const c = successCell(SWR_BACKTEST, MAIN_VARIANT, 30, 50, 4);
    expect([m[1], m[2], m[3]]).toEqual([int(c.successes), int(c.windows), c.successPct.toFixed(2)]);
    expect(count).toContain(`That is ${m[1]} of ${m[2]} start months from February 1871 to October 1996 (${m[3]}%), with 50% in stocks and 50% in Treasury bonds.`);
    expect(backtestDescription()).toContain('3.00% to 5.00%');
  });

  it('prints the non-forecast and non-advice notices, the source checksums and no published study figures', async () => {
    const html = await renderPage('/safe-withdrawal-rate-backtest');
    const text = html.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ');
    expect(text).toMatch(/not a forecast and not a guarantee of future\s+results/);
    expect(text).toMatch(/not personalized advice/);
    for (const s of SWR_BACKTEST.sources) expect(text).toContain(s.sha256);
    expect(text).not.toMatch(/4\.15%/);
    expect(text).toMatch(/Neither study.s success rates or withdrawal rates are reprinted here/);
  });
});

describe('cross-check sentence prints the dataset differences, not a match claim', () => {
  it('prints the recorded maxima and never says matches', async () => {
    const html = await renderPage('/safe-withdrawal-rate-backtest');
    const text = html.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ');
    const c = SWR_BACKTEST.checks as unknown as { tenYearVsFed: { maxAbsDiffPctPoints: number }; bondMonthlyFactorMaxAbsDiffVsShillerColumn: number };
    expect(text).toContain(`the largest difference in the 10-year rate is ${c.tenYearVsFed.maxAbsDiffPctPoints.toFixed(2)} percentage points`);
    expect(text).toContain(`by up to ${(c.bondMonthlyFactorMaxAbsDiffVsShillerColumn * 100).toFixed(1)}% in a single month`);
    expect(text).not.toMatch(/\bmatches (the Fed|BLS|Shiller)/i);
  });
});
