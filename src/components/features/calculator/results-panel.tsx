'use client';

import type { ReactNode } from 'react';
import type { GatedResult } from '@/lib/engine/example-scenarios';
import { answerSentence, resultRows } from '@/lib/engine/result-view';
import { AgeLine } from '@/components/common/age-line';
import { FIREResultRows } from '@/components/features/calculator/fire-result-rows';
import { ResultCaption } from '@/components/features/calculator/result-caption';
import { ShareResultButtons } from '@/components/features/calculator/share-result-buttons';
import { SaveCalculationButton } from '@/components/features/calculator/save-calculation-button';
import { FIRE_COLORS } from '@/constants/fire-colors';
import { MAX_SIMULATION_AGE } from '@/constants/fire-defaults';
import { cn } from '@/lib/utils';
import { formatCurrencyFull } from '@/lib/utils/format';
import { useCalculatorStore } from '@/stores/calculator.store';

interface ResultsPanelProps {
  gated: GatedResult;
  accepted: boolean | null;
  embedded?: boolean;
  /** Where the inputs are on the page and may be out of sight. */
  onChangeInputs?: () => void;
  /** Stands right under the age sentence. */
  note?: ReactNode;
}

export function ResultsPanel({ gated, accepted, embedded, onChangeInputs, note }: ResultsPanelProps) {
  const editing = useCalculatorStore((s) => s.editing);
  const earlier = editing && !gated.isExample;
  const { input, output } = gated;
  const rows = resultRows(input, output);
  const reached = rows.filter((row) => row.age !== null);
  const regularAge = output.results.regular.reachAge;
  return (
    <section
      id="fire-results"
      tabIndex={-1}
      aria-label="Result"
      className="scroll-mt-20 rounded-xl border bg-card p-4 outline-none sm:p-8"
    >
      <ResultCaption gated={gated} earlier={earlier} />
      <p
        data-answer-number="true"
        data-visit-answer="fire_timeline"
        className={cn('mt-3 text-5xl font-bold tracking-tight tabular-nums lg:text-6xl', gated.withheld || earlier ? 'text-muted-foreground' : 'text-primary')}
      >
        {formatCurrencyFull(output.results.regular.targetAmount)}
      </p>
      <p className="mt-2 text-sm text-muted-foreground">
        {`Amount needed to retire on ${formatCurrencyFull(input.annualExpenses)} a year, in today's dollars`}
      </p>
      <p className="mt-4 max-w-read text-lg text-balance">{answerSentence(input, output)}</p>
      {note}
      {accepted === true && onChangeInputs && (
        <button
          type="button"
          onClick={onChangeInputs}
          className="min-h-11 rounded-sm text-sm underline underline-offset-2 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none lg:hidden"
        >
          Change my numbers
        </button>
      )}
      <p data-disclaimer-summary="true" className="mt-3 text-sm text-muted-foreground">
        Estimates for general information only, not financial advice.{' '}
        <a href="#results-disclaimer" className="underline underline-offset-2 hover:text-foreground">
          Read the full disclaimer
        </a>
        .
      </p>
      <AgeLine
        className="mt-6"
        from={input.currentAge}
        to={MAX_SIMULATION_AGE}
        segment={[input.currentAge, regularAge ?? MAX_SIMULATION_AGE]}
        marks={reached.map((row) => ({ key: row.type, age: row.age!, color: FIRE_COLORS[row.type], strong: row.type === 'regular' }))}
        label={`Ages from ${input.currentAge} to ${MAX_SIMULATION_AGE}. ${
          reached.length ? `Reached: ${reached.map((row) => `${row.name} at ${row.ageText}`).join(', ')}.` : 'No FIRE type is reached.'
        }`}
      />
      {reached.length > 0 && <p className="mt-2 text-sm text-muted-foreground">Each dot is one FIRE type, listed below.</p>}
      <div className="mt-6">
        <FIREResultRows rows={rows} embedded={embedded} />
      </div>
      {accepted === true && (
        <div className="mt-4 flex flex-wrap items-center gap-x-2">
          <ShareResultButtons className="-ml-3" />
          <SaveCalculationButton />
        </div>
      )}
    </section>
  );
}
