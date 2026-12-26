// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import {
  BACK_TEST,
  DECEMBER_RANGE,
  ESTIMATE_2027,
  ESTIMATE_2027_ALASKA,
  ESTIMATE_2027_HAWAII,
  GUIDELINE_NOTICES,
  HOUSEHOLD_SIZES,
  OFFICIAL_2026,
  OFFICIAL_2026_ALASKA,
  OFFICIAL_2026_HAWAII,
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
  it('opens with what is not out yet, the next report and the line already set', async () => {
    const top = text((await doc(PATH)).querySelector('[data-visit-section="top"]')!);
    expect(top).toContain('HHS had not published the 2027 poverty guidelines or named a day');
    expect(top).toContain('January 13, 2027');
    expect(top).toContain('$63,840');
    expect(top).toContain('Alaska and Hawaii are higher');
  });

  it('calls every 2027 guideline and 2028 line an estimate where it stands in a table', async () => {
    const page = await doc(PATH);
    const headers = [...page.querySelectorAll('th')].map(text);
    for (const h of headers.filter((x) => /^2027 \(|^2028|2027 estimate/.test(x))) expect(h).toMatch(/our (2027 )?estimate/);
    expect(headers.filter((x) => /estimate/.test(x)).length).toBeGreaterThanOrEqual(4);
    expect(text(page.querySelector('#estimate-heading')!.closest('section')!)).toContain('not official figures');
  });

  it('says where the 138% column is no Medicaid line', async () => {
    expect(text((await doc(PATH)).querySelector('#estimate-heading')!.closest('section')!)).toContain('a Medicaid line in states that expanded Medicaid, not in the others');
  });

  it('is linked from the health insurance page and the guides', async () => {
    for (const path of ['/healthcare-bridge', '/guide']) expect((await doc(path)).querySelector(`main a[href="${PATH}"], a[href="${PATH}"]`), path).not.toBeNull();
  });
});
