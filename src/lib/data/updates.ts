import { DEPLOY_DAY, NOVEMBER_RELEASE } from '@/lib/data/deploy-day';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { SOURCE_LEDGER } from '@/lib/data/source-ledger';
import { formatIsoDate } from '@/lib/utils/format';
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

const PRIOR_CHECK_DATE = '2026-10-07';
const priorChecks = SOURCE_LEDGER.filter((r) => r.retrievedOn === PRIOR_CHECK_DATE).map((r) => r.claim);

const SIGN_IN_REMOVED: UpdateEvent[] = isSupabaseConfigured()
  ? []
  : [
      {
        id: 'sign-in-pages-removed',
        date: NOVEMBER_RELEASE,
        title: 'Sign-in pages removed',
        summary:
          'The sign-in, sign-up and saved-calculations pages return not found because saving calculations is not offered. Calculator inputs stay in the browser.',
        pages: [],
      },
    ];

export const UPDATES: readonly UpdateEvent[] = [
  {
    id: 'withdrawal-rate-and-hsa-facts',
    date: DEPLOY_DAY,
    title: 'Withdrawal-rate evidence, HSA premiums and 2027 HSA limits',
    summary:
      "The guide and the methodology page show the result of FIREPath's own backtest for the 4% default in place of a published estimate that had been replaced by a newer edition. The healthcare page names the insurance premiums an HSA can pay before 65; the earlier text said an HSA can offset premium costs. The guide shows the 2027 HSA limits.",
    pages: [
      { path: '/fire-guide', label: 'The Complete FIRE Guide' },
      { path: '/healthcare-bridge', label: 'Healthcare Bridge Estimator' },
      { path: '/methodology', label: 'How We Calculate' },
    ],
  },
  {
    id: 'swr-backtest-published',
    date: NOVEMBER_RELEASE,
    title: 'Safe withdrawal rate backtest published',
    summary: `Historical success rates for ${list(horizonsOf())} year horizons, ${list(allocationsOf())} percent stocks and withdrawal rates of ${rates[0].toFixed(2)}% to ${rates[rates.length - 1].toFixed(2)}%, computed from U.S. data from ${span.firstDataMonth} to ${span.lastDataMonth}. The page lists the data series, retrieval dates and a CSV download.`,
    pages: [{ path: '/safe-withdrawal-rate-backtest', label: 'Safe Withdrawal Rate Backtest' }],
  },
  {
    id: 'guide-and-scenario-tables',
    date: NOVEMBER_RELEASE,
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
    date: NOVEMBER_RELEASE,
    title: 'Methodology formulas and source check log added',
    summary:
      'The methodology page gained the Coast seed formula, the Coast-ready rule, the healthcare bridge formula with worked numbers, and a source check log that lists each source check with its date, method and value read.',
    pages: [{ path: '/methodology', label: 'How We Calculate' }],
  },
  {
    id: 'limits-and-premiums-reread',
    date: NOVEMBER_RELEASE,
    title: '2027 limits and 2026 premiums read from primary publishers',
    summary:
      'IRS 2027 contribution limits, SSA 2027 cost-of-living adjustment and wage base, and KFF 2026 employer premiums were read from the IRS, the Federal Register and KFF. Values that could not be read from a primary publisher were removed.',
    pages: [
      { path: '/fire-guide', label: 'The Complete FIRE Guide' },
      { path: '/methodology', label: 'How We Calculate' },
    ],
  },
  {
    id: 'statements-corrected',
    date: NOVEMBER_RELEASE,
    title: 'Statements corrected to match the calculator',
    summary:
      'The Coast FIRE seed is shown with its age and inputs instead of in the table of expense-multiple targets; the Coast increment is printed as $6,589; titles that listed four types now name all five types; sentences that the data did not support were removed.',
    pages: [
      { path: '/fire-statistics', label: 'FIRE Target Scenarios' },
      { path: '/fire-types', label: 'FIRE Types Explained' },
      { path: '/fire-guide', label: 'The Complete FIRE Guide' },
    ],
  },
  {
    id: 'healthcare-bridge-text-changed',
    date: NOVEMBER_RELEASE,
    title: 'Healthcare bridge page text changed',
    summary: 'The COBRA continuation month range was removed from the healthcare bridge page and its introduction was rewritten.',
    pages: [{ path: '/healthcare-bridge', label: 'Healthcare Bridge Estimator' }],
  },
  {
    id: 'attributions-and-source-notes-removed',
    date: NOVEMBER_RELEASE,
    title: 'Study attributions and unread source notes removed',
    summary: 'The 4% default is stated as a FIREPath assumption. Statements that attributed the 4% to the Bengen and Trinity Study texts, and descriptions of sources that were not read, were removed.',
    pages: [
      { path: '/fire-guide', label: 'The Complete FIRE Guide' },
      { path: '/fire-types', label: 'FIRE Types Explained' },
      { path: '/methodology', label: 'How We Calculate' },
    ],
  },
  ...SIGN_IN_REMOVED,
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
    date: PRIOR_CHECK_DATE,
    title: 'Source checks recorded',
    summary:
      `The methodology page began listing source checks with their dates. The checks dated ${formatIsoDate(PRIOR_CHECK_DATE)} are: ${priorChecks.join('; ')}.`,
    pages: [{ path: '/methodology', label: 'How We Calculate' }],
  },
];

export function newestUpdateDate(events: readonly UpdateEvent[] = UPDATES): string {
  return events.reduce((max, e) => (e.date > max ? e.date : max), events[0].date);
}

export function updateAnchor(event: UpdateEvent): string {
  return `${event.date}-${event.id}`;
}
