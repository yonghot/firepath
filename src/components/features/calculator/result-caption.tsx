'use client';

import { EARLIER_INPUTS, type GatedResult } from '@/lib/engine/example-scenarios';
import { focusTermsConsent } from '@/components/compliance/TermsGate';

interface ResultCaptionProps {
  gated: GatedResult;
  /** A field holds typed text that this result does not use yet. */
  earlier?: boolean;
}

export function ResultCaption({ gated, earlier }: ResultCaptionProps) {
  return (
    <div data-result-caption="true" role="status" aria-live="polite">
      <p className="text-lg font-semibold">{earlier ? EARLIER_INPUTS : gated.caption}</p>
      {gated.withheld && (
        <p className="text-sm text-muted-foreground">
          <button
            type="button"
            onClick={focusTermsConsent}
            className="rounded-sm underline underline-offset-2 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            Agree to the terms
          </button>{' '}
          to see results for your own inputs.
        </p>
      )}
    </div>
  );
}
