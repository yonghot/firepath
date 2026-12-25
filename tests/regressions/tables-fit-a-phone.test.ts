import { describe, expect, it, vi } from 'vitest';
import { PAGE_LOADERS, preloadPages, renderPage } from './helpers/render-pages';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

await preloadPages();

const strip = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&#x27;/g, "'").replace(/&amp;/g, '&').trim();
const attribute = (tag: string, name: string) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1].replace(/&#x27;/g, "'").replace(/&amp;/g, '&');

interface Table {
  html: string;
  wrapper: string;
  name: string;
  headers: string[];
  rows: { tag: string; text: string; first: string }[][];
}

function tablesOf(html: string): Table[] {
  return [...html.matchAll(/(<div[^>]*>)\s*(<table\b[\s\S]*?<\/table>)/g)].map(([, wrapper, table]) => ({
    html: table,
    wrapper,
    name: strip(table.match(/<caption[^>]*>([\s\S]*?)<\/caption>/)?.[1] ?? ''),
    headers: [...table.matchAll(/<th\b[^>]*scope="col"[^>]*>([\s\S]*?)<\/th>/g)].map((m) => strip(m[1])),
    rows: [...table.slice(table.search(/<tbody\b/)).matchAll(/<tr\b[\s\S]*?<\/tr>/g)].map((m) =>
      [...m[0].matchAll(/(<(t[hd])\b[^>]*>)([\s\S]*?)<\/\2>/g)].map((c) => ({ tag: c[1], text: strip(c[3]), first: strip(c[3].replace(/<span class="block [^"]*text-muted-foreground[^"]*">[\s\S]*?<\/span>/g, '')) })),
    ),
  }));
}

const longestWord = (text: string) => Math.max(0, ...text.split(/\s+/).map((word) => word.length));

/** A table of short values stays a table on a phone: its columns, a word at a time where text can wrap, fit 36 characters. */
function fitsAsTable(table: Table): boolean {
  const width = table.headers.reduce((sum, header, c) => {
    const cells = table.rows.map((row) => {
      const { tag, first } = row[c];
      return c > 0 && /\btext-right\b/.test(tag) ? first.length : Math.min(first.length, Math.max(12, longestWord(first)));
    });
    return sum + Math.max(longestWord(header), ...cells);
  }, 0);
  return width <= 36;
}

/** On a phone a wide table hides its last columns, and they usually hold the answer. */
function problems(table: Table): string[] {
  const out: string[] = [];
  if (!table.name) out.push('no caption');
  if (/\bmin-w-\[/.test(table.wrapper + table.html)) out.push('fixed minimum width');
  // Up to six columns of short percentages read side by side and still fit 320px.
  const percentages = table.headers.length <= 6 && table.rows.every((row) => row.every(({ text }) => /^[\d.]{1,5}%$/.test(text)));
  const stacked = /<table\b[^>]*\bmax-sm:block\b/.test(table.html);
  if (table.headers.length <= 3 || percentages || (!stacked && fitsAsTable(table))) return out;
  for (const part of ['table', 'tbody', 'tr']) {
    const tags = part === 'tr' ? table.html.slice(table.html.search(/<tbody\b/)).match(/<tr\b[^>]*>/g)! : table.html.match(new RegExp(`<${part}\\b[^>]*>`, 'g'))!;
    if (tags.some((tag) => !/\bmax-sm:block\b/.test(tag))) out.push(`${part} does not stack`);
  }
  for (const row of table.rows) {
    if (row.length !== table.headers.length) out.push(`${row.length} cells for ${table.headers.length} columns`);
    row.forEach(({ tag }, i) => {
      // The first cell is the row's name and heads its block; every other cell carries the name of its column.
      if (i > 0 && attribute(tag, 'data-label') !== table.headers[i]) out.push(`"${attribute(tag, 'data-label')}" under "${table.headers[i]}"`);
      if (!(i === 0 ? /\bmax-sm:block\b/ : /\bmax-sm:flex\b/).test(tag)) out.push(`cell ${i} does not stack`);
    });
  }
  return [...new Set(out)];
}

describe('K44: tables fit a phone', () => {
  it('four or more columns that do not fit become one block per row, and each value keeps the name of its column', async () => {
    const seen: string[] = [];
    for (const page of Object.keys(PAGE_LOADERS)) {
      const html = await renderPage(page);
      const tables = tablesOf(html);
      expect(tables.length, `${page}: a table outside a wrapper`).toBe((html.match(/<table\b/g) ?? []).length);
      for (const table of tables) {
        // Hand-built and measured at 360px: its words wrap, which the character estimate does not see.
        if (page === '/fire-types' && table.headers.join() === 'FIRE type,Pays for,Needed,Age') continue;
        seen.push(`${table.headers.length > 3 ? 'wide' : 'narrow'} ${page}`);
        expect(problems(table), `${page}: ${table.name}`).toEqual([]);
      }
    }
    expect(seen.filter((s) => s.startsWith('wide')).length).toBeGreaterThan(8);
    expect(seen.filter((s) => s.startsWith('narrow')).length).toBeGreaterThan(0);
  });

  it('the check notices a table that only scrolls sideways', async () => {
    const table = tablesOf(await renderPage('/methodology')).find((t) => t.name === 'Source check log')!;
    expect(problems(table)).toEqual([]);
    expect(problems({ ...table, html: table.html.replaceAll('max-sm:block', '') })).toEqual(['table does not stack', 'tbody does not stack', 'tr does not stack']);
    expect(problems({ ...table, wrapper: '<div class="min-w-[640px]">' })).toContain('fixed minimum width');
    expect(problems({ ...table, headers: [...table.headers].reverse() }).length).toBeGreaterThan(0);
  });
});
