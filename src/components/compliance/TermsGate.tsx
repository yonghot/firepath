'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { useEarlyInput } from '@/hooks/use-early-input';
import { acceptTerms, evaluateAgreeAttempt } from '@/lib/terms-consent';
import { revealResult } from '@/lib/utils/reveal-result';
import { calcBlocked } from '@/lib/visit-events';
import { cn } from '@/lib/utils';

const CHECKBOX_ID = 'terms-gate-checkbox';
const ALERT_ID = 'terms-consent-alert';

export function focusTermsConsent(): void {
  document.getElementById(CHECKBOX_ID)?.focus();
}

export function showResults(): void {
  const results = document.getElementById('fire-results');
  results?.focus({ preventScroll: true });
  revealResult(results);
}

export function showInputs(): void {
  const form = document.querySelector<HTMLElement>('[data-calculator-form]');
  form?.focus({ preventScroll: true });
  revealResult(form);
}

interface TermsConsentRowProps {
  className?: string;
  /** Said beside the box when something else on the page needs the agreement. */
  reason?: string | null;
}

export function TermsConsentRow({ className, reason = null }: TermsConsentRowProps) {
  const [checked, setChecked] = useState(false);
  const [alert, setAlert] = useState<string | null>(null);
  const checkboxRef = useRef<HTMLInputElement>(null);
  const rowRef = useRef<HTMLElement>(null);
  useEarlyInput(rowRef);
  const shown = alert ?? (checked ? null : reason);

  const agree = () => {
    acceptTerms();
    requestAnimationFrame(showResults);
  };

  const handleAgree = () => {
    const attempt = evaluateAgreeAttempt(checked);
    setAlert(attempt.alert);
    if (attempt.focusCheckbox) checkboxRef.current?.focus();
    if (attempt.accepted) agree();
    else calcBlocked('terms', 'terms');
  };

  return (
    <section
      ref={rowRef}
      id="terms-consent"
      aria-labelledby="terms-consent-heading"
      data-visit-calc="fire_timeline"
      className={cn('scroll-mt-20', className)}
    >
      <h2 id="terms-consent-heading" className="font-semibold">
        See numbers for your own inputs
      </h2>
      <div data-visit-field="terms" className="flex items-start gap-3">
        <input
          ref={checkboxRef}
          id={CHECKBOX_ID}
          type="checkbox"
          checked={checked}
          onChange={(e) => {
            setChecked(e.target.checked);
            if (!e.target.checked) return;
            setAlert(null);
            // The press refused a moment ago goes through; a tick nobody asked for starts nothing (contract K70).
            if (alert !== null) agree();
          }}
          aria-invalid={shown !== null}
          aria-describedby={ALERT_ID}
          className="mt-2.5 size-5 shrink-0 rounded border-field accent-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        />
        <label htmlFor={CHECKBOX_ID} className="py-2 text-sm">
          I agree to the{' '}
          <Link
            href="/terms"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 hover:text-foreground focus-visible:outline-none focus-visible:underline"
          >
            Terms of Use
          </Link>{' '}
          and understand results are estimates, not professional advice.
        </label>
      </div>

      <p id={ALERT_ID} role="alert" className="pb-2 text-sm text-destructive">
        {shown}
      </p>

      <Button type="button" onClick={handleAgree} className="h-12 w-full px-6 text-base sm:max-lg:w-auto sm:max-lg:min-w-64">
        Agree and view results
      </Button>
      <p className="mt-2 max-w-note text-sm text-muted-foreground">
        Until you agree, the result is an example. Agree to the terms to see results for your own inputs. You can keep
        adjusting the inputs either way.
      </p>
    </section>
  );
}
