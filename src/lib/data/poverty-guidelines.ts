import { ledgerNumber } from '@/lib/data/source-ledger';

export interface GuidelineNotice {
  year: number;
  /** Day the December CPI came out and, in every one of these years, the day the figures apply from. */
  appliesFrom: string;
  printed: string;
  citation: string;
  ledgerId: string;
}

const notice = (year: number, applies: string, printed: string, citation: string): GuidelineNotice => ({
  year,
  appliesFrom: `${year}-${applies}`,
  printed: `${year}-${printed}`,
  citation,
  ledgerId: `fr-${year}-poverty-guidelines`,
});

export const GUIDELINE_NOTICES: readonly GuidelineNotice[] = [
  notice(2026, '01-13', '01-15', '91 FR 1797'),
  notice(2025, '01-15', '01-17', '90 FR 5917'),
  notice(2024, '01-11', '01-17', '89 FR 2961'),
  notice(2023, '01-12', '01-19', '88 FR 3424'),
  notice(2022, '01-12', '01-21', '87 FR 3315'),
  notice(2021, '01-13', '02-01', '86 FR 7732'),
  notice(2020, '01-14', '01-17', '85 FR 3060'),
];

/** Last day the page's "not published yet" was checked, and the day of the next December CPI report. */
export const CHECKED_ON = '2027-01-01';
export const NEXT_CPI_DAY = '2027-01-13';

export interface ThresholdSet {
  one: number;
  four: number;
  eight: number;
}

export interface Guideline {
  one: number;
  four: number;
  step: number;
}

const upTo = (x: number, unit: number) => Math.ceil(x / unit - 1e-9) * unit;
const nearest = (x: number, unit: number) => Math.round(x / unit) * unit;

/** The HHS steps: four-person threshold up to $50, average step to $20, Alaska and Hawaii scaled from the four-person figure. */
export function guidelineFrom(thresholds: ThresholdSet, priceFactor: number, scale = 1): Guideline {
  const baseFour = upTo(thresholds.four * priceFactor, 50);
  const baseStep = nearest(((thresholds.eight - thresholds.one) * priceFactor) / 7, 20);
  const four = upTo(baseFour * scale, 10);
  const step = nearest(baseStep * scale, 10);
  return { one: four - 3 * step, four, step };
}

export const guidelineFor = (g: Guideline, people: number): number => g.four + (people - 4) * g.step;

export const CPI_2026_MONTHS = [325.252, 326.785, 330.213, 333.02, 335.123, 333.952, 333.918, 334.98, 336.94, 337.511, 336.04] as const;

/** Average of 2026 with the missing December set to `december`, over the 2025 average. */
export function priceFactor2026(december: number = CPI_2026_MONTHS[CPI_2026_MONTHS.length - 1]): number {
  const sum = CPI_2026_MONTHS.reduce((a, b) => a + b, 0) + december;
  return sum / 12 / ledgerNumber('bls-cpi-u-average-2025');
}

export const THRESHOLDS_2025: ThresholdSet = {
  one: ledgerNumber('census-2025-threshold-1'),
  four: ledgerNumber('census-2025-threshold-4'),
  eight: ledgerNumber('census-2025-threshold-8'),
};

export const STATE_SCALE = { alaska: 1.25, hawaii: 1.15 } as const;

export const ESTIMATE_2027 = guidelineFrom(THRESHOLDS_2025, priceFactor2026());
export const ESTIMATE_2027_ALASKA = guidelineFrom(THRESHOLDS_2025, priceFactor2026(), STATE_SCALE.alaska);
export const ESTIMATE_2027_HAWAII = guidelineFrom(THRESHOLDS_2025, priceFactor2026(), STATE_SCALE.hawaii);

/** The estimate is the same for every December index in this range. */
export const DECEMBER_RANGE = { from: 332, to: 337.8 } as const;

