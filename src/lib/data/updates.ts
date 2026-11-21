import { SWR_BACKTEST, allocationsOf, horizonsOf, ratesOf } from '@/lib/data/swr-backtest';

export interface UpdateEvent {
  id: string;
  date: string;
  title: string;
  summary: string;
  pages: { path: string; label: string }[];
}

const list = (xs: number[]): string => `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;
const rates = ratesOf();
const span = SWR_BACKTEST.span;

export const UPDATES: readonly UpdateEvent[] = [
  {
    id: 'swr-backtest-published',
    date: '2026-11-22',
    title: 'Safe withdrawal rate backtest published',
    summary: `Historical success rates for ${list(horizonsOf())} year horizons, ${list(allocationsOf())} percent stocks and withdrawal rates of ${rates[0].toFixed(2)}% to ${rates[rates.length - 1].toFixed(2)}%, computed from U.S. data from ${span.firstDataMonth} to ${span.lastDataMonth}. The page lists the data series, retrieval dates and a CSV download.`,
    pages: [{ path: '/safe-withdrawal-rate-backtest', label: 'Safe Withdrawal Rate Backtest' }],
  },
  {
    id: 'guide-and-scenario-tables',
    date: '2026-11-22',
    title: 'Guide and scenario tables added',
    summary:
      'The guide gained a decision-criteria table, a one-input-at-a-time sensitivity table, three worked calculations and a withdrawal-rate table from the backtest. The scenarios page gained target-by-withdrawal-rate, Coast seed and Regular FIRE reach-age grids. data.json and data.csv carry the new tables.',
    pages: [
      { path: '/guide', label: 'FIRE Guides' },
      { path: '/fire-statistics', label: 'FIRE Target Scenarios' },
    ],
  },
  {
    id: 'methodology-formulas-and-log',
    date: '2026-11-22',
    title: 'Methodology formulas and source check log added',
    summary:
      'The methodology page gained the Coast seed formula, the Coast-ready rule, the healthcare bridge formula with worked numbers, and a source check log that lists each source check with its date, method and value read.',
    pages: [{ path: '/methodology', label: 'How We Calculate' }],
  },
  {
    id: 'limits-and-premiums-reread',
    date: '2026-11-22',
    title: '2027 limits and 2026 premiums read from primary publishers',
    summary:
      'IRS 2027 contribution limits, SSA 2027 cost-of-living adjustment and wage base, and KFF 2026 employer premiums were read from the IRS, the Federal Register and KFF. Values that could not be read from a primary publisher were removed or marked not re-checked.',
    pages: [
      { path: '/fire-guide', label: 'The Complete FIRE Guide' },
      { path: '/methodology', label: 'How We Calculate' },
    ],
  },
  {
    id: 'statements-corrected',
    date: '2026-11-22',
    title: 'Statements corrected to match the calculator',
    summary:
      'The Coast FIRE seed was removed from the ranked target table and shown with its age and inputs; the Coast increment is printed as $6,589; titles that listed four types now name all five; ranking and superlative sentences that the data did not support were removed.',
    pages: [
      { path: '/fire-statistics', label: 'FIRE Target Scenarios' },
      { path: '/fire-types', label: 'FIRE Types Explained' },
      { path: '/fire-guide', label: 'The Complete FIRE Guide' },
    ],
  },
  {
    id: 'sign-in-pages-removed',
    date: '2026-11-22',
    title: 'Sign-in pages removed',
    summary:
      'The sign-in, sign-up and saved-calculations pages return not found because saving calculations is not offered. Calculator inputs stay in the browser.',
    pages: [{ path: '/privacy', label: 'Privacy Policy' }],
  },
  {
    id: 'privacy-consent-wording',
    date: '2026-10-10',
    title: 'Privacy policy consent wording revised',
    summary:
      "Section 4e of the privacy policy describes the decline-only notice that visitors from unknown countries see when Google's consent message does not open.",
    pages: [{ path: '/privacy', label: 'Privacy Policy' }],
  },
  {
    id: 'scenario-figures-corrected',
    date: '2026-10-08',
    title: 'Scenario figures corrected and published as data',
    summary:
      'The statistics headline, the per-$1,000 finding and the retirement-age note are computed from the calculator. Coast FIRE amounts are labelled as the seed needed today wherever they sit beside other types. data.json and data.csv list the scenario figures.',
    pages: [
      { path: '/fire-statistics', label: 'FIRE Target Scenarios' },
      { path: '/fire-types', label: 'FIRE Types Explained' },
    ],
  },
  {
    id: 'source-checks-recorded',
    date: '2026-10-07',
    title: 'Source checks recorded',
    summary:
      'Source checks for the 4% withdrawal rate default (Morningstar) and the 7% return default (NYU Stern) were recorded with their dates, and the methodology page lists them. Visible page dates come from the page registry.',
    pages: [{ path: '/methodology', label: 'How We Calculate' }],
  },
];

export function newestUpdateDate(events: readonly UpdateEvent[] = UPDATES): string {
  return events.reduce((max, e) => (e.date > max ? e.date : max), events[0].date);
}

export function updateAnchor(event: UpdateEvent): string {
  return `${event.date}-${event.id}`;
}
