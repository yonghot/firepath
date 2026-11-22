// src/app/(main)/fire-guide/content.ts
// 오리지널 편집 가이드 콘텐츠 (2026, 웹검색으로 확인된 공식 출처 기반, 템플릿 아님).
// LaunchCostCalc의 /how-to-start-an-llc 모델(커밋 2746a0a)을 구조적으로 복제.
// AdSense "저가치 콘텐츠" 판정 대응 (부속U U-02). 모든 사실은 GUIDE_SOURCES 출처,
// 변동 항목은 페이지 상 "verify at {official source}"로 프레이밍 — 날조 없음.

import { formatAnnouncedOn, formatDollars, getHsaLimits, getRetirementLimitsState } from '@/lib/data/retirement-limits';
import { ledgerNumber } from '@/lib/data/source-ledger';
import { calculateFIRE } from '@/lib/engine/fire-calculator';
import { DEFAULT_INPUT } from '@/constants/fire-defaults';
import { savingsRateSentence } from '@/lib/seo/reach-sensitivity';
import { backtestSafemaxLine } from '@/lib/data/swr-backtest';

const DEFAULT_RESULTS = calculateFIRE(DEFAULT_INPUT).results;
const reach = (type: keyof typeof DEFAULT_RESULTS) => DEFAULT_RESULTS[type].reachAge ?? '80+';

const { ssa, irs } = getRetirementLimitsState();
const SS = ssa.current;
const IRS = irs.current.data;
const IRS_YEAR = irs.current.year;
const HSA = getHsaLimits();
const $ = formatDollars;
const PAYROLL_RATE = `${ledgerNumber('oasdi-combined-rate')}%`;
const KFF_SINGLE = $(ledgerNumber('kff-2026-single-coverage-cost'));
const KFF_FAMILY = $(ledgerNumber('kff-2026-family-coverage-cost'));
const SS_YEAR = SS.year;
const COLA = `${SS.data.colaPercent}%`;
const WAGE_BASE = formatDollars(SS.data.taxableWageBase);

export interface GuideSection {
  heading: string;
  prose: string;
  bullets?: string[];
  /** Optional marker used by page.tsx to splice a live-computed data block right after this section. */
  key?: string;
}
export interface GuideFact { fact: string; detail: string; sourceUrl: string; }
export interface GuideSource { name: string; url: string; }

export const GUIDE_PUBLISHED = '2026-07-18';

