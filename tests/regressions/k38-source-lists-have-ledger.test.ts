import { describe, expect, it } from 'vitest';
import { GUIDE_FACTS, GUIDE_SOURCES } from '@/app/(main)/fire-guide/content';
import { SOURCE_LEDGER, isReadMethod } from '@/lib/data/source-ledger';

const READ_URLS = new Set(SOURCE_LEDGER.filter((r) => isReadMethod(r.method)).map((r) => r.sourceUrl));

describe('K38: every source listed on /fire-guide has a ledger row that was read', () => {
  it('source list', () => {
    expect(GUIDE_SOURCES.length).toBeGreaterThan(5);
    expect(GUIDE_SOURCES.filter((s) => !READ_URLS.has(s.url)).map((s) => s.url)).toEqual([]);
  });

  it('per-fact source links', () => {
    const urls = (GUIDE_FACTS as { sourceUrl?: string }[]).map((f) => f.sourceUrl).filter((u): u is string => Boolean(u));
    expect(urls.length).toBeGreaterThan(3);
    expect(urls.filter((u) => !READ_URLS.has(u))).toEqual([]);
  });

  it('positive control: the IRS notice PDF that was listed without a row is not a read ledger URL', () => {
    expect(READ_URLS.has('https://www.irs.gov/pub/irs-drop/n-26-66.pdf')).toBe(false);
  });
});
