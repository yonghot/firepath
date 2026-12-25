import { describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { calculateFIRE } from '@/lib/engine/fire-calculator';
import { DEFAULT_INPUT } from '@/constants/fire-defaults';
import { FIREResultRows } from '@/components/features/calculator/fire-result-rows';
import { resultRows } from '@/lib/engine/result-view';
import { metadata as statsMetadata } from '@/app/(main)/fire-statistics/page';
import { GET as getDataJson } from '@/app/data.json/route';
import { ALL_CONTENT_PAGES } from '@/lib/content-pages';
import { formatCurrencyFull } from '@/lib/utils/format';
import { PAGE_LOADERS, preloadPages, renderPage } from './helpers/render-pages';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

await preloadPages();

const SRC = path.resolve(__dirname, '../../src');

const decode = (value: string) =>
  value.replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ');

function visibleText(html: string): string {
  return decode(
    html
      .replace(/<script[\s\S]*?<\/script>/g, ' ')
      .replace(/<style[\s\S]*?<\/style>/g, ' ')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/\s+/g, ' ')
    .trim();
}

function sourceFiles(dir: string, acc: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== '__tests__') sourceFiles(full, acc);
    } else if (/\.(ts|tsx)$/.test(entry.name) && !/\.test\./.test(entry.name)) {
      acc.push(full);
    }
  }
  return acc;
}

const rendered: Record<string, string> = {};
for (const route of Object.keys(PAGE_LOADERS)) rendered[route] = await renderPage(route);

describe('FIRE-37 (K4/K5): the scenario page says what it is', () => {
  const html = rendered['/fire-statistics'];
  const text = visibleText(html);

  it('H1 and title describe calculated scenarios, not statistics', () => {
    const h1 = visibleText(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)![1]);
    expect(h1).toBe('How do FIRE amounts change with withdrawal rate, age and spending?');
    const title = String(statsMetadata.title);
    expect(title.startsWith('FIRE Target Scenarios: ')).toBe(true);
    expect(title.length).toBeGreaterThanOrEqual(50);
    expect(title.length).toBeLessThanOrEqual(60);
    expect(String(statsMetadata.description)).toMatch(/not survey data/i);
    expect(text).toMatch(/not survey data/i);
  });

  it('no visible heading, title or registry entry presents these figures as statistics or "original" research', () => {
    expect(text).not.toMatch(/Original statistics|FIRE Statistics|Headline stat\b/i);
    expect(text).not.toMatch(/\bstatistic/i);
    for (const page of ALL_CONTENT_PAGES) {
      expect(`${page.title} ${page.description}`, page.canonicalPath).not.toMatch(/original|statistics/i);
    }
  });

  it('no source file calls the scenario page "original" statistics', () => {
    const offenders: string[] = [];
    for (const file of sourceFiles(SRC)) {
      if (/original[-, \w]{0,20}statistics/i.test(readFileSync(file, 'utf8'))) offenders.push(path.relative(SRC, file));
    }
    expect(offenders).toEqual([]);
  });

  it('the public feed states its basis', async () => {
    const body = await getDataJson().json();
    expect(String(body.basis)).toMatch(/calculated/i);
    expect(String(body.basis)).toMatch(/not survey data/i);
  });

  it('the hub card, the guide link and the other pages use the same name', () => {
    expect(visibleText(rendered['/guide'])).toContain('FIRE Target Scenarios');
    expect(visibleText(rendered['/fire-guide'])).toContain('FIRE Target Scenarios');
    for (const [route, page] of Object.entries(rendered)) {
      expect(visibleText(page), route).not.toContain('FIRE Statistics');
    }
  });
});

describe('FIRE-37: the /guide hub answers in sentences and repeats no table', () => {
  const html = rendered['/guide'];

  it('has no data table and puts the first number in its answer', () => {
    expect(html).not.toContain('<table');
    const text = visibleText(html);
    expect(text).toContain('At 4.0%, spending of $40,000 a year needs $1,000,000.');
    expect(text).toContain('Which FIRE type fits you?');
    expect(text).toContain('FIREPath assumption');
    expect(text).not.toMatch(/Trinity Study \(1998\)/);
    expect(text).not.toContain('Factors that affect this number');
  });

  it('still links every published guide card', () => {
    for (const href of ['/fire-guide', '/fire-types', '/healthcare-bridge', '/methodology', '/fire-statistics']) {
      expect(html).toContain(`href="${href}"`);
    }
  });
});

describe('FIRE-35 (K4/K26): the Coast row pairs the right number with the right words', () => {
  const rowText = (type: 'coast' | 'lean', input = DEFAULT_INPUT) => {
    const rows = resultRows(input, calculateFIRE(input)).filter((row) => row.type === type);
    return visibleText(renderToStaticMarkup(createElement(FIREResultRows, { rows })));
  };

  it('says saving can stop at the age shown, and never presents the Coast amount as a monthly payment or a target', () => {
    const coast = calculateFIRE(DEFAULT_INPUT).results.coast;
    expect(coast.reachAge).not.toBeNull();
    const text = rowText('coast');
    expect(text).toContain(`saving can stop, work goes on until ${DEFAULT_INPUT.retirementAge} ${coast.reachAge}`);
    expect(text).not.toMatch(/pays \$|a month|\bTarget\b/);
  });

  it('when no age is reached it says the amount is what is needed today', () => {
    const none = { ...DEFAULT_INPUT, currentNetWorth: 0, savingsRate: 0 };
    expect(rowText('coast', none)).toContain('amount needed today to stop saving Not before 65');
  });

  it('leaves the other rows saying what the amount pays', () => {
    const lean = calculateFIRE(DEFAULT_INPUT).results.lean;
    const text = rowText('lean');
    expect(text).toContain(`pays ${formatCurrencyFull(lean.monthlyPassiveIncome)} a month`);
    expect(text).not.toMatch(/stop saving|saving can stop/);
  });
});