export const GUIDE_FACTS: GuideFact[] = [
  {
    fact: 'The 4% rule is associated with a 1994 study and is not a law of nature',
    detail:
      "William Bengen's research on withdrawal rates from historical data was published in the October 1994 issue of the Journal of Financial Planning. The Trinity Study (AAII Journal, February 1998) tested payout periods of 15 to 30 years against U.S. stock and corporate bond returns for 1926 to 1995.",
    sourceUrl: 'https://www.financialplanningassociation.org/sites/default/files/2021-04/MAR04%20Determining%20Withdrawal%20Rates%20Using%20Historical%20Data.pdf',
  },
  {
    fact: 'Updated research puts a base-case safe withdrawal rate at 3.9%, not 4%',
    detail:
      "Morningstar's latest State of Retirement Income research puts the base-case safe starting withdrawal rate at 3.9% (up from 3.7% in the previous year's report) for a 30-year horizon with a 90% probability of success. Retirees willing to tolerate some fluctuation in their spending can start with a withdrawal rate of nearly 6%.",
    sourceUrl: 'https://www.morningstar.com/retirement/whats-safe-retirement-withdrawal-rate-2026',
  },
  {
    fact: `The ${IRS_YEAR} 401(k) limit is ${$(IRS.deferralLimit)}; the IRA limit is ${$(IRS.iraLimit)}`,
    detail:
      `For ${IRS_YEAR}, the IRS set the 401(k)/403(b)/governmental 457/TSP employee deferral limit at ${$(IRS.deferralLimit)} and the IRA contribution limit at ${$(IRS.iraLimit)}. Workers who turn 60-63 in ${IRS_YEAR} get a special "super catch-up" of ${$(IRS.superCatchUp6063)} instead of the standard ${$(IRS.catchUp50)} catch-up.`,
    sourceUrl: IRS.sourceUrl,
  },
  {
    fact: `${HSA.year} HSA limits are ${$(HSA.selfOnly)} self-only / ${$(HSA.family)} family`,
    detail:
      `IRS ${HSA.revProc} set the ${HSA.year} HSA contribution limits at ${$(HSA.selfOnly)} for self-only coverage and ${$(HSA.family)} for family coverage. HSAs are triple-tax-advantaged (pre-tax in, tax-free growth, tax-free for medical costs).`,
    sourceUrl: HSA.sourceUrl,
  },
  {
    fact: `Social Security's ${SS_YEAR} COLA is ${COLA}; the taxable wage base is ${WAGE_BASE}`,
    detail: `The Social Security Administration announced a ${COLA} cost-of-living adjustment effective December ${SS_YEAR - 1} (published in the Federal Register ${formatAnnouncedOn(SS.data.publishedOn)}), and the taxable wage base — the income ceiling for the ${PAYROLL_RATE} Social Security payroll tax — rose to ${WAGE_BASE}.`,
    sourceUrl: SS.data.colaSourceUrl,
  },
  {
    fact: `The average employer family health plan cost ${KFF_FAMILY}/year in 2026`,
    detail:
      `KFF's 2026 Employer Health Benefits Survey found average annual premiums of ${KFF_SINGLE} for single coverage and ${KFF_FAMILY} for family coverage. These are survey averages for employer-sponsored plans.`,
    sourceUrl: 'https://www.kff.org/health-costs/2026-employer-health-benefits-survey/',
  },
  {
    fact: 'Early retirees can buy ACA Marketplace coverage and may qualify for subsidies',
    detail:
      "Leaving a job — even voluntarily, to retire early — triggers a Marketplace Special Enrollment Period. Premium tax credits depend on income and household size, but enrolling in an employer's retiree health plan instead makes you ineligible for Marketplace subsidies, so it's worth pricing both before deciding.",
    sourceUrl: 'https://www.healthcare.gov/retirees/',
  },
  {
    fact: 'Long-term wealth building combines regular contributions and compounding',
    detail:
      "Investor.gov (the SEC's investor-education site) frames long-term wealth building as regular contributions plus time producing compound growth — the compounding used in the calculator's projections (see Methodology).",
    sourceUrl: 'https://www.investor.gov/introduction-investing/investing-basics/glossary/compound-interest',
  },
];

