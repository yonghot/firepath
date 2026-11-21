export type LedgerMethod =
  | 'read-html'
  | 'read-pdf'
  | 'read-text'
  | 'read-csv'
  | 'read-xls'
  | 'http-status-only'
  | 'not-read';

export interface LedgerRow {
  id: string;
  claim: string;
  value: number | string;
  unit: string;
  sourceUrl: string;
  retrievedOn: string;
  method: LedgerMethod;
  valueRead: string;
}

export const PRIMARY_PUBLISHER_HOSTS = [
  'irs.gov',
  'ssa.gov',
  'federalregister.gov',
  'govinfo.gov',
  'kff.org',
  'morningstar.com',
  'pages.stern.nyu.edu',
  'bls.gov',
  'federalreserve.gov',
  'fred.stlouisfed.org',
  'shillerdata.com',
  'financialplanningassociation.org',
  'aaii.com',
  'medicare.gov',
  'healthcare.gov',
] as const;

const IRS = 'https://www.irs.gov/newsroom';
const IRS_2026 = `${IRS}/401k-limit-increases-to-24500-for-2026-ira-limit-increases-to-7500`;
const IRS_2027 = `${IRS}/401k-limit-increases-to-25500-for-2027-ira-limit-remains-7500`;
const IRB_2025_21 = 'https://www.irs.gov/irb/2025-21_IRB';
const FR_2026 =
  'https://www.federalregister.gov/documents/2025/11/03/2025-19763/cost-of-living-increase-and-other-determinations-for-2026';
const FR_2027 =
  'https://www.federalregister.gov/documents/2026/10/26/2026-21796/cost-of-living-increase-and-other-determinations-for-2027';
const KFF_2025 = 'https://www.kff.org/health-costs/2025-employer-health-benefits-survey/';
const KFF_2026 = 'https://www.kff.org/health-costs/2026-employer-health-benefits-survey/';
const MS_2026 = 'https://www.morningstar.com/retirement/whats-safe-retirement-withdrawal-rate-2026';
const MS_FINDING =
  'https://www.morningstar.com/retirement/morningstars-retirement-income-research-finding-your-safe-withdrawal-rate';
const NYU = 'https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/histretSP.html';
const FRED_CPI = 'https://fred.stlouisfed.org/graph/fredgraph.csv?id=CPIAUCNS';
const GOVINFO_USC = 'https://www.govinfo.gov/content/pkg/USCODE-2023';

const D_RE_READ = '2026-11-22';
const D_PRIOR = '2026-10-07';

