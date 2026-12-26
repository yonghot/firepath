import { DEFAULT_INPUT, FIRE_MULTIPLIERS } from '@/constants/fire-defaults';
import { getHsaLimits, getRetirementLimitsState } from '@/lib/data/retirement-limits';
import { ledgerNumber } from '@/lib/data/source-ledger';
import { MAIN_VARIANT, SWR_BACKTEST, pct2, safemaxCell, successCell } from '@/lib/data/swr-backtest';
import { calculateFIRE } from '@/lib/engine/fire-calculator';
import { HEALTHCARE_EXAMPLE, MEDICARE_ELIGIBILITY_AGE } from '@/lib/engine/healthcare-bridge';
import { bridgeScenario } from '@/lib/seo/healthcare-facts';
import { yearsBySavingsRate } from '@/lib/seo/scenario-tables';
import { formatCurrencyFull as usd } from '@/lib/utils/format';

export interface GuideAnswer {
  question: string;
  answer: string;
  href: string;
  page: string;
}

const LONG_RETIREMENT = 40;
const STOCKS = 75;
const whole = (rate: number) => `${Math.round(rate * 1000) / 10}%`;

export function guideAnswers(): GuideAnswer[] {
  const { annualExpenses, currentAge, retirementAge, expectedReturn, inflation } = DEFAULT_INPUT;
  const { ratePct } = SWR_BACKTEST.fixedRate;
  const lasted = pct2(successCell(SWR_BACKTEST, MAIN_VARIANT, LONG_RETIREMENT, STOCKS, ratePct).successPct);
  const neverFailed = pct2(safemaxCell(SWR_BACKTEST, MAIN_VARIANT, LONG_RETIREMENT, STOCKS).safemaxPct);
  const savings = yearsBySavingsRate();
  const yearsAt = (rate: number) => savings.find((r) => r.savingsRate === rate)!.years;
  const { data: limits, year } = getRetirementLimitsState().irs.current;
  const bridge = bridgeScenario(HEALTHCARE_EXAMPLE.retirementAge);
  const span = ledgerNumber('usc-42-415-computation-years');

  return [
    {
      question: 'Which FIRE type fits you?',
      answer: `It depends on how much of your current spending the portfolio has to pay: ${whole(FIRE_MULTIPLIERS.lean)} for Lean FIRE, ${whole(FIRE_MULTIPLIERS.regular)} for Regular and ${whole(FIRE_MULTIPLIERS.fat)} for Fat. Barista FIRE pays ${whole(FIRE_MULTIPLIERS.barista)}, and part-time work covers the rest. Coast FIRE is the amount that can grow into the Regular target with no more saving.`,
      href: '/fire-types',
      page: 'FIRE Types Explained',
    },
    {
      question: `Has a ${ratePct}% withdrawal lasted through a long retirement?`,
      answer: `Often. With ${STOCKS}% stocks, taking ${ratePct}% in the first year and raising the amount with inflation lasted ${LONG_RETIREMENT} years from ${lasted} of start months in U.S. data since ${SWR_BACKTEST.span.firstDataMonth.slice(0, 4)}. A first-year rate of ${neverFailed} lasted from all of them.`,
      href: '/safe-withdrawal-rate-backtest',
      page: 'Safe Withdrawal Rate Backtest',
    },
    {
      question: 'How much does saving more change the date?',
      answer: `Starting from nothing, saving ${whole(0.2)} of take-home pay and spending the rest takes ${yearsAt(0.2)} years to reach the Regular FIRE target, and saving ${whole(0.5)} takes ${yearsAt(0.5)}. The calculator’s savings rate is a share of income before tax.`,
      href: '/fire-guide#savings-rate',
      page: 'The Complete FIRE Guide',
    },
    {
      question: 'When can you stop saving for retirement?',
      answer: `When what you have can grow into your target on its own. For spending of ${usd(annualExpenses)} a year, that is ${usd(calculateFIRE(DEFAULT_INPUT).results.coast.targetAmount)} with ${retirementAge - currentAge} years to go, at a ${whole(expectedReturn)} return and ${whole(inflation)} inflation.`,
      href: '/fire-statistics#coast-grid-heading',
      page: 'FIRE Target Scenarios',
    },
    {
      question: 'Can you use a 401(k) or IRA before 59½?',
      answer: `Yes, but the taxable part usually carries a ${ledgerNumber('irs-early-distribution-tax')}% additional tax. Four exceptions can help early retirees: leaving the job in or after the year you turn ${ledgerNumber('irs-separation-at-55')} (50 for many public safety workers; this covers that employer’s plan, not an IRA), equal yearly payments, a government 457(b) plan, and your own Roth IRA contributions.`,
      href: '/fire-guide#early-access',
      page: 'The Complete FIRE Guide',
    },
    {
      question: `How much can you put into retirement accounts in ${year}?`,
      answer: `${usd(limits.deferralLimit)} of pay in a 401(k) and ${usd(limits.iraLimit)} in an IRA, with more from age 50. An HSA takes ${usd(getHsaLimits().selfOnly)} if you qualify with an HSA health plan for one person.`,
      href: '/fire-guide#limits',
      page: 'The Complete FIRE Guide',
    },
    {
      question: `What does health insurance cost before Medicare?`,
      answer: `In our example, someone who retires at ${bridge.retirementAge} and pays ${usd(bridge.firstYear)} in the first year pays ${usd(bridge.total)} in total by ${MEDICARE_ELIGIBILITY_AGE}, with prices rising with age and by an assumed ${whole(HEALTHCARE_EXAMPLE.annualGrowthRate)} a year, before any Marketplace savings. Enter your own quote to replace it.`,
      href: '/healthcare-bridge',
      page: 'Healthcare Bridge Estimator',
    },
    {
      question: 'What does stopping work early do to Social Security?',
      answer: `It can lower your benefit. The benefit averages your top ${span} years of earnings, so with fewer than ${span} years of work the missing ones count as zero.`,
      href: '/fire-guide#social-security',
      page: 'The Complete FIRE Guide',
    },
    {
      question: 'How are the figures on this site calculated?',
      answer:
        "Each target but Coast is your yearly spending times the share its type covers, divided by the withdrawal rate. Coast starts from the Regular target. Your savings then grow at the return after inflation, so the FIRE targets are in today's dollars. The total in our health insurance estimate is not: it adds premiums as they would be paid in later years. The page also lists the source behind each published figure.",
      href: '/methodology',
      page: 'How We Calculate',
    },
  ];
}