export const OFFICIAL_2026: Guideline = {
  one: ledgerNumber('hhs-2026-poverty-line-1'),
  four: ledgerNumber('hhs-2026-poverty-line-4'),
  step: ledgerNumber('hhs-2026-poverty-line-step'),
};
const official2026 = (state: 'alaska' | 'hawaii'): Guideline => {
  const four = ledgerNumber(`hhs-2026-poverty-line-${state}-4`);
  const step = ledgerNumber(`hhs-2026-poverty-line-${state}-step`);
  return { one: four - 3 * step, four, step };
};
export const OFFICIAL_2026_ALASKA = official2026('alaska');
export const OFFICIAL_2026_HAWAII = official2026('hawaii');

export interface BackTestRow {
  year: number;
  thresholds: ThresholdSet;
  priceFactor: number;
  published: Guideline;
}

export const BACK_TEST: readonly BackTestRow[] = [
  { year: 2026, thresholds: { one: 15940, four: 32130, eight: 54740 }, priceFactor: 1.02631, published: { one: 15960, four: 33000, step: 5680 } },
  { year: 2025, thresholds: { one: 15480, four: 31200, eight: 52850 }, priceFactor: 1.0295, published: { one: 15650, four: 32150, step: 5500 } },
  { year: 2024, thresholds: { one: 14880, four: 29950, eight: 51010 }, priceFactor: 1.04116, published: { one: 15060, four: 31200, step: 5380 } },
];

export const HOUSEHOLD_SIZES = [1, 2, 3, 4, 5, 6, 7, 8] as const;
export const CREDIT_MULTIPLE = 4;
/** 138% and 400% have tables of their own on the page. */
export const CHART_PERCENTS = [125, 130, 150, 185, 200, 250] as const;

export interface ProgramLimit {
  program: string;
  limit: string;
  limitSource: string;
  firstDay: string;
  firstDaySource?: string;
}

const pct = (id: string) => `${ledgerNumber(id)}%`;
const NO_DAY = 'The rule names no day';

/** Federal limits, lowest first. */
export const PROGRAM_LIMITS: readonly ProgramLimit[] = [
  {
    program: 'Affidavit of support (Form I-864)',
    limit: pct('cfr-affidavit-125'),
    limitSource: 'cfr-affidavit-125',
    firstDay: 'First day of the second month after the notice is printed',
    firstDaySource: 'cfr-affidavit-first-day',
  },
  { program: 'SNAP (food stamps), before deductions', limit: pct('cfr-snap-130'), limitSource: 'cfr-snap-130', firstDay: 'October 1, 2027', firstDaySource: 'cfr-snap-october' },
  { program: 'Free school meals', limit: '130%', limitSource: 'fr-school-meals-130-185', firstDay: 'July 1, 2027', firstDaySource: 'fr-school-meals-130-185' },
  { program: 'Medicaid for adults, if your state expanded it', limit: pct('healthcare-gov-medicaid-138'), limitSource: 'healthcare-gov-medicaid-138', firstDay: 'When your state starts using them' },
  { program: 'Extra Help with Medicare drug costs', limit: pct('cfr-extra-help-150'), limitSource: 'cfr-extra-help-150', firstDay: NO_DAY },
  { program: 'Reduced-price school meals', limit: '185%', limitSource: 'fr-school-meals-130-185', firstDay: 'July 1, 2027', firstDaySource: 'fr-school-meals-130-185' },
  { program: 'WIC', limit: pct('fr-wic-185'), limitSource: 'fr-wic-185', firstDay: 'By July 1, 2027', firstDaySource: 'cfr-wic-july' },
  { program: 'Weatherization help', limit: pct('cfr-weatherization-200'), limitSource: 'cfr-weatherization-200', firstDay: NO_DAY },
  { program: 'Extra savings on Silver Marketplace plans', limit: pct('cfr-silver-savings-250'), limitSource: 'cfr-silver-savings-250', firstDay: 'Plans for 2028', firstDaySource: 'irs-ptc-newest-guidelines' },
  { program: 'Premium tax credit for Marketplace plans', limit: `${CREDIT_MULTIPLE * 100}%`, limitSource: 'irs-ptc-income-range', firstDay: 'Plans for 2028', firstDaySource: 'irs-ptc-newest-guidelines' },
];
