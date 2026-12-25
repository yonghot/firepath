import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DEPLOY_DAY } from '@/lib/data/deploy-day';
import {
  PRIMARY_PUBLISHER_HOSTS,
  SOURCE_LEDGER,
  cagrPercent,
  isReadMethod,
  ledgerNumber,
  ledgerRead,
  ledgerRow,
  renderLedgerMarkdown,
  type LedgerRow,
} from '@/lib/data/source-ledger';

const ROOT = join(__dirname, '..', '..');
const BUILD_DAY = DEPLOY_DAY;

function ledgerProblems(rows: readonly LedgerRow[]): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const row of rows) {
    const where = row.id || '(no id)';
    if (!row.id) problems.push(`${where}: id`);
    if (seen.has(row.id)) problems.push(`${where}: duplicate id`);
    seen.add(row.id);
    for (const key of ['claim', 'unit', 'sourceUrl', 'retrievedOn', 'method', 'valueRead'] as const) {
      if (typeof row[key] !== 'string' || row[key].trim() === '') problems.push(`${where}: ${key} empty`);
    }
    if (row.value === '' || row.value === undefined || row.value === null) problems.push(`${where}: value empty`);
    if (typeof row.value === 'number' && !Number.isFinite(row.value)) problems.push(`${where}: value not finite`);
    if (row.sourceUrl && !/^https:\/\//.test(row.sourceUrl)) problems.push(`${where}: sourceUrl not https`);
    if (row.retrievedOn && (!/^\d{4}-\d{2}-\d{2}$/.test(row.retrievedOn) || row.retrievedOn > BUILD_DAY)) {
      problems.push(`${where}: retrievedOn`);
    }
    if (isReadMethod(row.method) && row.sourceUrl) {
      let host = '';
      try {
        host = new URL(row.sourceUrl).hostname.replace(/^www\./, '');
      } catch {
        problems.push(`${where}: sourceUrl unparsable`);
      }
      if (!PRIMARY_PUBLISHER_HOSTS.some((h) => host === h || host.endsWith(`.${h}`))) {
        problems.push(`${where}: host ${host} not a primary publisher`);
      }
    }
  }
  return problems;
}

describe('K38: every ledger row carries URL, retrieval date, method and value read', () => {
  it('the real ledger has no problems', () => {
    expect(ledgerProblems(SOURCE_LEDGER)).toEqual([]);
  });

  it('a blanked field, a non-https URL, a future date or a secondary host each fail the gate', () => {
    const base = ledgerRow('irs-2026-ira-limit');
    expect(ledgerProblems([{ ...base, valueRead: '' }])).toContain('irs-2026-ira-limit: valueRead empty');
    expect(ledgerProblems([{ ...base, sourceUrl: '' }])).toContain('irs-2026-ira-limit: sourceUrl empty');
    expect(ledgerProblems([{ ...base, sourceUrl: 'http://www.irs.gov/x' }])).toContain('irs-2026-ira-limit: sourceUrl not https');
    expect(ledgerProblems([{ ...base, retrievedOn: '2027-01-01' }])).toContain('irs-2026-ira-limit: retrievedOn');
    expect(ledgerProblems([{ ...base, retrievedOn: '' }])).toContain('irs-2026-ira-limit: retrievedOn empty');
    expect(ledgerProblems([{ ...base, sourceUrl: 'https://en.wikipedia.org/wiki/Trinity_study' }])).toContain(
      'irs-2026-ira-limit: host en.wikipedia.org not a primary publisher',
    );
    expect(ledgerProblems([{ ...base, value: NaN }])).toContain('irs-2026-ira-limit: value not finite');
  });

  it('rows that were not read cannot feed a printed value', () => {
    const notRead = SOURCE_LEDGER.filter((r) => !isReadMethod(r.method));
    expect(notRead.map((r) => r.id)).toEqual(['aaii-1998-table-1']);
    for (const row of notRead) expect(() => ledgerRead(row.id), row.id).toThrow(/cannot feed/);
  });

  it('derived rows recompute from their endpoint rows', () => {
    const cagr = cagrPercent(ledgerNumber('fred-cpiaucns-1913-01'), ledgerNumber('fred-cpiaucns-2026-01'), 113);
    expect(Math.round(cagr * 100) / 100).toBe(ledgerNumber('fred-cpiaucns-cagr-1913-2026'));
    expect(ledgerNumber('usc-26-3101-oasdi-employee-rate') + ledgerNumber('usc-26-3111-oasdi-employer-rate')).toBe(
      ledgerNumber('oasdi-combined-rate'),
    );
    const nyu = (1157598.95 / 100) ** (1 / 98) - 1;
    expect(Math.round(nyu * 10000) / 100).toBe(ledgerNumber('nyu-histretsp'));
  });

  it('docs/source-checks.md is the generated rendering of the ledger', () => {
    expect(readFileSync(join(ROOT, 'docs/source-checks.md'), 'utf8').replace(/\r\n/g, '\n')).toBe(renderLedgerMarkdown());
  });
});
