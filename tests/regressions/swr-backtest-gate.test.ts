import { describe, expect, it } from 'vitest';
import {
  MAIN_VARIANT,
  SAME_WINDOW_VARIANTS,
  SWR_BACKTEST,
  allocationsOf,
  backtestFacts,
  horizonsOf,
  ratesOf,
  variantRows,
} from '@/lib/data/swr-backtest';
import { PRIMARY_PUBLISHER_HOSTS, ledgerRead } from '@/lib/data/source-ledger';
import { passesInformationGainGate, getPageLastModified, ALL_CONTENT_PAGES } from '@/lib/content-pages';

const data = SWR_BACKTEST;

describe('swr backtest dataset gate', () => {
  it('the main grid is complete: horizon x stock share x withdrawal rate', () => {
    const h = horizonsOf(data);
    const a = allocationsOf(data);
    const r = ratesOf(data);
    expect(h).toEqual([30, 40, 50, 60]);
    expect(a).toEqual([100, 75, 50, 25]);
    expect(r[0]).toBe(3);
    expect(r[r.length - 1]).toBe(5);
    expect(r).toHaveLength(9);
    const cells = variantRows(MAIN_VARIANT, 'success', data);
    expect(cells).toHaveLength(h.length * a.length * r.length);
    for (const hh of h) for (const aa of a) for (const rr of r) {
      expect(cells.filter((c) => c.horizonYears === hh && c.stocksPct === aa && c.ratePct === rr), `${hh}/${aa}/${rr}`).toHaveLength(1);
    }
    expect(variantRows(MAIN_VARIANT, 'safemax', data)).toHaveLength(h.length * a.length);
  });

  it('every cell is finite, in range and self-consistent', () => {
    for (const row of data.rows) {
      expect(data.variants.some((v) => v.id === row.variant), row.variant).toBe(true);
      expect(row.windows).toBeGreaterThan(0);
      if (row.kind === 'success') {
        expect(Number.isFinite(row.successPct)).toBe(true);
        expect(row.successPct).toBeGreaterThanOrEqual(0);
        expect(row.successPct).toBeLessThanOrEqual(100);
        expect(row.successes).toBeLessThanOrEqual(row.windows);
        expect(row.successPct).toBe(+((100 * row.successes) / row.windows).toFixed(2));
      } else {
        expect(Number.isFinite(row.safemaxPct)).toBe(true);
        expect(row.safemaxPct).toBeGreaterThan(0);
        expect(row.safemaxPct).toBeLessThanOrEqual(row.safemaxExactPct);
        expect(row.safemaxExactPct - row.safemaxPct).toBeLessThan(0.01);
        expect(row.nonOverlappingWindows).toBeGreaterThan(0);
        expect(row.worstStart).toMatch(/^\d{4}(-\d{2})?$/);
      }
    }
  });

  it('success rates never rise with the withdrawal rate and the highest rate with no failure lies where success starts to fall', () => {
    for (const h of horizonsOf(data)) for (const a of allocationsOf(data)) {
      const cells = variantRows(MAIN_VARIANT, 'success', data).filter((c) => c.horizonYears === h && c.stocksPct === a).sort((x, y) => x.ratePct - y.ratePct);
      for (let i = 1; i < cells.length; i++) expect(cells[i].successPct).toBeLessThanOrEqual(cells[i - 1].successPct);
      const safemax = variantRows(MAIN_VARIANT, 'safemax', data).find((c) => c.horizonYears === h && c.stocksPct === a)!;
      for (const c of cells) {
        if (c.ratePct <= safemax.safemaxPct) expect(c.successPct, `${h}/${a}/${c.ratePct}`).toBe(100);
        if (c.ratePct > safemax.safemaxExactPct) expect(c.successPct, `${h}/${a}/${c.ratePct}`).toBeLessThan(100);
      }
    }
  });

  it('window counts follow from the span: months of returns minus horizon months plus one', () => {
    const v = data.variants.find((x) => x.id === MAIN_VARIANT)!;
    const returnMonths = data.span.dataMonths - 1;
    expect(v.firstReturn).toBe('1871-02');
    for (const row of variantRows(MAIN_VARIANT, 'safemax', data)) {
      expect(row.windows).toBe(returnMonths - row.horizonYears * 12 + 1);
      expect(row.nonOverlappingWindows).toBe(Math.floor(returnMonths / (row.horizonYears * 12)));
    }
  });

  it('every source row exists in the K38 ledger with the same URL, date and checksum, on a primary host', () => {
    expect(data.sources.map((s) => s.id).sort()).toEqual(['fred-cpiaucns-crosscheck', 'fred-gs10-crosscheck', 'shiller-ie-data']);
    for (const s of data.sources) {
      const row = ledgerRead(s.id);
      expect(row.sourceUrl).toBe(s.url);
      expect(row.retrievedOn).toBe(s.retrievedOn);
      expect(row.value).toBe(s.sha256);
      expect(s.sha256).toMatch(/^[0-9a-f]{64}$/);
      expect(s.retrievedOn <= data.generatedOn).toBe(true);
      const host = new URL(s.url).hostname.replace(/^www\./, '');
      expect(PRIMARY_PUBLISHER_HOSTS.some((h) => host === h || host.endsWith(`.${h}`)), host).toBe(true);
    }
    expect(ledgerRead('shiller-redistribution-terms').value).toBe('not stated');
  });

  it('the cleaned monthly series is not committed (redistribution terms unconfirmed)', () => {
    const text = JSON.stringify(data);
    expect(text).not.toMatch(/"(price|dividend|cpi|gs10)"/);
    expect(data.rows.every((r) => ['success', 'safemax'].includes(r.kind))).toBe(true);
  });

  it('the registry entry is indexable, dated by the dataset and its facts come from the dataset', () => {
    const page = ALL_CONTENT_PAGES.find((p) => p.canonicalPath === '/safe-withdrawal-rate-backtest')!;
    expect(page.kind).toBe('spoke');
    expect(passesInformationGainGate(page)).toBe(true);
    expect(page.differentiatingFacts).toEqual(backtestFacts());
    expect(getPageLastModified('/safe-withdrawal-rate-backtest')).toBe(data.generatedOn);
  });

  it('same-window variants carry the expected windows', () => {
    for (const id of SAME_WINDOW_VARIANTS) {
      const rows = variantRows(id, 'safemax', data);
      expect(rows.length).toBeGreaterThan(0);
      const perYears = id.startsWith('annual') ? 1 : 12;
      const lastYear = Number(id.slice(-4));
      const periods = (lastYear - 1926 + 1) * perYears;
      for (const r of rows) expect(r.windows, id).toBe(periods - r.horizonYears * perYears + 1);
    }
  });
});
