import { AgeLine } from '@/components/common/age-line';
import { MEDICARE_ELIGIBILITY_AGE, type HealthcareBridgeResult } from '@/lib/engine/healthcare-bridge';
import { cn } from '@/lib/utils';
import { formatCurrencyFull } from '@/lib/utils/format';

export interface BridgeEstimate extends HealthcareBridgeResult {
  currentAge: number;
  retirementAge: number;
  annualGrowthRate: number;
}

interface BridgeAnswerPanelProps {
  caption: string;
  /** null: a field changed after an estimate, so no number is current. */
  estimate: BridgeEstimate | null;
  /** The form differs from the example that is still shown. */
  pending?: boolean;
  onChangeInputs?: () => void;
}

const percentText = (rate: number) => `${Number((rate * 100).toFixed(2))}%`;

function fromTodaysPrice(estimate: BridgeEstimate): string {
  const years = Number((estimate.retirementAge - estimate.currentAge).toFixed(2));
  const total = formatCurrencyFull(Math.round(estimate.totalFromTodaysPrice / 100) * 100);
  return `If your price is from today, the yearly increase also applies before you retire: with ${percentText(estimate.annualGrowthRate)} a year for ${years === 1 ? 'one year' : `${years} years`}, the total would be about ${total}.`;
}

export function BridgeAnswerPanel({ caption, estimate, pending = false, onChangeInputs }: BridgeAnswerPanelProps) {
  const bridge = estimate !== null && !estimate.noGapNeeded ? estimate : null;
  return (
    <div className="rounded-xl border bg-card p-4 sm:p-8">
      <p className="text-lg font-semibold">{caption}</p>

      {pending && <p className="text-sm text-muted-foreground">Press Estimate my insurance cost for your total.</p>}
      {estimate === null && <p className="mt-3">Press Estimate my insurance cost for the new total.</p>}

      {estimate?.noGapNeeded && (
        <>
          <p data-visit-answer="healthcare_bridge" className="mt-3 text-2xl font-semibold">
            No bridge to pay for
          </p>
          <p className="mt-3 max-w-read">
            Medicare can start at {MEDICARE_ELIGIBILITY_AGE}, so there are no years to cover if you retire at {estimate.retirementAge}. A
            spouse or partner under {MEDICARE_ELIGIBILITY_AGE} still needs coverage: run the estimate with their age.
          </p>
        </>
      )}

      {bridge && (
        <>
          <p
            data-answer-number="true"
            data-visit-answer="healthcare_bridge"
            className={cn(
              'mt-3 text-5xl font-bold tracking-tight tabular-nums [overflow-wrap:anywhere] lg:text-6xl',
              pending ? 'text-muted-foreground' : 'text-primary',
            )}
          >
            {formatCurrencyFull(bridge.totalEstimatedCost)}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">Estimated premiums until Medicare at {MEDICARE_ELIGIBILITY_AGE}</p>
          <p className="mt-4 max-w-read text-lg text-balance tabular-nums">
            {bridge.bridgeYears === 1
              ? 'One year of premiums.'
              : `${Number(bridge.bridgeYears.toFixed(2))} years of premiums${bridge.annualGrowthRate === 0 ? '' : `, with a ${percentText(bridge.annualGrowthRate)} yearly increase`}. The last year costs ${formatCurrencyFull(bridge.lastYearPremium)}.`}
          </p>
          <p className="mt-3">
            Marketplace savings could lower this.{' '}
            <a
              href="#income-heading"
              className="rounded-sm underline underline-offset-2 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              See the income limits
            </a>
            .
          </p>
          {bridge.retirementAge > bridge.currentAge && (
            <AgeLine
              className="mt-6"
              from={bridge.currentAge}
              to={MEDICARE_ELIGIBILITY_AGE}
              segment={[bridge.retirementAge, MEDICARE_ELIGIBILITY_AGE]}
              marks={[{ key: 'retire', age: bridge.retirementAge, color: 'var(--primary)', strong: true }]}
              startText={`${bridge.currentAge} now`}
              endText={`${MEDICARE_ELIGIBILITY_AGE}, Medicare`}
              label={`Ages from ${bridge.currentAge} to ${MEDICARE_ELIGIBILITY_AGE}. The bridge runs from retirement at ${bridge.retirementAge} to Medicare at ${MEDICARE_ELIGIBILITY_AGE}.`}
            />
          )}
        </>
      )}

      {onChangeInputs && (
        <button
          type="button"
          onClick={onChangeInputs}
          className="min-h-11 rounded-sm text-sm underline underline-offset-2 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none lg:hidden"
        >
          Change my numbers
        </button>
      )}

      <div className="mt-6 max-w-note space-y-2 text-sm text-muted-foreground">
        {bridge && (
          <p>
            {bridge.annualGrowthRate === 0 || (bridge.retirementAge <= bridge.currentAge && bridge.bridgeYears <= 1)
              ? 'This adds up premiums. '
              : 'This adds up premiums as they would be paid in later years, so it is not in today’s dollars. '}
            Deductibles, copays and Marketplace savings are not included, and prices and rules change.
          </p>
        )}
        {bridge && bridge.retirementAge > bridge.currentAge && bridge.annualGrowthRate !== 0 && (
          <p className="tabular-nums">{fromTodaysPrice(bridge)}</p>
        )}
        <p role="note">
          <strong className="font-medium">Informational estimate only.</strong> You supply the premium, and this tool does not estimate ACA
          subsidies. Your actual premium, subsidy and eligibility depend on income, household size, plan and state.{' '}
          <a
            href="https://www.healthcare.gov"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 hover:text-foreground"
          >
            Get real quotes at healthcare.gov
          </a>
          . Not financial, tax, or medical advice.
        </p>
      </div>
    </div>
  );
}
