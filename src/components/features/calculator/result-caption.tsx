'use client';

import type { GatedResult } from '@/lib/engine/example-scenarios';
import { focusTermsConsent } from '@/components/compliance/TermsGate';

interface ResultCaptionProps {
  gated: GatedResult;
}

export function ResultCaption({ gated }: ResultCaptionProps) {
  return (
    <div data-result-caption="true" role="status" aria-live="polite">
      <p className="text-lg font-semibold">{gated.caption}</p>
      {gated.withheld && (
        <p className="text-sm text-muted-foreground">
          These are not your numbers yet.{' '}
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