export const GUIDE_SECTIONS: GuideSection[] = [
  {
    heading: 'What FIRE Actually Means (and What This Guide Covers)',
    prose:
      "FIRE stands for Financial Independence, Retire Early: saving and investing aggressively enough that your portfolio's returns cover your living expenses indefinitely, well before a traditional retirement age. It isn't one fixed number or one fixed age — \"FIRE\" splits into several distinct strategies (Lean, Regular, Fat, Coast, Barista) that trade off how much you cut spending, how early you stop contributing, and how much part-time income you keep. This guide walks through where the movement's core math comes from, how to compute your own FIRE number, what's changed in the underlying research since the original 4% rule, and the practical questions — savings rate, taxes, healthcare, Social Security — that determine whether a FIRE plan actually survives contact with 30+ years of real life.",
    bullets: [
      'This page is educational information, not personalized financial, tax, or legal advice — FIRE planning depends heavily on your own numbers, timeline, and risk tolerance.',
      'Regulatory figures below name their official source and year; confirm the current-year figure before acting on it.',
      'For a plan built around your own numbers, use the calculator above; for personalized guidance, consult a licensed, fee-only financial advisor.',
    ],
  },
  {
    heading: 'The 4% Rule and the Research Cited for It',
    prose:
      'The "4% rule" is associated with William Bengen\'s research on withdrawal rates from historical data, published in the October 1994 issue of the Journal of Financial Planning. The Trinity Study, published in the AAII Journal in February 1998, tested payout periods of 15 to 30 years against U.S. stock and corporate bond returns for 1926 to 1995 at stock shares of 100, 75, 50, 25 and 0 percent, and counted a portfolio as a success when its ending value stayed above $0. The two are separate pieces of research. FIREPath does not reprint either study\'s withdrawal-rate figures; the 4% default is a FIREPath assumption.',
    bullets: [
      'Bengen: research published in the October 1994 issue of the Journal of Financial Planning.',
      'Trinity Study (1998): a separate analysis of success rates across stock/bond allocations and payout periods of 15 to 30 years.',
    ],
  },
  {
    heading: 'The 5 FIRE Types: Lean, Regular, Fat, Coast, and Barista',
    prose:
      'FIRE targets use the same formula — annual expenses divided by a safe withdrawal rate — with a different multiplier applied to expenses depending on the lifestyle you\'re targeting. Lean FIRE targets 60% of your current expenses (a reduced spending assumption); Regular FIRE targets 100% (your current lifestyle, unchanged); Fat FIRE targets 150% (a larger spending assumption); Barista FIRE targets 50%, with part-time work covering the rest; and Coast FIRE is structurally different — instead of a percentage of expenses, it\'s the amount that, left untouched, compounds to your full Regular FIRE target by a chosen retirement age, at which point you can stop contributing new savings entirely.',
    bullets: [
      'Lean FIRE — 60% of expenses. Regular FIRE — 100%. Fat FIRE — 150%. Barista FIRE — 50% plus part-time income.',
      'Coast FIRE — a discounted "seed" amount computed from the Fisher real-return formula, not a flat multiplier.',
      'See the full breakdown, formulas, and worked examples for each type on the FIRE Types page.',
    ],
    key: 'fire-types-link',
  },
  {
    heading: 'How to Calculate Your Own FIRE Number',
    prose:
      'The core formula is simple: FIRE target = annual expenses ÷ safe withdrawal rate. At an example of $40,000/year in expenses and a 4% SWR, that\'s $40,000 ÷ 0.04 = $1,000,000 for Regular FIRE — the "25× expenses" shorthand is the reciprocal of 4% (1 ÷ 0.04 = 25). From there, the harder question is how long it takes to reach that number, which depends on your current net worth, your annual savings, and your expected real (inflation-adjusted) return. The real return is computed as (1 + nominal return) ÷ (1 + inflation) − 1; year by year, your portfolio grows by that real return and then adds your annual savings, compounding until it crosses your target.',
    bullets: [
      'Target = annual expenses ÷ safe withdrawal rate (the "25× expenses" rule at a 4% SWR).',
      'Real return = (1 + nominal return) ÷ (1 + inflation) − 1 — this is what actually drives year-by-year compounding.',
      'Plug your own age, income, expenses, and savings rate into the calculator above to see your exact target and reach age for all 5 FIRE types at once.',
    ],
    key: 'calc-link',
  },
  {
    heading: 'Beyond 4%: What Newer Withdrawal-Rate Research Shows',
    prose:
      "Morningstar's State of Retirement Income research puts the base-case starting withdrawal rate at 4.0% in 2023, 3.7% in 2024 and 3.9% in its latest edition. That base case is for a new retiree with a 30-year horizon and a 90% probability of success. Morningstar's research says retirees willing to tolerate some fluctuation in their spending can start with a withdrawal rate of nearly 6%.",
    bullets: [
      "Morningstar's base-case safe withdrawal rate: 4.0% (2023) → 3.7% (2024) → 3.9% (2025/2026) — not a fixed number.",
      'Retirees willing to tolerate some fluctuation in spending can start with a withdrawal rate of nearly 6%, per the same research.',
      'The default SWR in this calculator is 4%, a FIREPath assumption; use the SWR slider (2%-6%) to model a more conservative or more flexible assumption.',
      backtestSafemaxLine(),
    ],
    key: 'swr-backtest-link',
  },
  {
    heading: 'Sequence-of-Returns Risk: The Danger Zone Around Retirement',
    prose:
      "Sequence-of-returns risk is the risk that the order in which returns arrive affects the outcome. Two retirees with identical average returns over 30 years can have different outcomes if one hits a market crash in year one of retirement and the other hits it in year twenty.",
    bullets: [
      'Sequence risk is about when losses happen relative to withdrawals.',
    ],
  },
  {
    heading: 'Reach-Age Sensitivity: Savings Rate and Other Inputs',
    prose:
      `${savingsRateSentence()} The first table changes only the savings rate; the second changes one input at a time and holds the others at the defaults.`,
    key: 'savings-rate',
  },
  {
    heading: `Where to Put Your Money: ${IRS_YEAR} Retirement Account Limits`,
    prose:
      `For ${IRS_YEAR}, the IRS set the 401(k)/403(b)/governmental 457/TSP employee deferral limit at ${$(IRS.deferralLimit)} and the IRA limit at ${$(IRS.iraLimit)}. Workers turning 60-63 in a given year can use a higher catch-up: instead of the standard ${$(IRS.catchUp50)} catch-up, they get a "super catch-up" of ${$(IRS.superCatchUp6063)} for ${IRS_YEAR}. HSAs — technically a healthcare account, not a retirement account — carry their own ${HSA.year} limits of ${$(HSA.selfOnly)} (self-only) / ${$(HSA.family)} (family) and are triple-tax-advantaged (pre-tax contributions, tax-free growth, tax-free withdrawals for qualified medical expenses).`,
    bullets: [
      `${IRS_YEAR}: 401(k)/403(b)/457/TSP limit ${$(IRS.deferralLimit)}; standard 50+ catch-up up to ${$(IRS.catchUp50)}; ages 60-63 "super catch-up" ${$(IRS.superCatchUp6063)}.`,
      `${IRS_YEAR}: Traditional/Roth IRA limit ${$(IRS.iraLimit)}; 50+ catch-up adds ${$(IRS.iraCatchUp50)}.`,
      `${HSA.year}: HSA limit ${$(HSA.selfOnly)} self-only / ${$(HSA.family)} family; 55+ catch-up adds ${$(HSA.catchUp55)} (fixed amount in 26 U.S.C. 223(b)(3)).`,
      'These figures adjust annually via IRS cost-of-living notices — confirm the current year at irs.gov before contributing.',
    ],
  },
  {
    heading: 'Social Security and FIRE: What Early Retirees Should Know',
    prose:
      `Two Social Security figures are set for each year: the cost-of-living adjustment (COLA), which raised benefits ${COLA} for ${SS_YEAR}, and the taxable wage base (${WAGE_BASE} for ${SS_YEAR}) — the income ceiling above which the ${PAYROLL_RATE} Social Security payroll tax no longer applies.`,
    bullets: [
      `${SS_YEAR} COLA: ${COLA} benefit increase, effective December ${SS_YEAR - 1} per the Federal Register notice.`,
      `${SS_YEAR} taxable wage base: ${WAGE_BASE} — the income ceiling for the ${PAYROLL_RATE} Social Security payroll tax.`,
      "Benefit estimates and claiming-age trade-offs are highly individual — check your own record at ssa.gov rather than using a generic average.",
    ],
  },
  {
    heading: 'The Healthcare Bridge: Paying for Insurance Before Medicare',
    prose:
      `Leaving a job can end employer-sponsored coverage years before Medicare eligibility at 65. KFF's 2026 Employer Health Benefits Survey found average annual premiums of ${KFF_SINGLE} for single coverage and ${KFF_FAMILY} for family coverage — survey averages for employer-sponsored plans. Losing job-based coverage qualifies for an ACA Marketplace Special Enrollment Period, and depending on income and household size, early retirees may qualify for premium tax credits — though enrolling in an employer's retiree health plan instead, if offered, makes you ineligible for Marketplace subsidies, so it's worth comparing the two before choosing.`,
    bullets: [
      `2026 average employer premiums: ${KFF_SINGLE}/year single, ${KFF_FAMILY}/year family (KFF survey).`,
      'Leaving a job triggers an ACA Marketplace Special Enrollment Period — coverage can start without waiting for open enrollment.',
      "Marketplace subsidies depend on income/household size and are unavailable if you instead enroll in an employer retiree plan.",
      "Use the dedicated Healthcare Bridge Estimator to project your specific pre-Medicare coverage cost by retirement age.",
    ],
    key: 'healthcare-link',
  },
  {
    heading: 'Common FIRE Mistakes That Derail the Plan',
    prose:
      "Costs that are easy to leave out of a plan include healthcare (covered above), taxes on early withdrawals from tax-advantaged accounts, and a fixed spending assumption that does not flex during a market downturn. A related mistake is treating the 4% rule as guaranteed rather than as a historically derived estimate.",
    bullets: [
      'Under-modeling healthcare costs before Medicare eligibility (see the Healthcare Bridge section above).',
      'Ignoring early-withdrawal tax rules on retirement accounts.',
      'Treating 4% as a guarantee instead of a historically-derived estimate that has since been revised.',
      'No flexibility in spending during a market downturn.',
    ],
  },
  {
    heading: 'Is FIRE Right for You? Weighing the Trade-offs',
    prose:
      `At the default inputs the reach ages are Lean ${reach('lean')}, Regular ${reach('regular')}, Fat ${reach('fat')}, Coast ${reach('coast')} (coast-ready age) and Barista ${reach('barista')}. Coast and Barista FIRE both trade full retirement for continuing some paid work.`,
    bullets: [
      'Try each type on the calculator with your own numbers side by side before committing to one path.',
    ],
    key: 'stats-link',
  },
  {
    heading: 'Staying on Track After You Reach FIRE',
    prose:
      "Reaching a FIRE number isn't the finish line — it's the start of the withdrawal phase, where sequence-of-returns risk and cost-of-living adjustments to contribution and benefit figures. Revisit your assumptions annually: re-check the current safe withdrawal rate research, re-confirm this year's IRS and Social Security figures rather than relying on last year's numbers, and re-run your healthcare cost estimate as premiums and ACA rules shift. The source checks on record for this site, with their dates, are listed on the Methodology page.",
    bullets: [
      'Re-verify contribution limits, COLA figures, and healthcare premiums each year.',
      'Re-run your numbers through the calculator whenever your income, expenses, or market outlook changes meaningfully.',
      'See the Methodology page for how the default assumptions are sourced and dated.',
    ],
    key: 'methodology-link',
  },
];

