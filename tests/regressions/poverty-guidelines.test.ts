// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import {
  BACK_TEST,
  CHART_PERCENTS,
  DECEMBER_RANGE,
  ESTIMATE_2027,
  ESTIMATE_2027_ALASKA,
  ESTIMATE_2027_HAWAII,
  GUIDELINE_NOTICES,
  HOUSEHOLD_SIZES,
  OFFICIAL_2026,
  OFFICIAL_2026_ALASKA,
  OFFICIAL_2026_HAWAII,
  PROGRAM_LIMITS,
  THRESHOLDS_2025,
  guidelineFor,
  guidelineFrom,
  priceFactor2026,
} from '@/lib/data/poverty-guidelines';
import { ledgerNumber, ledgerRead } from '@/lib/data/source-ledger';
import { preloadPages, renderPage } from './helpers/render-pages';

const PATH = '/poverty-guidelines-2027';
await preloadPages([PATH, '/healthcare-bridge', '/guide']);

const doc = async (path: string) => new DOMParser().parseFromString(await renderPage(path), 'text/html');
const text = (el: Element) => el.textContent!.replace(/\s+/g, ' ').trim();

describe('the 2027 poverty guideline estimate', () => {
  it('follows the steps that give the published guidelines of the last three years', () => {
    for (const row of BACK_TEST) expect(guidelineFrom(row.thresholds, row.priceFactor), String(row.year)).toEqual(row.published);
    expect(BACK_TEST[0].published).toEqual(OFFICIAL_2026);
  });

  it('gives these amounts', () => {
    expect(HOUSEHOLD_SIZES.map((n) => guidelineFor(ESTIMATE_2027, n))).toEqual([16630, 22470, 28310, 34150, 39990, 45830, 51670, 57510]);
    expect(ESTIMATE_2027_ALASKA).toEqual({ one: 20790, four: 42690, step: 7300 });
    expect(ESTIMATE_2027_HAWAII).toEqual({ one: 19120, four: 39280, step: 6720 });
  });

  it('holds for every December index in the range the page names, and for none just outside it', () => {
    const at = (december: number) => guidelineFrom(THRESHOLDS_2025, priceFactor2026(december));
    for (const inside of [DECEMBER_RANGE.from, DECEMBER_RANGE.to]) expect(at(inside), String(inside)).toEqual(ESTIMATE_2027);
    for (const outside of [DECEMBER_RANGE.from - 0.1, DECEMBER_RANGE.to + 0.1]) expect(at(outside), String(outside)).not.toEqual(ESTIMATE_2027);
  });

  it('starts from official 2026 amounts that agree with each other', () => {
    for (const n of [2, 3, 4] as const) expect(guidelineFor(OFFICIAL_2026, n)).toBe(ledgerNumber(`hhs-2026-poverty-line-${n}`));
    expect(guidelineFor(OFFICIAL_2026, 8)).toBe(55720);
    expect([OFFICIAL_2026_ALASKA.one, OFFICIAL_2026_HAWAII.one]).toEqual([19950, 18360]);
  });
});

describe('the past notices', () => {
  it('each have a source read with the same day and citation', () => {
    for (const n of GUIDELINE_NOTICES) {
      const row = ledgerRead(n.ledgerId);
      expect(row.value, n.ledgerId).toBe(n.appliesFrom);
      expect(row.valueRead, n.ledgerId).toContain(n.citation);
      expect(row.sourceUrl, n.ledgerId).toContain(`FR-${n.printed}/`);
      expect(n.printed > n.appliesFrom, n.ledgerId).toBe(true);
    }
  });
});

