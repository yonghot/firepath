import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = resolve(__dirname, '..', '..');
const SRC = join(ROOT, 'src');

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === '__tests__' ? [] : walk(full);
    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [full] : [];
  });
}

const isFile = (path: string) => existsSync(path) && statSync(path).isFile();
function locate(from: string, specifier: string): string | null {
  const base = specifier.startsWith('@/') ? join(SRC, specifier.slice(2)) : specifier.startsWith('.') ? resolve(dirname(from), specifier) : null;
  if (!base) return null;
  return [base, `${base}.ts`, `${base}.tsx`, join(base, 'index.ts'), join(base, 'index.tsx')].find(isFile) ?? null;
}

const source = new Map(walk(SRC).map((file) => [file, readFileSync(file, 'utf8')]));
const isClient = (file: string) => /^\s*(\/\/[^\n]*\n|\/\*[\s\S]*?\*\/\s*)*['"]use client['"]/.test(source.get(file)!);
/** Type-only imports leave no code behind. */
const imported = (file: string) =>
  [...source.get(file)!.matchAll(/(?:^|\n)\s*(?:import|export)\s+(?!type\b)(?:[^'";]*?\sfrom\s+)?['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g)]
    .map((m) => locate(file, m[1] ?? m[2]))
    .filter((path): path is string => path !== null && path.length > 0);

/** How each file is reached from a component that runs in the browser. */
function reachable(): Map<string, string[]> {
  const via = new Map<string, string[]>([...source.keys()].filter(isClient).map((file) => [file, [file]]));
  const queue = [...via.keys()];
  for (let file = queue.shift(); file; file = queue.shift()) {
    if (!source.has(file)) continue;
    for (const next of imported(file)) {
      if (via.has(next)) continue;
      via.set(next, [...via.get(file)!, next]);
      queue.push(next);
    }
  }
  return via;
}

describe('data that only the pages print stays out of the browser code', () => {
  const via = reachable();
  const short = (path: string) => relative(SRC, path).replaceAll('\\', '/');

  it('the search follows imports from the calculator', () => {
    const names = [...via.keys()].map(short);
    expect(names).toContain('components/features/calculator/calculator-client.tsx');
    expect(names).toContain('lib/engine/fire-calculator.ts');
  });

  it.each(['lib/data/swr-backtest.json', 'lib/data/swr-backtest.ts', 'lib/data/swr-backtest-engine.ts', 'lib/data/source-ledger.ts', 'lib/seo/charts.ts', 'lib/data/updates.ts'])(
    '%s',
    (name) => {
      const file = [...via.keys()].find((path) => short(path) === name);
      expect(file && via.get(file)!.map(short).join(' > ')).toBeUndefined();
      expect(isFile(join(SRC, name))).toBe(true);
    },
  );
});
