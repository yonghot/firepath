import type { SourceItem } from '@/components/common/sources-references';
import { ledgerRead } from '@/lib/data/source-ledger';

export type SourceNote = readonly [ledgerId: string, label: string, note: string];

export const sourceList = (notes: readonly SourceNote[]): SourceItem[] =>
  notes.map(([ledgerId, label, note], i) => ({ id: i + 1, label, url: ledgerRead(ledgerId).sourceUrl, note }));