export const SOURCE_LEDGER: readonly LedgerRow[] = [
  {
    id: 'irs-2026-401k-deferral-limit',
    claim: '2026 employee deferral limit for 401(k), 403(b), governmental 457 and TSP',
    value: 24500,
    unit: 'USD',
    sourceUrl: IRS_2026,
    retrievedOn: D_RE_READ,
    method: 'read-html',
    valueRead: 'IR-2025-111, Nov. 13, 2025: "increased to $24,500, up from $23,500 for 2025". Notice 2025-67 named as the technical guidance.',
  },
  {
    id: 'irs-2026-ira-limit',
    claim: '2026 IRA contribution limit',
    value: 7500,
    unit: 'USD',
    sourceUrl: IRS_2026,
    retrievedOn: D_RE_READ,
    method: 'read-html',
    valueRead: 'IR-2025-111: "contributions to an IRA is increased to $7,500 from $7,000".',
  },
  {
    id: 'irs-2026-ira-catch-up-limit',
    claim: '2026 IRA catch-up limit for age 50 and over',
    value: 1100,
    unit: 'USD',
    sourceUrl: IRS_2026,
    retrievedOn: D_RE_READ,
    method: 'read-html',
    valueRead: 'IR-2025-111: "increased to $1,100, up from $1,000 for 2025".',
  },
  {
    id: 'irs-2026-401k-catch-up-limit',
    claim: '2026 catch-up limit for age 50 and over in 401(k), 403(b), governmental 457 and TSP',
    value: 8000,
    unit: 'USD',
    sourceUrl: IRS_2026,
    retrievedOn: D_RE_READ,
    method: 'read-html',
    valueRead: 'IR-2025-111: "increased to $8,000, up from $7,500 for 2025".',
  },
  {
    id: 'irs-2026-401k-super-catch-up-limit',
    claim: '2026 higher catch-up limit for ages 60 to 63 in 401(k), 403(b), governmental 457 and TSP',
    value: 11250,
    unit: 'USD',
    sourceUrl: IRS_2026,
    retrievedOn: D_RE_READ,
    method: 'read-html',
    valueRead: 'IR-2025-111: "this higher catch-up contribution limit remains $11,250 instead of the $8,000".',
  },
  {
    id: 'irs-2027-401k-deferral-limit',
    claim: '2027 employee deferral limit for 401(k), 403(b), governmental 457 and TSP',
    value: 25500,
    unit: 'USD',
    sourceUrl: IRS_2027,
    retrievedOn: D_RE_READ,
    method: 'read-html',
    valueRead: 'IR-2026-136, Nov. 12, 2026: "increased to $25,500, up from $24,500 for 2026". Notice 2026-66 named as the technical guidance.',
  },
  {
    id: 'irs-2027-ira-limit',
    claim: '2027 IRA contribution limit',
    value: 7500,
    unit: 'USD',
    sourceUrl: IRS_2027,
    retrievedOn: D_RE_READ,
    method: 'read-html',
    valueRead: 'IR-2026-136: "limit on annual contributions to an Individual Retirement Account remains $7,500".',
  },
  {
    id: 'irs-2027-ira-catch-up-limit',
    claim: '2027 IRA catch-up limit for age 50 and over',
    value: 1100,
    unit: 'USD',
    sourceUrl: IRS_2027,
    retrievedOn: D_RE_READ,
    method: 'read-html',
    valueRead: 'IR-2026-136: "remains $1,100".',
  },
  {
    id: 'irs-2027-401k-catch-up-limit',
    claim: '2027 catch-up limit for age 50 and over in 401(k), 403(b), governmental 457 and TSP',
    value: 8500,
    unit: 'USD',
    sourceUrl: IRS_2027,
    retrievedOn: D_RE_READ,
    method: 'read-html',
    valueRead: 'IR-2026-136: "increased to $8,500, up from $8,000 for 2026".',
  },
  {
    id: 'irs-2027-401k-super-catch-up-limit',
    claim: '2027 higher catch-up limit for ages 60 to 63 in 401(k), 403(b), governmental 457 and TSP',
    value: 11750,
    unit: 'USD',
    sourceUrl: IRS_2027,
    retrievedOn: D_RE_READ,
    method: 'read-html',
    valueRead: 'IR-2026-136: "For 2027, this higher catch-up contribution limit is $11,750 instead of the $8,500".',
  },
  {
    id: 'irs-2026-hsa-self-only-limit',
    claim: '2026 HSA annual contribution limit, self-only coverage',
    value: 4400,
    unit: 'USD',
    sourceUrl: IRB_2025_21,
    retrievedOn: D_RE_READ,
    method: 'read-html',
    valueRead: 'Internal Revenue Bulletin 2025-21, Rev. Proc. 2025-19 section 2.01(1): "For calendar year 2026 ... self-only coverage ... is $4,400".',
  },
  {
    id: 'irs-2026-hsa-family-limit',
    claim: '2026 HSA annual contribution limit, family coverage',
    value: 8750,
    unit: 'USD',
    sourceUrl: IRB_2025_21,
    retrievedOn: D_RE_READ,
    method: 'read-html',
    valueRead: 'Internal Revenue Bulletin 2025-21, Rev. Proc. 2025-19 section 2.01(1): "family coverage ... is $8,750".',
  },
  {
    id: 'usc-26-223-hsa-catch-up',
    claim: 'HSA additional contribution amount for individuals age 55 or older',
    value: 1000,
    unit: 'USD',
    sourceUrl: `${GOVINFO_USC}-title26/html/USCODE-2023-title26-subtitleA-chap1-subchapB-partVII-sec223.htm`,
    retrievedOn: D_RE_READ,
    method: 'read-html',
    valueRead: '26 U.S.C. 223(b)(3)(B) table: "2009 and thereafter $1,000".',
  },
  {
    id: 'ssa-2026-cola',
    claim: '2026 Social Security cost-of-living increase',
    value: 2.8,
    unit: 'percent',
    sourceUrl: FR_2026,
    retrievedOn: D_RE_READ,
    method: 'read-text',
    valueRead: 'Federal Register 2025-19763, published 2025-11-03, SSA notice: "there will be a 2.8 percent cost-of-living increase in Social Security benefits effective December 2025". ssa.gov returned HTTP 403 (Access Denied) to automated GET on 2026-11-22.',
  },
  {
    id: 'ssa-2026-wage-base',
    claim: '2026 OASDI contribution and benefit base (taxable wage base)',
    value: 184500,
    unit: 'USD',
    sourceUrl: FR_2026,
    retrievedOn: D_RE_READ,
    method: 'read-text',
    valueRead: 'Federal Register 2025-19763: "contribution and benefit base will be $184,500 for remuneration paid in 2026".',
  },
  {
    id: 'ssa-2027-cola',
    claim: '2027 Social Security cost-of-living increase',
    value: 3.6,
    unit: 'percent',
    sourceUrl: FR_2027,
    retrievedOn: D_RE_READ,
    method: 'read-text',
    valueRead: 'Federal Register 2026-21796, published 2026-10-26, SSA notice: "there will be a 3.6 percent cost-of-living increase in Social Security benefits effective December 2026".',
  },
  {
    id: 'ssa-2027-wage-base',
    claim: '2027 OASDI contribution and benefit base (taxable wage base)',
    value: 192300,
    unit: 'USD',
    sourceUrl: FR_2027,
    retrievedOn: D_RE_READ,
    method: 'read-text',
    valueRead: 'Federal Register 2026-21796: "contribution and benefit base will be $192,300 for remuneration paid in 2027".',
  },
  {
    id: 'usc-26-3101-oasdi-employee-rate',
    claim: 'OASDI tax rate on employee wages',
    value: 6.2,
    unit: 'percent',
    sourceUrl: `${GOVINFO_USC}-title26/html/USCODE-2023-title26-subtitleC-chap21-subchapA-sec3101.htm`,
    retrievedOn: D_RE_READ,
    method: 'read-html',
    valueRead: '26 U.S.C. 3101(a): "a tax equal to 6.2 percent of the wages".',
  },
  {
    id: 'usc-26-3111-oasdi-employer-rate',
    claim: 'OASDI tax rate on employer wages paid',
    value: 6.2,
    unit: 'percent',
    sourceUrl: `${GOVINFO_USC}-title26/html/USCODE-2023-title26-subtitleC-chap21-subchapB-sec3111.htm`,
    retrievedOn: D_RE_READ,
    method: 'read-html',
    valueRead: '26 U.S.C. 3111(a): "an excise tax ... equal to 6.2 percent of the wages".',
  },
  {
    id: 'oasdi-combined-rate',
    claim: 'Combined employee and employer OASDI rate shown as the Social Security payroll tax',
    value: 12.4,
    unit: 'percent',
    sourceUrl: `${GOVINFO_USC}-title26/html/USCODE-2023-title26-subtitleC-chap21-subchapA-sec3101.htm`,
    retrievedOn: D_RE_READ,
    method: 'read-html',
    valueRead: 'Sum derived here: 6.2 (26 U.S.C. 3101(a)) + 6.2 (26 U.S.C. 3111(a)) = 12.4.',
  },
  {
    id: 'kff-2025-single-coverage-cost',
    claim: '2025 average annual cost of employer-sponsored health coverage, single coverage',
    value: 9325,
    unit: 'USD',
    sourceUrl: KFF_2025,
    retrievedOn: D_RE_READ,
    method: 'read-html',
    valueRead: '27th Employer Health Benefits Survey: "$9,325 for single coverage and $26,993 for family coverage" in 2025.',
  },
  {
    id: 'kff-2025-family-coverage-cost',
    claim: '2025 average annual cost of employer-sponsored health coverage, family coverage',
    value: 26993,
    unit: 'USD',
    sourceUrl: KFF_2025,
    retrievedOn: D_RE_READ,
    method: 'read-html',
    valueRead: 'Same sentence as kff-2025-single-coverage-cost.',
  },
  {
    id: 'kff-2026-single-coverage-cost',
    claim: '2026 average annual cost of employer-sponsored health coverage, single coverage',
    value: 9804,
    unit: 'USD',
    sourceUrl: KFF_2026,
    retrievedOn: D_RE_READ,
    method: 'read-html',
    valueRead: '28th Employer Health Benefits Survey, page published 2026-10-22: "$9,804 for single coverage and $28,303 for family coverage" in 2026.',
  },
  {
    id: 'kff-2026-family-coverage-cost',
    claim: '2026 average annual cost of employer-sponsored health coverage, family coverage',
    value: 28303,
    unit: 'USD',
    sourceUrl: KFF_2026,
    retrievedOn: D_RE_READ,
    method: 'read-html',
    valueRead: 'Same sentence as kff-2026-single-coverage-cost.',
  },
  {
    id: 'morningstar-2026-swr',
    claim: 'Morningstar base-case safe starting withdrawal rate, report published Dec. 2025',
    value: 3.9,
    unit: 'percent',
    sourceUrl: MS_2026,
    retrievedOn: D_RE_READ,
    method: 'read-html',
    valueRead: 'Article dated Dec 3, 2025. "Is 3.9% the New 4.0%?" Base case for a new retiree, 30-year horizon, 90% probability of success. "up slightly from the starting safe withdrawal percentage of 3.7% we estimated in last year\'s report" (3.3% in 2021, 3.8% in 2022, 4.0% in 2023). Spending flexibility: "can start with a withdrawal rate of nearly 6%".',
  },
  {
    id: 'morningstar-finding-swr',
    claim: 'Morningstar starting withdrawal rate series 2023, 2024 and latest',
    value: '4.0 (2023), 3.7 (2024), 3.9 (latest)',
    unit: 'percent',
    sourceUrl: MS_FINDING,
    retrievedOn: D_RE_READ,
    method: 'read-html',
    valueRead: 'Article dated Feb 18, 2026: "In 2022, we estimated a 3.8% starting withdrawal rate ... In 2023 ... 4.0%. In 2024, we estimated 3.7% ... Our latest estimate is a 3.9% starting withdrawal rate."',
  },
  {
    id: 'nyu-histretsp',
    claim: 'Long-run nominal U.S. stock return, 1928 to 2025, derived from the NYU Stern table',
    value: 10.02,
    unit: 'percent per year',
    sourceUrl: NYU,
    retrievedOn: D_RE_READ,
    method: 'read-html',
    valueRead: 'Page marked "Updated: January 5, 2026". Cumulative value of $100 invested at the start of 1928 in S&P 500 including dividends: $1,157,598.95 at the end of 2025. Derived here: (1,157,598.95 / 100)^(1/98) - 1 = 10.02% a year, nominal, 98 years.',
  },
  {
    id: 'fred-cpiaucns-1913-01',
    claim: 'CPI-U, not seasonally adjusted, index level January 1913',
    value: 9.8,
    unit: 'index 1982-84=100',
    sourceUrl: FRED_CPI,
    retrievedOn: D_RE_READ,
    method: 'read-csv',
    valueRead: 'CPIAUCNS observation 1913-01-01 = 9.800 (series begins 1913-01, last observation 2026-10).',
  },
  {
    id: 'fred-cpiaucns-2026-01',
    claim: 'CPI-U, not seasonally adjusted, index level January 2026',
    value: 325.252,
    unit: 'index 1982-84=100',
    sourceUrl: FRED_CPI,
    retrievedOn: D_RE_READ,
    method: 'read-csv',
    valueRead: 'CPIAUCNS observation 2026-01-01 = 325.252.',
  },
  {
    id: 'fred-cpiaucns-cagr-1913-2026',
    claim: 'Compound annual U.S. consumer price change, January 1913 to January 2026',
    value: 3.15,
    unit: 'percent per year',
    sourceUrl: FRED_CPI,
    retrievedOn: D_RE_READ,
    method: 'read-csv',
    valueRead: 'Derived here: (325.252 / 9.8)^(1/113) - 1 = 3.15% a year over 113 years.',
  },
  {
    id: 'fed-longer-run-inflation-goal',
    claim: 'Federal Reserve longer-run inflation goal',
    value: 2,
    unit: 'percent',
    sourceUrl: 'https://www.federalreserve.gov/faqs/economy_14400.htm',
    retrievedOn: D_RE_READ,
    method: 'read-html',
    valueRead: 'Page title: "Why does the Federal Reserve aim for inflation of 2 percent over the longer run?"',
  },
  {
    id: 'bengen-1994-jfp-publication',
    claim: 'Bengen withdrawal-rate research appeared in the October 1994 issue of the Journal of Financial Planning',
    value: '1994-10',
    unit: 'issue',
    sourceUrl:
      'https://www.financialplanningassociation.org/sites/default/files/2021-04/MAR04%20Determining%20Withdrawal%20Rates%20Using%20Historical%20Data.pdf',
    retrievedOn: D_RE_READ,
    method: 'read-pdf',
    valueRead: 'FPA Journal "The Best of 25 Years" reprint, editor note: research "published in the October 1994 issue of the Journal". The reprint holds the discussion and charts; the 4% figure and the 1926 50/50 test were not found in its extracted text.',
  },
  {
    id: 'aaii-1998-payout-study-design',
    claim: 'AAII Journal Feb. 1998 payout-period study: design of the historical test',
    value: '1926-1995; payout periods 15, 20, 25, 30 years; stock shares 100/75/50/25/0 percent',
    unit: 'text',
    sourceUrl: 'https://www.aaii.com/journal/article/retirement-savings-choosing-a-withdrawal-rate-that-is-sustainable',
    retrievedOn: D_RE_READ,
    method: 'read-html',
    valueRead: 'Article text: S&P 500 and long-term high-grade corporate bonds, returns from 1926 to 1995, payout periods 15, 20, 25 and 30 years, allocations 100% stocks, 75/25, 50/50, 25/75 and 100% bonds, success = ending value above $0; no taxes or transaction costs.',
  },
  {
    id: 'aaii-1998-table-1',
    claim: 'AAII Journal Feb. 1998 Table 1 success rates by withdrawal rate and allocation',
    value: 'not read',
    unit: 'text',
    sourceUrl: 'https://www.aaii.com/journal/article/retirement-savings-choosing-a-withdrawal-rate-that-is-sustainable',
    retrievedOn: D_RE_READ,
    method: 'not-read',
    valueRead: 'The table is an image on the page; no cell text is available. No success rate from this study is printed on the site.',
  },
  {
    id: 'medicare-gov-start',
    claim: 'Medicare Initial Enrollment Period begins around the 65th birthday',
    value: 65,
    unit: 'years of age',
    sourceUrl: 'https://www.medicare.gov/basics/get-started-with-medicare/sign-up/when-does-medicare-coverage-start',
    retrievedOn: D_RE_READ,
    method: 'read-html',
    valueRead: 'Page "When does Medicare coverage start?": first chance to sign up is "Generally, when you turn 65"; Initial Enrollment Period lasts 7 months, starting 3 months before you turn 65 and ending 3 months after the month you turn 65.',
  },
  {
    id: 'ussc-426-ssa-226',
    claim: 'Hospital insurance entitlement for individuals who have attained age 65, Social Security Act section 226',
    value: 65,
    unit: 'years of age',
    sourceUrl: `${GOVINFO_USC}-title42/html/USCODE-2023-title42-chap7-subchapII-sec426.htm`,
    retrievedOn: D_RE_READ,
    method: 'read-html',
    valueRead: '42 U.S.C. 426(a) "Individuals over 65 years": every individual who "has attained age 65" and meets the listed insurance-status conditions.',
  },
  {
    id: 'healthcare-gov-retirees',
    claim: 'Losing job-based coverage qualifies for a Special Enrollment Period; enrolled retiree coverage blocks Marketplace savings',
    value: 'Special Enrollment Period',
    unit: 'text',
    sourceUrl: 'https://www.healthcare.gov/retirees/',
    retrievedOn: D_RE_READ,
    method: 'read-html',
    valueRead: 'Page text: "Losing health coverage qualifies you for a Special Enrollment Period"; the retiree-coverage section states that enrolled retiree coverage rules out income-based Marketplace savings.',
  },
  {
    id: 'kff-ehbs-2025-page',
    claim: 'KFF 2025 Employer Health Benefits Survey page exists',
    value: 200,
    unit: 'HTTP status',
    sourceUrl: KFF_2025,
    retrievedOn: D_PRIOR,
    method: 'http-status-only',
    valueRead: 'HTTP 200 on 2026-10-07. The values were read on 2026-11-22 (rows kff-2025-single-coverage-cost and kff-2025-family-coverage-cost).',
  },
  {
    id: 'irs-announced-2022',
    claim: 'IRS announced 2023 retirement limits on Oct. 21, 2022',
    value: '2022-10-21',
    unit: 'date',
    sourceUrl: `${IRS}/401k-limit-increases-to-22500-for-2023-ira-limit-rises-to-6500`,
    retrievedOn: D_PRIOR,
    method: 'read-html',
    valueRead: 'HTTP 200. Release line IR-2022-188, October 21, 2022.',
  },
  {
    id: 'irs-announced-2023',
    claim: 'IRS announced 2024 retirement limits on Nov. 1, 2023',
    value: '2023-11-01',
    unit: 'date',
    sourceUrl: `${IRS}/401k-limit-increases-to-23000-for-2024-ira-limit-rises-to-7000`,
    retrievedOn: D_PRIOR,
    method: 'read-html',
    valueRead: 'HTTP 200. Release line IR-2023-203, Nov. 1, 2023.',
  },
  {
    id: 'irs-announced-2024',
    claim: 'IRS announced 2025 retirement limits on Nov. 1, 2024',
    value: '2024-11-01',
    unit: 'date',
    sourceUrl: `${IRS}/401k-limit-increases-to-23500-for-2025-ira-limit-remains-7000`,
    retrievedOn: D_PRIOR,
    method: 'read-html',
    valueRead: 'HTTP 200. Release line IR-2024-285, Nov. 1, 2024.',
  },
  {
    id: 'irs-announced-2025',
    claim: 'IRS announced 2026 retirement limits on Nov. 13, 2025',
    value: '2025-11-13',
    unit: 'date',
    sourceUrl: IRS_2026,
    retrievedOn: D_RE_READ,
    method: 'read-html',
    valueRead: 'Release line IR-2025-111, Nov. 13, 2025.',
  },
  {
    id: 'irs-announced-2026',
    claim: 'IRS announced 2027 retirement limits on Nov. 12, 2026',
    value: '2026-11-12',
    unit: 'date',
    sourceUrl: IRS_2027,
    retrievedOn: D_RE_READ,
    method: 'read-html',
    valueRead: 'Release line IR-2026-136, Nov. 12, 2026.',
  },
  {
    id: 'napa-2024-swr',
    claim: 'NAPA Net report on Morningstar 2024 revision (listed by title only)',
    value: 'not read',
    unit: 'text',
    sourceUrl: 'https://www.napa-net.org/news/2024/12/morningstar-revises-safe-starting-withdrawal-rate/',
    retrievedOn: D_RE_READ,
    method: 'not-read',
    valueRead: 'HTTP 403 (Cloudflare "Just a moment" challenge) to automated GET. No figure is attributed to this page.',
  },
  {
    id: 'jpm-ltcma',
    claim: 'J.P. Morgan Long-Term Capital Market Assumptions (listed for context only)',
    value: 200,
    unit: 'HTTP status',
    sourceUrl: 'https://am.jpmorgan.com/us/en/asset-management/institutional/insights/portfolio-insights/ltcma/',
    retrievedOn: D_RE_READ,
    method: 'http-status-only',
    valueRead: 'HTTP 200. No assumption was read from the page. No figure is attributed to this page.',
  },
  {
    id: 'shiller-ie-data',
    claim: 'Robert J. Shiller, U.S. stock market data (ie_data.xls): S&P Composite price, dividend, CPI, 10-year rate',
    value: '89c5c210ae1ddd9b22bd2ad1d732ace653675060babf29891d7bd54526f506d7',
    unit: 'sha256 of file read',
    sourceUrl: 'https://shillerdata.com/',
    retrievedOn: '2026-11-22',
    method: 'read-xls',
    valueRead: 'Coverage 1871-01 to 2026-09 (rows with price, dividend, CPI and rate present). Used by the safe withdrawal rate backtest; the file is read locally by scripts/swr-backtest-build.mjs and is not committed.',
  },
  {
    id: 'fred-gs10-crosscheck',
    claim: 'FRED GS10, 10-year Treasury constant maturity rate (cross-check only)',
    value: '018e609eb98c52ec8d2cf0ea9f8e1450c24974c31cca455cc19717a77703af78',
    unit: 'sha256 of file read',
    sourceUrl: 'https://fred.stlouisfed.org/graph/fredgraph.csv?id=GS10',
    retrievedOn: '2026-11-22',
    method: 'read-csv',
    valueRead: 'Coverage 1953-04 to 2026-10. Used by the safe withdrawal rate backtest; the file is read locally by scripts/swr-backtest-build.mjs and is not committed.',
  },
  {
    id: 'fred-cpiaucns-crosscheck',
    claim: 'FRED CPIAUCNS, CPI-U not seasonally adjusted (cross-check only)',
    value: '0e1fc35d62c4b76698418b4e6a8f259ca23407a52bf3f5971597afe0388cadfc',
    unit: 'sha256 of file read',
    sourceUrl: 'https://fred.stlouisfed.org/graph/fredgraph.csv?id=CPIAUCNS',
    retrievedOn: '2026-11-22',
    method: 'read-csv',
    valueRead: 'Coverage 1913-01 to 2026-10. Used by the safe withdrawal rate backtest; the file is read locally by scripts/swr-backtest-build.mjs and is not committed.',
  },
  {
    id: 'shiller-redistribution-terms',
    claim: 'Redistribution terms for the Shiller data file',
    value: 'not stated',
    unit: 'text',
    sourceUrl: 'https://shillerdata.com/',
    retrievedOn: '2026-11-22',
    method: 'read-html',
    valueRead: 'The shillerdata.com page carries a disclaimer on accuracy and use and states no redistribution or reuse terms. The monthly input series is therefore not committed; only the result tables derived from it are.',
  },
];

