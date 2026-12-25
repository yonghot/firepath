/**
 * lib/seo/geo-entities.ts — shared GeoAnswerEntity for the main calculator.
 *
 * 부속P CODE-01 requires the SAME answer block to be wired into both the
 * canonical page (/) and the embeddable widget (app/embed) so cited embeds
 * carry the same passage-level GEO structure. Extracted here (rather than
 * duplicated inline in both page.tsx and embed/page.tsx) so the two call
 * sites can never drift apart.
 *
 * All figures come from calculateFIRE(DEFAULT_INPUT) — the exact engine
 * output the home page's calculator and result cards already render.
 */

import { calculateFIRE } from '@/lib/engine/fire-calculator';
import { DEFAULT_INPUT } from '@/constants/fire-defaults';
import { formatCurrencyFull, formatIsoDate, formatPercent, pointsText } from '@/lib/utils/format';
import { EXPECTED_RETURN_STAT, SWR_STAT } from '@/lib/figures';
import { getPageLastModified } from '@/lib/content-pages';
import { buildAnswerBlock, type GeoAnswerEntity } from './geo';

const { annualExpenses, safeWithdrawalRate, currentAge, retirementAge } = DEFAULT_INPUT;
const { results } = calculateFIRE(DEFAULT_INPUT);

/** One-line answer shown above the calculator on the home page (same engine output and default inputs as the answer block below). */
export const HOME_ANSWER_LEAD = {
  spending: formatCurrencyFull(annualExpenses),
  target: formatCurrencyFull(results.regular.targetAmount),
  rate: `${pointsText(safeWithdrawalRate)}%`,
};

/** Shared answer block for the main FIRE calculator (home page + embed). */
export const MAIN_CALCULATOR_ANSWER: GeoAnswerEntity = buildAnswerBlock({
  query: 'How much do you need to retire early (FIRE)?',
  answer:
    `At the default inputs (age ${currentAge}, retiring by ${retirementAge}, $${annualExpenses.toLocaleString('en-US')}/yr expenses, ` +
    `${formatPercent(safeWithdrawalRate)} withdrawal rate), the Regular FIRE target is ${formatCurrencyFull(results.regular.targetAmount)}. ` +
    `Lean FIRE needs ${formatCurrencyFull(results.lean.targetAmount)} and Fat FIRE ${formatCurrencyFull(results.fat.targetAmount)}. ` +
    `As of ${formatIsoDate(getPageLastModified('/'))}, Lean, Regular, Fat and Barista are a share of expenses divided by the withdrawal rate; the Coast amount, held today, grows into the Regular target by ${retirementAge}.`,
  lastUpdated: getPageLastModified('/'),
  tableHeaders: ['Type (share of spending)', 'Target', 'Monthly spending'],
  tableRows: (['lean', 'regular', 'fat', 'coast', 'barista'] as const).map((type) => ({
    label:
      type === 'coast'
        ? `Coast (needed today, at ${currentAge})`
        : `${type[0].toUpperCase() + type.slice(1)} (${{ lean: 60, regular: 100, fat: 150, barista: 50 }[type]}%)`,
    values: [
      formatCurrencyFull(results[type].targetAmount),
      `${formatCurrencyFull(results[type].monthlyPassiveIncome)}${type === 'coast' ? ` from age ${retirementAge}` : ''}`,
    ],
  })),
  factors: [
    'Annual living expenses used as the base for the multiplier',
    'Safe withdrawal rate, the percentage drawn from the portfolio each year',
    'Expected annual investment return (nominal)',
    'Expected annual inflation rate, which sets the real (inflation-adjusted) return',
    'Current age and target retirement age',
    'Current net worth and annual savings rate',
    "The FIRE type's fixed expense multiplier (0.5x-1.5x)",
  ],
  stats: [
    SWR_STAT,
    EXPECTED_RETURN_STAT,
  ],
});
