'use client';

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  calculateHealthcareBridge,
  examplePremium,
  healthcareBridgeErrors,
  HEALTHCARE_EXAMPLE,
  MEDICARE_ELIGIBILITY_AGE,
  type HealthcareBridgeError,
  type HealthcareBridgeResult,
} from '@/lib/engine/healthcare-bridge';
import { formatCurrencyFull } from '@/lib/utils/format';
import { parseFieldText } from '@/lib/utils/number-field';
import { revealResult } from '@/lib/utils/reveal-result';
import { selectOnFocus } from '@/lib/utils/select-on-focus';
import { trackEvent, IS_SENSITIVE_SITE } from '@/lib/analytics';
import { decodeAges } from '@/lib/engine/url-state';
import { evaluateAgreeAttempt } from '@/lib/terms-consent';
import { useEarlyInput } from '@/hooks/use-early-input';
import { scenarioInHistory, takeFromAddress } from '@/hooks/use-scenario-history';

/** Stable calc_type slug for this calculator (부속I T03). */
const CALC_TYPE = 'healthcare_bridge';
/** Minimum ms between calculator_complete events per calc_type (debounce). */
const COMPLETE_DEBOUNCE_MS = 2000;

/** Coarse, output-derived bucket for total estimated bridge cost — never the
 *  raw dollar value or user-supplied premium. */
function bucketTotalCost(totalEstimatedCost: number): string {
  if (totalEstimatedCost < 10_000) return 'under_10k';
  if (totalEstimatedCost < 50_000) return '10k_50k';
  if (totalEstimatedCost < 250_000) return '50k_250k';
  return 'over_250k';
}

interface FormState {
  currentAge: string;
  retirementAge: string;
  annualPremium: string;
  annualGrowthRate: string;
  priceByAge: boolean;
}

const DEFAULT_FORM: FormState = {
  currentAge: String(HEALTHCARE_EXAMPLE.currentAge),
  retirementAge: String(HEALTHCARE_EXAMPLE.retirementAge),
  annualPremium: String(HEALTHCARE_EXAMPLE.annualPremium),
  annualGrowthRate: String(HEALTHCARE_EXAMPLE.annualGrowthRate * 100),
  priceByAge: true,
};

/** Ages carried after the # by the result module's healthcare link (the scenario's current and retirement age); anything else starts from the page defaults. */
export function initialFormFromHash(hash: string): FormState {
  const ages = decodeAges(hash);
  if (!ages) return DEFAULT_FORM;
  return { ...DEFAULT_FORM, currentAge: String(ages.currentAge), retirementAge: String(ages.retirementAge) };
}

// Clickwrap consent gate for THIS calculator's "Estimate Bridge Cost" button.
// Separate key from the main calculator's TermsGate (which gates the live
// slider results panel) since this is a distinct button-triggered surface.
const CONSENT_KEY = 'firepath_terms_consent_healthcare_bridge';

interface StoredConsent {
  accepted: true;
  timestamp: string;
}

function readStoredConsent(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as StoredConsent;
    return parsed?.accepted === true && typeof parsed.timestamp === 'string';
  } catch {
    return false;
  }
}

function writeStoredConsent(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(
      CONSENT_KEY,
      JSON.stringify({ accepted: true, timestamp: new Date().toISOString() })
    );
  } catch {
    // localStorage unavailable — consent won't persist; non-fatal.
  }
}

type FieldName = HealthcareBridgeError['field'];

const CHECKBOX =
  'mt-0.5 h-5 w-5 shrink-0 rounded border-input accent-[var(--brand-primary)] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none';

function fromTodaysPrice(result: HealthcareBridgeResult & { currentAge: number; retirementAge: number; annualGrowthRate: number }): string {
  const years = Number((result.retirementAge - result.currentAge).toFixed(2));
  const rate = Number((result.annualGrowthRate * 100).toFixed(2));
  const total = formatCurrencyFull(Math.round(result.totalFromTodaysPrice / 100) * 100);
  return `If your price is from today, the yearly increase also applies before you retire: with ${rate}% a year for ${years === 1 ? 'one year' : `${years} years`}, the total would be about ${total}.`;
}

const FIELD_IDS: Record<FieldName, string> = {
  currentAge: 'hb-current-age',
  retirementAge: 'hb-retirement-age',
  annualPremium: 'hb-annual-premium',
  annualGrowthRate: 'hb-growth-rate',
};

interface EntryProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  inputMode?: 'numeric' | 'decimal';
  error?: string;
  hint?: ReactNode;
}

