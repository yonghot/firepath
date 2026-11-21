import { SOURCE_LEDGER, isReadMethod, type LedgerMethod, type LedgerRow } from '@/lib/data/source-ledger';

export interface SourceLogRow {
  id: string;
  date: string;
  claim: string;
  url: string;
  method: string;
  valueRead: string;
}

const METHOD_LABELS: Record<LedgerMethod, string> = {
  'read-html': 'read (HTML)',
  'read-pdf': 'read (PDF)',
  'read-text': 'read (text)',
  'read-csv': 'read (CSV)',
  'read-xls': 'read (XLS)',
  'http-status-only': 'HTTP status only, value not read',
  'not-read': 'not read',
};

export function methodLabel(method: LedgerMethod): string {
  return METHOD_LABELS[method];
}

export function sourceLogRows(rows: readonly LedgerRow[] = SOURCE_LEDGER): SourceLogRow[] {
  return rows
    .map((row, index) => ({ row, index }))
    .sort((a, b) => (a.row.retrievedOn === b.row.retrievedOn ? a.index - b.index : a.row.retrievedOn < b.row.retrievedOn ? 1 : -1))
    .map(({ row }) => ({
      id: row.id,
      date: row.retrievedOn,
      claim: row.claim,
      url: row.sourceUrl,
      method: methodLabel(row.method),
      valueRead: isReadMethod(row.method) ? row.valueRead : `Not read. ${row.valueRead}`,
    }));
}
