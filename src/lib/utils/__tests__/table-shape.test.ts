import { createElement } from 'react';
import { describe, expect, it } from 'vitest';
import { cellText, tableShape } from '@/lib/utils/table-shape';

const TwoLines = ({ value }: { value: string; note: string }) => createElement('span', null, value);

describe('cellText', () => {
  it('reads strings, numbers, lists and nested elements', () => {
    expect(cellText('$40,000')).toBe('$40,000');
    expect(cellText(65)).toBe('65');
    expect(cellText(['age ', 65])).toBe('age 65');
    expect(cellText(createElement('a', { href: '/' }, createElement('strong', null, 'Regular')))).toBe('Regular');
    expect(cellText(null)).toBe('');
  });

  it('counts a two-line cell by its first line', () => {
    expect(cellText(createElement(TwoLines, { value: '$1,000,000', note: 'a long note under the figure' }))).toBe('$1,000,000');
  });
});

describe('tableShape', () => {
  it('marks a column as numbers only when every filled cell is one, never the first column', () => {
    const { numeric } = tableShape(
      ['Age', 'Amount', 'Rate', 'Type'],
      [
        ['30', '$600,000', '3.5%', 'Lean'],
        ['40', '—', '4%', 'Regular'],
      ],
    );
    expect(numeric).toEqual([false, true, true, false]);
  });

  it('reads ranges, amounts a month and years as numbers, and a column with words as text', () => {
    const { numeric } = tableShape(
      ['Item', 'Range', 'Cost', 'Note'],
      [['a', '$400 to $600', '$1,200 a month', '30 years or more']],
    );
    expect(numeric).toEqual([false, true, true, false]);
  });

  it('a column with no number at all is not a number column', () => {
    expect(tableShape(['Type', 'Age'], [['Lean', '—']]).numeric).toEqual([false, false]);
  });

  it('keeps a short table as a table on a phone', () => {
    expect(tableShape(['Type', 'Age', 'Needed'], [['Regular', '54', '$1,000,000']]).stack).toBe(false);
    expect(tableShape(['Age', 'A', 'B', 'C'], [['30', '1', '2', '3']]).stack).toBe(false);
  });

  it('shows one block per row when more than three columns do not fit a phone', () => {
    const headers = ['Withdrawal rate', 'Lean target', 'Regular target', 'Fat target'];
    expect(tableShape(headers, [['4%', '$600,000', '$1,000,000', '$1,500,000']]).stack).toBe(true);
  });

  it('never stacks three columns or fewer, however long the words', () => {
    expect(tableShape(['A very long first header', 'Another very long header', 'And one more'], [['x', 'y', 'z']]).stack).toBe(false);
  });
});
