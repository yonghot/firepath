import { isValidElement, type ReactNode } from 'react';

interface CellProps {
  children?: ReactNode;
  value?: ReactNode;
}

/** The first line of a cell: a TwoLines cell counts by its value. */
export function cellText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(cellText).join('');
  if (!isValidElement<CellProps>(node)) return '';
  return cellText(node.props.value ?? node.props.children);
}

const NUMBER = /^[~<>≤≥+−–-]?\s?\$?\d[\d,.]*\s?(%|x|K|M|years?|months?|days?)?(\s?(to|–|-)\s?\$?\d[\d,.]*\s?(%|x|K|M|years?)?)?(\/mo|\/yr| a (month|year))?$/;
const NONE = /^(|-|—|–|n\/a|none|not reached)$/i;
const PHONE_CHARACTERS = 36;

const longestWord = (text: string) => Math.max(0, ...text.split(/\s+/).map((word) => word.length));

/** Which columns hold numbers, and whether a phone has to show one block per row. */
export function tableShape(headers: string[], rows: ReactNode[][]): { stack: boolean; numeric: boolean[] } {
  const text = rows.map((row) => row.map((cell) => cellText(cell).trim()));
  const numeric = headers.map((_, c) => c > 0 && text.some((row) => NUMBER.test(row[c])) && text.every((row) => NUMBER.test(row[c]) || NONE.test(row[c])));
  const width = headers.reduce((sum, header, c) => {
    const cells = text.map((row) => (numeric[c] ? row[c].length : Math.min(row[c].length, Math.max(12, longestWord(row[c])))));
    return sum + Math.max(longestWord(header), ...cells);
  }, 0);
  return { stack: headers.length > 3 && width > PHONE_CHARACTERS, numeric };
}
