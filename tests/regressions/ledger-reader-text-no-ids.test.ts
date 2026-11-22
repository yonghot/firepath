import { describe, expect, it } from 'vitest';
import { SOURCE_LEDGER } from '@/lib/data/source-ledger';

describe('ledger reader text', () => {
  it('valueRead and claim never contain a ledger row id', () => {
    const ids = SOURCE_LEDGER.map((r) => r.id);
    const hits = SOURCE_LEDGER.flatMap((r) =>
      ids.filter((id) => r.valueRead.includes(id) || r.claim.includes(id)).map((id) => `${r.id} -> ${id}`),
    );
    expect(hits).toEqual([]);
  });
});
