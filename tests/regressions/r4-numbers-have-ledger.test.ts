import { describe, expect, it, vi } from 'vitest';
import { SOURCE_LEDGER } from '@/lib/data/source-ledger';
import { PAGE_LOADERS, preloadPages, renderPage } from './helpers/render-pages';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

await preloadPages();

const decode = (v: string) => v.replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ');
const visible = (h: string) =>
  decode(h.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');

const LEDGER_TEXT = SOURCE_LEDGER.map((r) => `${r.claim} ${r.valueRead} ${String(r.value)}`).join(' ').replace(/[–—]/g, '-');

const POLICY_TOKEN = /\b\d{2}½|\b\d{1,2}\s*[-–]\s*\d{1,2}\+?\s+(?:months|years)\b|\bage 62\b|\bSECURE 2\.0\b|\b72\(t\)/g;

export function unsourcedPolicyTokens(text: string): string[] {
  return [...text.matchAll(POLICY_TOKEN)]
    .map((m) => m[0].replace(/\s+/g, ' ').replace(/[–—]/g, '-'))
    .filter((token) => !LEDGER_TEXT.includes(token));
}

describe('K38: ages, month ranges and law names printed on a page appear in a ledger row', () => {
  it('positive control: COBRA months, age 62 and 59½ are flagged', () => {
    expect(unsourcedPolicyTokens('COBRA (18-36 months)')).toEqual(['18-36 months']);
    expect(unsourcedPolicyTokens("can't be claimed before age 62 or before 59½")).toEqual(['age 62', '59½']);
  });

  for (const path of Object.keys(PAGE_LOADERS)) {
    it(path, async () => {
      expect(unsourcedPolicyTokens(visible(await renderPage(path)))).toEqual([]);
    });
  }
});