describe('/poverty-guidelines-2027', () => {
  it('opens with what is not out yet, when HHS usually issues it, our estimate and who need not wait', async () => {
    const top = text((await doc(PATH)).querySelector('[data-visit-section="top"]')!);
    expect(top).toContain('(HHS) had not published the 2027 poverty guidelines, often called the federal poverty level (FPL), or named a day');
    expect(top).toContain('usually issues them in late January');
    expect(top).toContain('Our estimate for 2027, not an official figure, is $16,630 for one person and $34,150 for a family of four');
    expect(top).toContain('you do not need to wait');
    expect(top).not.toContain('January 13');
  });

  it('calls every 2027 guideline and 2028 line an estimate where it stands in a table', async () => {
    const page = await doc(PATH);
    const headers = [...page.querySelectorAll('th')].map(text);
    for (const h of headers.filter((x) => /^2027 (\(|line)|^2028/.test(x))) expect(h).toContain('our estimate');
    expect(headers.filter((x) => /estimate/.test(x)).length).toBeGreaterThanOrEqual(4);
    expect(text(page.querySelector('#estimate-heading')!.closest('section')!)).toContain('not official figures');
  });

  const part = async (id: string) => text((await doc(PATH)).querySelector(`#${id}-heading`)!.closest('section')!);

  it('gives the Medicaid line in use now beside the estimate, for the states that use it', async () => {
    const medicaid = await part('medicaid');
    expect(medicaid).toContain('The other states do not use this line');
    expect(medicaid).toContain('1 person$22,025$22,949');
    expect(medicaid).toContain('2026 line2027 line (our estimate)');
  });

  it('starts the credit at the poverty line only where Medicaid was not expanded', async () => {
    const plan = await part('plan');
    expect(plan).toContain('the credit ends above $63,840 for one person and $86,560 for two');
    expect(plan).toContain('In states that did not expand Medicaid, the credit starts at $15,960 for one person and $21,640 for two');
    expect(plan).toContain('below about $22,025 or $29,863 generally gets Medicaid instead of the credit');
  });

  it('names state help above the line, the rule for noncitizens and the programs with days of their own', async () => {
    expect(await part('credit')).toContain('New Jersey, up to 600%');
    expect(await part('credit')).toContain('a noncitizen has to be a green card holder, a Cuban or Haitian entrant or here under a Compact of Free Association');
    const programs = await part('programs');
    expect(programs).toContain('before deductions130%October 1, 2027');
    expect(programs).toContain('from March 1, 2026');
  });

  it('gives each percentage of the chart for each household size, from the official amounts', async () => {
    const charts = [...(await doc(PATH)).querySelectorAll('table')].filter((t) => text(t.querySelector('caption')!).includes('of the 2026 poverty guideline, per year'));
    const heads = charts.map((t) => [...t.querySelectorAll('thead th')].map(text).slice(1).map((h) => Number(h.replace('%', ''))));
    expect(heads.flat()).toEqual([...CHART_PERCENTS]);
    expect(heads).toEqual([[125, 130, 150], [185, 200, 250]]);
    charts.forEach((chart, t) => {
      // Three amounts beside the household fit a phone; six turned into eight blocks, three screens long.
      expect(chart.hasAttribute('role'), 'the chart is stacked on phones').toBe(false);
      const rows = [...chart.querySelectorAll('tbody tr')];
      expect(rows).toHaveLength(8);
      rows.forEach((tr, i) => {
        expect(text(tr.querySelector('th')!)).toBe(String(i + 1));
        const cells = [...tr.querySelectorAll('td')].map((td) => Number(text(td).replace(/[$,]/g, '')));
        expect(cells).toEqual(heads[t].map((pct) => Math.round(((33_000 + (i - 3) * 5_680) * pct) / 100)));
      });
    });
  });

  it('each program limit is the percentage in the rule it links, and the exceptions stand under the table', async () => {
    for (const p of PROGRAM_LIMITS) {
      const row = ledgerRead(p.limitSource);
      if (p.limitSource !== 'irs-ptc-income-range') expect(`${row.value} ${row.valueRead}`, p.program).toContain(p.limit.replace('%', ''));
      if (p.firstDaySource) expect(ledgerRead(p.firstDaySource).sourceUrl, p.program).toMatch(/^https:/);
    }
    const order = PROGRAM_LIMITS.map((p) => Number(p.limit.replace('%', '')));
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    for (const pct of CHART_PERCENTS) expect(order, `${pct}% is in the chart but no program uses it`).toContain(pct);
    const programs = await part('programs');
    expect(programs).toContain('A SNAP household with someone 60 or older, or disabled, goes by income after deductions, and its line is 100%');
    expect(programs).toContain('100%, not 125%, for a spouse or child');
  });

  it('gives what rules out the credit and what counts as income wherever it gives the income lines', async () => {
    for (const [path, id] of [[PATH, 'credit'], ['/healthcare-bridge', 'income']]) {
      const section = text((await doc(path)).querySelector(`#${id}-heading`)!.closest('section')!);
      expect(section, path).toContain('join one that counts as affordable and covers enough');
      expect(section, path).toContain('married and file separately');
      expect(section, path).toContain('claim you as a dependent');
    }
    for (const [path, id] of [[PATH, 'plan'], ['/healthcare-bridge', 'income']]) {
      const section = text((await doc(path)).querySelector(`#${id}-heading`)!.closest('section')!);
      expect(section, path).toContain('Roth conversions, capital gains, dividends, interest (tax-exempt too) and all Social Security benefits');
    }
  });

  it('is linked from the health insurance page and the guides', async () => {
    for (const path of ['/healthcare-bridge', '/guide']) expect((await doc(path)).querySelector(`main a[href="${PATH}"], a[href="${PATH}"]`), path).not.toBeNull();
  });
});
