import { CONDITIONS_RELEASE, DEPLOY_DAY, GUIDELINES_RELEASE, REDESIGN_RELEASE, NOVEMBER_RELEASE, RATES_HSA_RELEASE } from '@/lib/data/deploy-day';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { SWR_BACKTEST, allocationsOf, horizonsOf, pct2, ratesOf } from '@/lib/data/swr-backtest';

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
    id: 'poverty-guidelines-chart-and-programs',
    date: DEPLOY_DAY,
    title: 'Poverty guidelines page: a chart from 125% to 250% and the limits of ten programs',
    summary:
      'The page now gives 125%, 130%, 150%, 185%, 200% and 250% of the 2026 guideline for each household size. A second table lists ten programs, among them SNAP, WIC and Extra Help, with the percentage each one uses and the first day of the 2027 figures where the rules name one.',
    pages: [
      { path: '/poverty-guidelines-2027', label: '2027 Federal Poverty Guidelines' },
      { path: '/methodology', label: 'How We Calculate' },
    ],
  },
  {
    id: 'rules-given-with-their-conditions',
    date: CONDITIONS_RELEASE,
    title: 'Conditions added to health insurance and retirement rules',
    summary:
      'Several rules were stated without their conditions. The Medicaid work requirement looks at the months before you apply. Income alone does not decide the premium tax credit, and Roth conversions, gains and Social Security count as income. Marketplace savings end once you can get Medicare Part A without a premium. Spouses share one family HSA limit, and married people who file separately and lived together have a far lower Roth IRA income range. Coast FIRE is no longer described as using a multiplier, and the backtest page gives its bond check to two decimals.',
    pages: [
      { path: '/healthcare-bridge', label: 'Healthcare Bridge Estimator' },
      { path: '/poverty-guidelines-2027', label: '2027 Federal Poverty Guidelines' },
      { path: '/fire-guide', label: 'The Complete FIRE Guide' },
      { path: '/fire-types', label: 'FIRE Types Explained' },
      { path: '/guide', label: 'FIRE Guides' },
      { path: '/methodology', label: 'How We Calculate' },
      { path: '/safe-withdrawal-rate-backtest', label: 'Safe Withdrawal Rate Backtest' },
      { path: '/', label: 'FIRE Calculator' },
    ],
  },
  {
    id: 'poverty-guidelines-2027-page',
    date: GUIDELINES_RELEASE,
    title: 'Page added on the 2027 federal poverty guidelines',
    summary:
      'It says when the 2027 figures are due, gives an estimate until they are out, with the steps behind it, and shows the income line that is already set for 2027 Marketplace plans. The estimate is our own, not an official figure.',
    pages: [{ path: '/poverty-guidelines-2027', label: '2027 Federal Poverty Guidelines' }],
  },
  {
    id: 'credit-rules-2027-noncitizens-and-state-help',
    date: GUIDELINES_RELEASE,
    title: 'Health insurance page: who can get the credit in 2027',
    summary:
      'The page gave the income lines for the premium tax credit but not two things that also decide it. From 2027 some groups of noncitizens can no longer get the credit, whatever their income. And some states add help of their own above the federal line, such as New Jersey.',
    pages: [{ path: '/healthcare-bridge', label: 'Healthcare Bridge Estimator' }],
  },
  {
    id: 'health-insurance-page-rebuilt',
    date: REDESIGN_RELEASE,
    title: 'Health insurance page rebuilt with 2027 rules',
    summary:
      'The estimate can raise the premium with age. Its example starts from the 2027 average in the states that use HealthCare.gov instead of a round figure, and follows the retirement age you enter. The page adds average prices by age and by state, 2027 income lines, the Medicaid work requirement, sign-up dates and the COBRA and HSA rules.',
    pages: [{ path: '/healthcare-bridge', label: 'Healthcare Bridge Estimator' }],
  },
  {
    id: 'backtest-covers-longer-retirements',
    date: REDESIGN_RELEASE,
    title: 'Backtest page answers the 40-year question',
    summary:
      'The backtest page gained a section on whether 4% lasts a 40-year retirement, with a chart, and lists the start years in which a 4% withdrawal ran out within 30 and 40 years. The 40, 50 and 60 year success rates were already on the page. How often Coast FIRE amounts were met is computed from the same U.S. data.',
    pages: [
      { path: '/safe-withdrawal-rate-backtest', label: 'Safe Withdrawal Rate Backtest' },
      { path: '/fire-guide', label: 'The Complete FIRE Guide' },
      { path: '/methodology', label: 'How We Calculate' },
    ],
  },
  {
    id: 'backtest-descriptions-corrected',
    date: REDESIGN_RELEASE,
    title: 'Two descriptions on the backtest page corrected',
    summary: `The page said our bond returns differed from the published bond column by up to 11.4% in a month. The two columns had been compared one month apart; lined up, the difference is up to ${pct2(Number(SWR_BACKTEST.checks.bondMonthlyFactorMaxAbsDiffVsShillerColumn) * 100)}. The page now also says that the calendar-year rows take the withdrawal on January 1 and rebalance once a year. The success rates did not change.`,
    pages: [{ path: '/safe-withdrawal-rate-backtest', label: 'Safe Withdrawal Rate Backtest' }],
  },
  {
    id: 'guide-covers-early-access-and-2027-limits',
    date: REDESIGN_RELEASE,
    title: 'FIRE guide rewritten',
    summary:
      'The guide now covers using a 401(k) or IRA before 59½, 2027 contribution limits and Social Security, and shows the years to Regular FIRE by savings rate.',
    pages: [{ path: '/fire-guide', label: 'The Complete FIRE Guide' }],
  },
  {
    id: 'job-coverage-and-backtest-sources',
    date: REDESIGN_RELEASE,
    title: 'Job-coverage costs and backtest sources changed',
    summary:
      "The guide now gives the average cost of job coverage from the 2025 employer survey of the Agency for Healthcare Research and Quality, with the part workers pay, instead of KFF's 2026 survey. The backtest now checks Shiller's 10-year Treasury yields against the Federal Reserve Board's own release instead of FRED, and no longer checks his consumer prices against a second copy. The success rates did not change.",
    pages: [
      { path: '/fire-guide', label: 'The Complete FIRE Guide' },
      { path: '/safe-withdrawal-rate-backtest', label: 'Safe Withdrawal Rate Backtest' },
      { path: '/methodology', label: 'How We Calculate' },
    ],
  },
  {
    id: 'coast-at-the-target-age',
    date: REDESIGN_RELEASE,
    title: 'Coast FIRE corrected at and past the target retirement age',
    summary:
      'If your age is at or past the target retirement age, Coast FIRE now shows the whole Regular FIRE amount, because no years are left for growth. Past that age the amount shown was too high, and the age read 80+ even when the money was already enough. Before that age, an amount you do not reach now reads "Not before" your target age instead of 80+.',
    pages: [
      { path: '/', label: 'FIRE Calculator' },
      { path: '/methodology', label: 'How We Calculate' },
    ],
  },
  {
    id: 'inputs-out-of-the-address',
    date: REDESIGN_RELEASE,
    title: 'Your inputs no longer appear in the page address',
    summary:
      "The calculator used to keep your inputs in the page address after a # sign, and Google's ad code reads the page address. The inputs now stay in your browser, and a shared link gives them to the calculator and takes them out of the address first. The Privacy Policy describes this, and says that Google Analytics still receives measurements without cookies after you decline. The cookie notice now says that analytics and advertising cookies are on unless you choose Decline.",
    pages: [
      { path: '/', label: 'FIRE Calculator' },
      { path: '/privacy', label: 'Privacy Policy' },
    ],
  },
  {
    id: 'type-scenario-and-hub-pages-shortened',
    date: REDESIGN_RELEASE,
    title: 'FIRE types, scenarios and guide hub shortened',
    summary:
      'Rankings and differences worked out from a table on the same page were removed. The scenarios page gained a table of how often Coast FIRE amounts were met since 1871 and marks savings rates that do not fit the income. The guide hub now gives short answers. data.json and data.csv carry the revised tables.',
    pages: [
      { path: '/fire-types', label: 'FIRE Types Explained' },
      { path: '/fire-statistics', label: 'FIRE Target Scenarios' },
      { path: '/guide', label: 'FIRE Guides' },
    ],
  },
  {
    id: 'withdrawal-rate-and-hsa-facts',
    date: RATES_HSA_RELEASE,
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
    date: '2026-10-07',
    title: 'Source checks recorded',
    summary: 'The methodology page began listing source checks with their dates.',
    pages: [{ path: '/methodology', label: 'How We Calculate' }],
  },
];

export function newestUpdateDate(events: readonly UpdateEvent[] = UPDATES): string {
  return events.reduce((max, e) => (e.date > max ? e.date : max), events[0].date);
}

export function updateAnchor(event: UpdateEvent): string {
  return `${event.date}-${event.id}`;
}
