import { sourceList } from '@/lib/data/source-list';

export const GUIDE_PUBLISHED = '2026-07-18';

export const GUIDE_SOURCES = sourceList([
  ['shiller-ie-data', 'Robert Shiller: U.S. stock market data', 'Monthly data behind the withdrawal-rate figures, computed by FIREPath.'],
  ['bengen-1994-jfp-publication', 'Journal of Financial Planning, October 1994', 'Publication of the Bengen article (reprint).'],
  ['aaii-1998-payout-study-design', 'AAII Journal, February 1998', 'Publication of the Trinity Study.'],
  ['irs-early-distribution-tax', 'IRS Topic no. 558', 'Additional tax before 59½, and governmental 457(b) plans.'],
  ['irs-separation-at-55', 'IRS Publication 575', 'Leaving a job in or after the year you turn 55.'],
  ['irs-sepp-duration', 'IRS: Substantially equal periodic payments', 'How long the payments must continue.'],
  ['irs-roth-ira-ordering', 'IRS Publication 590-B', 'Order of Roth IRA withdrawals and the 5-year periods.'],
  ['irs-2027-401k-deferral-limit', 'IRS IR-2026-136', '2027 limits for workplace plans and IRAs, and Roth IRA income ranges.'],
  ['irs-2027-roth-catch-up-wages', 'IRS Notice 2026-66', 'Wage level for Roth catch-up contributions.'],
  ['irs-457b-separate-limit', 'IRS: Salary deferral across two or more plans', 'The separate 457(b) limit.'],
  ['irs-p590a-compensation', 'IRS Publication 590-A', 'Earnings needed for an IRA contribution.'],
  ['irs-2027-hsa-self-only-limit', 'IRS Revenue Procedure 2026-24', '2027 HSA limits.'],
  ['irs-p969-hsa-eligible', 'IRS Publication 969', 'Who can pay into an HSA.'],
  ['ahrq-2025-single-premium', 'AHRQ: MEPS Insurance Component, 2025 national tables', 'Average premiums at private employers and the part workers paid.'],
  ['medicare-gov-start', 'Medicare.gov: When does Medicare coverage start?', 'Medicare from 65.'],
  ['usc-42-415-computation-years', '42 U.S.C. 415', 'Years counted in a Social Security benefit.'],
  ['usc-42-416-retirement-age', '42 U.S.C. 416', 'Full retirement age.'],
  ['usc-42-402-early-claim', '42 U.S.C. 402', 'Reduction for claiming early.'],
  ['ssa-2027-cola', 'Federal Register: Social Security determinations for 2027', '2027 benefit increase and taxable maximum.'],
]);

export const GUIDE_DESCRIPTION = `How to work out your FIRE number, how long 4% has lasted, using a 401(k) before 59½, 2027 limits and health insurance, with ${GUIDE_SOURCES.length} cited sources.`;
