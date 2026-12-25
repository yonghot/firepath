import { describe, expect, it, vi } from 'vitest';
import { GET as llms } from '@/app/llms.txt/route';
import market from '@/lib/data/marketplace-premiums.json';
import { SOURCE_LEDGER, ledgerNumber } from '@/lib/data/source-ledger';
import { HEALTHCARE_EXAMPLE } from '@/lib/engine/healthcare-bridge';
import { PAGE_LOADERS, preloadPages, renderPage } from './helpers/render-pages';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

await preloadPages();

const text = (html: string) =>
  html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ');

describe('K55: figures come from publishers whose terms allow them', () => {
  const REFUSED = /kff\.org|stlouisfed\.org|\b(KFF|FRED)\b/;

  it('no ledger row names KFF or FRED', () => {
    expect(SOURCE_LEDGER.filter((row) => REFUSED.test(JSON.stringify(row))).map((row) => row.id)).toEqual([]);
  });

  for (const path of Object.keys(PAGE_LOADERS).filter((p) => p !== '/updates')) {
    it(`${path} cites neither`, async () => {
      expect(await renderPage(path)).not.toMatch(REFUSED);
    });
  }

  it('llms.txt cites neither', async () => {
    expect(await (await llms()).text()).not.toMatch(REFUSED);
  });
});

describe('Marketplace premiums, worked out from the CMS price file', () => {
  const PRICES = ['bronze40', 'bronze50', 'bronze60', 'benchmark40'] as const;

  it('the states add up to the averages and sign-ups on record', () => {
    expect(market.states.reduce((sum, s) => sum + s.signUps, 0)).toBe(market.average.signUps);
    for (const price of PRICES) {
      const weighted = market.states.reduce((sum, s) => sum + s[price] * s.signUps, 0) / market.average.signUps;
      expect(Math.abs(weighted - market.average[price]), price).toBeLessThan(0.01);
    }
  });

  it('the calculator starts from the same average', () => {
    expect(HEALTHCARE_EXAMPLE.retirementAge).toBe(50);
    expect(HEALTHCARE_EXAMPLE.annualPremium).toBe(Math.round((market.average.bronze50 * 12) / 100) * 100);
    expect(ledgerNumber('cms-2027-bronze-premium')).toBe(Math.round(market.average.bronze40));
  });

  it('the page names the states covered, the year and the missing tax credit, and claims no national average', async () => {
    const page = text(await renderPage('/healthcare-bridge'));
    expect(page).toContain(`In the ${market.states.length} states that use HealthCare.gov`);
    expect(page).toContain('States that run their own marketplace, such as California and New York, are not included.');
    expect(page).toMatch(/in 2027, before savings/);
    expect(page).toMatch(/adds up to \$[\d,]+ by 65 if prices rise 5% a year, before Marketplace savings\./);
    expect(page).not.toMatch(/(national|nationwide|U\.S\.|country's) average/i);
  });
});

describe('Employer premiums from the 2025 AHRQ survey', () => {
  it('the guide gives the year, says the total includes the employer part and shows the worker part', async () => {
    const page = text(await renderPage('/fire-guide'));
    expect(page).toContain('$9,025 a year for one person and $26,281 for a family in 2025, counting the part the employer paid');
    expect(page).toContain('Workers paid $1,817 and $7,314 of that.');
  });
});