function Entry({ id, label, value, onChange, inputMode = 'numeric', error, hint }: EntryProps) {
  const notes = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ');
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        name={id}
        inputMode={inputMode}
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={selectOnFocus}
        aria-invalid={error ? true : undefined}
        aria-describedby={notes || undefined}
        className="h-11 scroll-mt-28 font-mono text-base tabular-nums md:text-base"
      />
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {hint ? (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function HealthcareBridgeCalculator() {
  const [form, setForm] = useState<FormState>(DEFAULT_FORM);
  const [premiumTyped, setPremiumTyped] = useState(false);
  const [result, setResult] = useState<(HealthcareBridgeResult & { currentAge: number; retirementAge: number; annualGrowthRate: number }) | null>(null);
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [agreeAlert, setAgreeAlert] = useState<string | null>(null);
  const checkboxRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  // 부속I T03 — hasUserInteracted guard: calc_input_start fires once on the
  // first real field edit; calculator_complete fires only when a result
  // renders AS A CONSEQUENCE of the user's own submit (never on load).
  const hasStartedRef = useRef(false);
  const lastCompleteAtRef = useRef(-Infinity);

  useLayoutEffect(() => {
    takeFromAddress();
  }, []);
  useEffect(() => {
    // Defer the setState call out of the synchronous effect body (avoids
    // cascading-render lint warning; same pattern as CookieConsentBanner).
    queueMicrotask(() => {
      setTermsAccepted(readStoredConsent());
      const carried = initialFormFromHash(scenarioInHistory());
      if (carried !== DEFAULT_FORM) setForm(carried);
    });
  }, []);
  useEffect(() => {
    const onHashChange = () => {
      const pasted = takeFromAddress();
      if (!pasted) return;
      setForm((prev) => ({ ...prev, currentAge: String(pasted.currentAge), retirementAge: String(pasted.retirementAge) }));
      setErrors({});
      setResult(null);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);
  useEarlyInput(formRef);
  useEffect(() => {
    if (result) revealResult(resultRef.current);
  }, [result]);

  const retireAt = parseFieldText(form.retirementAge, 'dollar');
  const example =
    !premiumTyped && form.priceByAge && retireAt !== null && retireAt >= 0 && retireAt < MEDICARE_ELIGIBILITY_AGE ? examplePremium(retireAt) : null;

  const edit = (change: Partial<FormState>) => {
    if (!hasStartedRef.current) {
      hasStartedRef.current = true;
      trackEvent('calc_input_start', { calc_type: CALC_TYPE });
    }
    if ('annualPremium' in change) setPremiumTyped(true);
    setForm((prev) => ({ ...prev, ...change }));
    // The message about retiring before your current age goes away when either age changes.
    const mended = 'currentAge' in change ? ['currentAge', 'retirementAge'] : Object.keys(change);
    setErrors((prev) => ({ ...prev, ...Object.fromEntries(mended.map((field) => [field, undefined])) }));
    setResult(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const number = (text: string) => parseFieldText(text, 'dollar') ?? NaN;
    const parsed = {
      currentAge: number(form.currentAge),
      retirementAge: number(form.retirementAge),
      annualPremium: example ?? number(form.annualPremium),
      annualGrowthRate: form.annualGrowthRate.trim() === '' ? 0 : number(form.annualGrowthRate) / 100,
      priceByAge: form.priceByAge,
    };
    const problems = healthcareBridgeErrors(parsed);
    setErrors(Object.fromEntries(problems.map(({ field, message }) => [field, message])));
    const attempt = evaluateAgreeAttempt(termsAccepted);
    setAgreeAlert(attempt.alert);
    if (problems.length > 0) document.getElementById(FIELD_IDS[problems[0].field])?.focus();
    else if (attempt.focusCheckbox) checkboxRef.current?.focus();
    if (!attempt.accepted) return;
    const computed = calculateHealthcareBridge(parsed);
    const { currentAge, retirementAge, annualGrowthRate } = parsed;
    setResult(computed.ok ? { ...computed.result, currentAge, retirementAge, annualGrowthRate } : null);

    // Only a successful computation (computed.ok) renders an actual RESULT —
    // a validation-error list is not a "result" per T03, so calculator_complete
    // stays scoped to real output. Debounced so rapid re-submits (e.g.
    // double-click) emit at most one event per 2s.
    if (computed.ok) {
      if (e.timeStamp - lastCompleteAtRef.current >= COMPLETE_DEBOUNCE_MS) {
        lastCompleteAtRef.current = e.timeStamp;
        trackEvent('calculator_complete', {
          calc_type: CALC_TYPE,
          ...(!IS_SENSITIVE_SITE && !computed.result.noGapNeeded
            ? { result_bucket: bucketTotalCost(computed.result.totalEstimatedCost) }
            : {}),
        });
      }
    }
  };

  const entry = (field: FieldName) => ({
    id: FIELD_IDS[field],
    value: form[field],
    error: errors[field],
    onChange: (value: string) => edit({ [field]: value }),
  });

  return (
    <div>
      <form
        ref={formRef}
        method="dialog"
        noValidate
        onSubmit={handleSubmit}
        aria-label="Healthcare bridge cost estimator"
        className="space-y-4"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Entry {...entry('currentAge')} label="Your age now" />
          <Entry {...entry('retirementAge')} label="Age when you retire" />
          <Entry
            {...entry('annualPremium')}
            value={example === null ? form.annualPremium : String(Math.round(example))}
            label="Yearly premium when you retire ($)"
            inputMode="decimal"
            hint={
              <>
                {premiumTyped
                  ? null
                  : `The figure filled in is an example: the 2027 average for the lowest-cost bronze plan at ${HEALTHCARE_EXAMPLE.retirementAge}${
                      example === null
                        ? ' in the states that use HealthCare.gov, which leaves out New York and Vermont'
                        : ', moved to your retirement age on the federal age curve'
                    }. `}
                Before Marketplace savings. A quote from{' '}
                <a href="https://www.healthcare.gov" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                  healthcare.gov
                </a>{' '}
                or{' '}
                <a href="#price-by-state-heading" className="underline underline-offset-2">
                  your state average
                </a>{' '}
                is today&apos;s price, and prices will likely be higher when you retire.
              </>
            }
          />
          <Entry
            {...entry('annualGrowthRate')}
            label="Yearly price increase (%)"
            inputMode="decimal"
            hint="On top of your age. 5 is an example, not a published figure. Leave blank for 0%."
          />
        </div>

        <div className="flex items-start gap-3">
          <input
            id="hb-price-by-age"
            type="checkbox"
            checked={form.priceByAge}
            onChange={(e) => edit({ priceByAge: e.target.checked })}
            className={CHECKBOX}
          />
          <label htmlFor="hb-price-by-age" className="text-sm leading-snug">
            Raise the premium with age on the federal curve. Clear this in New York and Vermont, or for coverage with one price for
            all ages. D.C., Massachusetts and Utah use their own curves, so totals there will differ.
          </label>
        </div>

        <div className="flex items-start gap-3">
          <input
            ref={checkboxRef}
            id="hb-terms-checkbox"
            type="checkbox"
            checked={termsAccepted}
            onChange={(e) => {
              const next = e.target.checked;
              setTermsAccepted(next);
              if (next) {
                writeStoredConsent();
                setAgreeAlert(null);
              }
            }}
            aria-invalid={agreeAlert !== null}
            aria-describedby="hb-terms-alert"
            className={CHECKBOX}
          />
          <label htmlFor="hb-terms-checkbox" className="text-sm leading-snug">
            I agree to the{' '}
            <a
              href="/terms"
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 hover:text-foreground focus-visible:outline-none focus-visible:underline"
            >
              Terms of Use
            </a>{' '}
            and understand results are estimates, not professional advice.
          </label>
        </div>

        <p id="hb-terms-alert" role="alert" className="text-sm text-destructive empty:hidden">
          {agreeAlert}
        </p>

        <Button type="submit" className="h-11 w-full text-base sm:w-auto sm:px-6">
          Estimate Bridge Cost
        </Button>
      </form>

      <div ref={resultRef} aria-live="polite" className="scroll-mt-20">
        {result === null ? null : result.noGapNeeded ? (
          <div className="mt-6 space-y-2 rounded-xl border bg-card p-4 sm:p-6">
            <p className="text-lg font-semibold">No bridge to pay for</p>
            <p className="text-sm">
              Medicare can start at {MEDICARE_ELIGIBILITY_AGE}, so there are no years to cover if you retire at {result.retirementAge}. A
              spouse or partner under {MEDICARE_ELIGIBILITY_AGE} still needs coverage: run the estimate with their age.
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-2 rounded-xl border bg-card p-4 sm:p-6">
            <p className="text-sm font-medium">Estimated premiums until Medicare at {MEDICARE_ELIGIBILITY_AGE}</p>
            <p className="text-3xl font-bold tabular-nums">{formatCurrencyFull(result.totalEstimatedCost)}</p>
            <p className="text-sm tabular-nums">
              {result.bridgeYears === 1
                ? 'One year of premiums.'
                : `${Number(result.bridgeYears.toFixed(2))} years of premiums. The last year costs ${formatCurrencyFull(result.lastYearPremium)}.`}
            </p>
            {result.retirementAge > result.currentAge && result.annualGrowthRate !== 0 ? (
              <p className="text-sm tabular-nums">{fromTodaysPrice(result)}</p>
            ) : null}
            <p className="border-t pt-3 text-xs text-muted-foreground">
              This adds up premiums only. Deductibles, copays and Marketplace savings are not included, and prices and rules change.
            </p>
          </div>
        )}
      </div>

      <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
        <div className="flex gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            <strong>Informational estimate only.</strong> You supply the premium, and this tool does <strong>not</strong> estimate ACA
            subsidies. Your actual premium, subsidy and eligibility depend on income, household size, plan and state.{' '}
            <a href="https://www.healthcare.gov" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
              Get real quotes at healthcare.gov
            </a>
            . Not financial, tax, or medical advice.
          </p>
        </div>
      </div>
    </div>
  );
}
