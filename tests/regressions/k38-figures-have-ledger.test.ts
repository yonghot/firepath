import { describe, expect, it, vi } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { CORE_FIGURES, SOURCE_CHECKS } from '@/lib/figures';
import { formatDollars, getHsaLimits, getRetirementLimitsState } from '@/lib/data/retirement-limits';
import { SOURCE_LEDGER, isReadMethod, ledgerNumber, ledgerRead, ledgerRow } from '@/lib/data/source-ledger';
import * as guide from '@/app/(main)/fire-guide/content';
import { PAGE_LOADERS, preloadPages, renderPage } from './helpers/render-pages';

vi.mock('next/font/google', () => ({ Inter: () => ({ variable: 'font-sans', className: 'font-sans' }) }));

const SRC = join(__dirname, '..', '..', 'src');

function strings(value: unknown, out: string[] = []): string[] {
  if (typeof value === 'string') out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => strings(v, out));
  else if (value && typeof value === 'object') Object.values(value).forEach((v) => strings(v, out));
  return out;
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return e.name === '__tests__' ? [] : sourceFiles(p);
    return /\.(ts|tsx)$/.test(e.name) ? [p] : [];
  });
}

describe('K38: printed figures resolve to ledger rows that were read', () => {
  it('every CORE_FIGURES ledger id exists and is a read row; figures without ledger ids make no source claim', () => {
    for (const [key, fig] of Object.entries(CORE_FIGURES)) {
      if (fig.ledgerIds) for (const id of fig.ledgerIds) expect(isReadMethod(ledgerRow(id).method), `${key}:${id}`).toBe(true);
      if (!fig.ledgerIds) expect(fig.source, key).toBeNull();
      expect(fig.source ?? '', key).not.toMatch(/wikipedia|usinflationcalculator|ycharts/);
    }
    expect(CORE_FIGURES.safeWithdrawalRate.note).toMatch(/FIREPath assumption/);
    expect(CORE_FIGURES.inflation.note).toMatch(/FIREPath assumption/);
    expect(CORE_FIGURES.monteCarloVolatility.note).toMatch(/FIREPath assumption/);
  });

  it('every SOURCE_CHECKS entry is a read ledger row with the same date', () => {
    for (const [id, check] of Object.entries(SOURCE_CHECKS)) {
      expect(check.date).toBe(ledgerRead(id).retrievedOn);
    }
    expect(Object.keys(SOURCE_CHECKS)).toEqual(expect.arrayContaining(['nyu-histretsp', 'morningstar-finding-swr']));
  });

  it('every number in retirement-limits.ts equals its ledger row', () => {
    const { ssa, irs } = getRetirementLimitsState();
    expect(ssa.current.data.colaPercent).toBe(ledgerNumber('ssa-2027-cola'));
    expect(ssa.current.data.taxableWageBase).toBe(ledgerNumber('ssa-2027-wage-base'));
    expect(irs.current.data.deferralLimit).toBe(ledgerNumber('irs-2027-401k-deferral-limit'));
    expect(irs.current.data.superCatchUp6063).toBe(ledgerNumber('irs-2027-401k-super-catch-up-limit'));
    const hsa = getHsaLimits();
    expect([hsa.selfOnly, hsa.family, hsa.catchUp55]).toEqual([4400, 8750, 1000]);
    expect(ledgerRead('irs-announced-2026').value).toBe(irs.current.data.announcedOn);
    expect(ledgerRead('irs-announced-2025').value).toBe('2025-11-13');
  });

  it('every dollar amount in the /fire-guide content is a ledger value or a named illustrative amount', () => {
    const allowed = new Set<string>(['$40,000', '$1,000,000', '$80,000']);
    for (const row of SOURCE_LEDGER) {
      if (isReadMethod(row.method) && row.unit === 'USD' && typeof row.value === 'number') allowed.add(formatDollars(row.value));
    }
    allowed.add(formatDollars(ledgerNumber('irs-2027-ira-limit') + ledgerNumber('irs-2027-ira-catch-up-limit')));
    const offenders = new Set<string>();
    for (const text of strings(guide)) {
      for (const m of text.matchAll(/\$\d[\d,]*\d/g)) if (!allowed.has(m[0])) offenders.add(m[0]);
    }
    expect([...offenders]).toEqual([]);
  });

  it('the guide prints no Bengen or Trinity result figure and cites no Wikipedia page', () => {
    const joined = strings(guide).join('\n');
    expect(joined).not.toMatch(/almost exactly 4%|~4% never|three Trinity University|back to 1926|50\/50 stock-bond/);
    expect(joined).not.toMatch(/wikipedia\.org/);
  });

  it('UNSOURCED_FIGURES are not imported anywhere and no rendered page prints the optimizer asset classes', async () => {
    const importers = sourceFiles(SRC).filter(
      (f) => !f.endsWith(join('lib', 'figures.ts')) && /UNSOURCED_FIGURES/.test(readFileSync(f, 'utf8')),
    );
    expect(importers).toEqual([]);
    const optimizerImporters = sourceFiles(SRC)
      .filter((f) => /portfolio-optimizer/.test(readFileSync(f, 'utf8')))
      .map((f) => f.slice(SRC.length + 1).replace(/\\/g, '/'))
      .filter((f) => f !== 'lib/engine/portfolio-optimizer.ts' && f !== 'lib/figures.ts');
    for (const f of optimizerImporters) expect(f.startsWith('components/features/portfolio/'), f).toBe(true);
    const panel = readFileSync(join(SRC, 'components/features/portfolio/portfolio-panel.tsx'), 'utf8');
    expect(panel).toMatch(/dynamic\(\s*\(\) => import\('\.\/portfolio-content'\)[\s\S]*ssr: false/);
    await preloadPages();
    for (const path of Object.keys(PAGE_LOADERS)) {
      const html = await renderPage(path);
      expect(html, path).not.toMatch(/Int(&#x27;|')l Stocks|Cash \/ MM/);
    }
  }, 120000);
});