export const GUIDE_SOURCES: GuideSource[] = [
  {
    name: 'Financial Planning Association — Journal of Financial Planning, October 1994, Bengen research ("The Best of 25 Years" reprint)',
    url: 'https://www.financialplanningassociation.org/sites/default/files/2021-04/MAR04%20Determining%20Withdrawal%20Rates%20Using%20Historical%20Data.pdf',
  },
  {
    name: 'AAII Journal, February 1998 — Retirement Savings: Choosing a Withdrawal Rate That Is Sustainable',
    url: 'https://www.aaii.com/journal/article/retirement-savings-choosing-a-withdrawal-rate-that-is-sustainable',
  },
  {
    name: 'Bankrate — The 4% Rule Is So 1994: The Original Author\'s New Advice',
    url: 'https://www.bankrate.com/retirement/revised-4-percent-rule/',
  },
  {
    name: 'CNBC — He invented the 4% rule of retirement income (Bengen, Sept. 2025)',
    url: 'https://www.cnbc.com/2025/09/03/4percent-rule-inflation-retirement.html',
  },
  {
    name: "Morningstar — What's a Safe Retirement Withdrawal Rate for 2026?",
    url: 'https://www.morningstar.com/retirement/whats-safe-retirement-withdrawal-rate-2026',
  },
  {
    name: `IRS — ${IRS.pressRelease}: 401(k) limit ${$(IRS.deferralLimit)} for ${IRS_YEAR}, IRA limit ${$(IRS.iraLimit)}`,
    url: IRS.sourceUrl,
  },
  {
    name: `IRS — ${IRS.noticeNumber} (${IRS_YEAR} retirement plan limits, technical guidance)`,
    url: IRS.noticeUrl,
  },
  {
    name: `IRS — Internal Revenue Bulletin 2025-21, ${HSA.revProc} (${HSA.year} HSA limits)`,
    url: HSA.sourceUrl,
  },
  {
    name: `Federal Register — SSA notice: Cost-of-Living Increase and Other Determinations for ${SS_YEAR} (${SS.data.colaPercent} percent COLA)`,
    url: SS.data.colaSourceUrl,
  },
  {
    name: `Federal Register — SSA notice: ${SS_YEAR} contribution and benefit base ${WAGE_BASE}`,
    url: SS.data.wageBaseSourceUrl,
  },
  {
    name: 'KFF — 2026 Employer Health Benefits Survey',
    url: 'https://www.kff.org/health-costs/2026-employer-health-benefits-survey/',
  },
  {
    name: 'HealthCare.gov — Health Care Coverage for Retirees',
    url: 'https://www.healthcare.gov/retirees/',
  },
  {
    name: 'KFF — FAQ: Marketplace vs. employer retiree health plan subsidies',
    url: 'https://www.kff.org/faqs/faqs-health-insurance-marketplace-and-the-aca/early-retirees/im-63-and-about-to-retire-ill-be-offered-a-retiree-health-plan-can-i-look-for-better-coverage-and-subsidies-in-the-marketplace-instead/',
  },
  {
    name: 'Investor.gov (U.S. SEC) — Compound Interest',
    url: 'https://www.investor.gov/introduction-investing/investing-basics/glossary/compound-interest',
  },
];