const BY_ID = new Map(SOURCE_LEDGER.map((row) => [row.id, row]));

export function isReadMethod(method: LedgerMethod): boolean {
  return method.startsWith('read-');
}

export function ledgerRow(id: string): LedgerRow {
  const row = BY_ID.get(id);
  if (!row) throw new Error(`source ledger: unknown id ${id}`);
  return row;
}

export function ledgerRead(id: string): LedgerRow {
  const row = ledgerRow(id);
  if (!isReadMethod(row.method)) throw new Error(`source ledger: ${id} is ${row.method} and cannot feed a printed value`);
  return row;
}

export function ledgerNumber(id: string): number {
  const { value } = ledgerRead(id);
  if (typeof value !== 'number') throw new Error(`source ledger: ${id} is not numeric`);
  return value;
}

export function cagrPercent(startIndex: number, endIndex: number, years: number): number {
  return ((endIndex / startIndex) ** (1 / years) - 1) * 100;
}

export function ledgerSourceChecks(): Record<string, { date: string }> {
  return Object.fromEntries(SOURCE_LEDGER.filter((row) => isReadMethod(row.method)).map((row) => [row.id, { date: row.retrievedOn }]));
}

const DOC_HEADER = `# Source checks

Generated from \`src/lib/data/source-ledger.ts\` (K38). A page may say a figure was checked against a source only when its row below has a read method, the source URL, the retrieval date and the value read. Rows with method \`not-read\` or \`http-status-only\` feed no printed number.

| id | source | retrieved | method | value read | how the site uses it |
|---|---|---|---|---|---|
`;

const DOC_FOOTER = `
Rows that are not listed here (for example the 3% inflation default, the 4% safe withdrawal rate default and the 15% volatility default) are FIREPath assumptions with no source check on record. The site must not describe them as verified.
`;

const cell = (text: string): string => text.replace(/\|/g, '/').replace(/\s+/g, ' ');

export function renderLedgerMarkdown(rows: readonly LedgerRow[] = SOURCE_LEDGER): string {
  const body = rows
    .map((r) => `| ${r.id} | ${r.sourceUrl} | ${r.retrievedOn} | ${r.method} | ${cell(r.valueRead)} | ${cell(r.claim)} |`)
    .join('\n');
  return `${DOC_HEADER}${body}\n${DOC_FOOTER}`;
}
