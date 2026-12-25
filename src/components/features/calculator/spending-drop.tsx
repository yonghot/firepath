'use client';

import { useState } from 'react';
import { DEFAULT_INPUT } from '@/constants/fire-defaults';
import type { GatedResult } from '@/lib/engine/example-scenarios';
import { savingTheDifference } from '@/lib/engine/result-view';
import { useCalculatorStore } from '@/stores/calculator.store';
import type { FIREInput } from '@/types/fire.types';

const sameButSpending = (a: FIREInput, b: FIREInput) =>
  (Object.keys(a) as (keyof FIREInput)[]).every((key) => key === 'annualExpenses' || a[key] === b[key]);

/** What the visitor spent in an earlier result of their own, while nothing has changed since but a lower spending. */
function useSpentBefore({ input, isExample }: GatedResult): number | null {
  const [seen, setSeen] = useState<{ base: FIREInput; now: FIREInput } | null>(null);
  const own = isExample ? null : input;
  if ((seen?.now ?? null) !== own) {
    const lowered = own !== null && seen !== null && sameButSpending(seen.base, own) && own.annualExpenses < seen.base.annualExpenses;
    setSeen(own && { base: lowered ? seen.base : own, now: own });
  }
  // The example's spending is still in the form until the visitor enters theirs.
  if (seen === null || seen.base === seen.now || seen.base.annualExpenses === DEFAULT_INPUT.annualExpenses) return null;
  return seen.base.annualExpenses;
}

export function SpendingDrop({ gated }: { gated: GatedResult }) {
  const updateInput = useCalculatorStore((s) => s.updateInput);
  const spentBefore = useSpentBefore(gated);
  const change = spentBefore === null ? null : savingTheDifference(gated.input, gated.output, spentBefore);
  if (change === null) return null;
  return (
    <div className="mt-2 max-w-read">
      <p>{change.text}</p>
      <button
        type="button"
        onClick={() => {
          updateInput('savingsRate', change.savingsRate);
          document.getElementById('fire-results')?.focus({ preventScroll: true });
        }}
        className="min-h-11 rounded-sm underline underline-offset-2 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        {`Save the ${change.freed} too`}
      </button>
    </div>
  );
}