/**
 * Volatile-fact verify notes (부속U §7 — "변동 사항은 verify at official source로
 * 프레이밍"). Not rendered as page copy verbatim; documents which figures in
 * GUIDE_FACTS/GUIDE_SECTIONS are regulatory/annual and must be reconfirmed
 * before relying on an exact number in a future year.
 */
export const GUIDE_VERIFY_NOTES: string[] = [
  `${IRS_YEAR} IRS contribution limits (401(k) ${$(IRS.deferralLimit)}, IRA ${$(IRS.iraLimit)}, catch-ups) are from ${IRS.noticeNumber}; ${HSA.year} HSA limits (${$(HSA.selfOnly)}/${$(HSA.family)}) are from ${HSA.revProc}. Verify at irs.gov before contributing in a future year.`,
  "Morningstar's 3.9% base-case safe withdrawal rate is a research estimate that moves with market valuations and is republished annually (4.0% in 2023, 3.7% in 2024, 3.9% in 2025/2026) — re-check morningstar.com rather than treating 3.9% as fixed.",
  `Social Security's ${COLA} COLA and ${WAGE_BASE} wage base apply to ${SS_YEAR} only; verify at ssa.gov for any other year.`,
  `KFF's ${KFF_SINGLE} (single) / ${KFF_FAMILY} (family) average premiums are from the 2026 Employer Health Benefits Survey (that plan year); KFF publishes a new survey annually — reverify at kff.org for the current year's figures.`,
  'ACA Marketplace subsidy eligibility (federal poverty level thresholds, premium tax credit formulas) changes annually and can shift with federal legislation — reverify at healthcare.gov before enrolling.',
];
