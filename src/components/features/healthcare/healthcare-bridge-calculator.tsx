'use client';

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BridgeAnswerPanel, type BridgeEstimate } from '@/components/features/healthcare/bridge-answer-panel';
import {
  calculateHealthcareBridge,
  examplePremium,
  healthcareBridgeErrors,
  HEALTHCARE_EXAMPLE,
  MEDICARE_ELIGIBILITY_AGE,
  type HealthcareBridgeError,
  type HealthcareBridgeInput,
} from '@/lib/engine/healthcare-bridge';
import { parseFieldText } from '@/lib/utils/number-field';
import { revealResult } from '@/lib/utils/reveal-result';
import { selectOnFocus } from '@/lib/utils/select-on-focus';
import { trackEvent, IS_SENSITIVE_SITE } from '@/lib/analytics';
import { takeCarriedAges } from '@/lib/carried-ages';
import { onDataCleared } from '@/lib/clear-my-data';
import { decodeAges, encodeAges } from '@/lib/engine/url-state';
import { NOT_YOUR_NUMBERS } from '@/lib/engine/example-scenarios';
import { evaluateAgreeAttempt } from '@/lib/terms-consent';
import { calcBlocked } from '@/lib/visit-events';
import { useEarlyInput } from '@/hooks/use-early-input';
import { scenarioEntry, scenarioInHistory, takeFromAddress } from '@/hooks/use-scenario-history';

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

/** Ages from an address (after the #) or from the history entry; anything else starts from the page defaults. */
export function initialFormFromHash(hash: string): FormState {
  const ages = decodeAges(hash);
  if (!ages) return DEFAULT_FORM;
  return { ...DEFAULT_FORM, currentAge: String(ages.currentAge), retirementAge: String(ages.retirementAge) };
}

// Clickwrap consent gate for THIS calculator's "Estimate my insurance cost" button.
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
  'size-5 shrink-0 rounded border-field accent-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none';

function estimate(input: HealthcareBridgeInput & { annualGrowthRate: number }): BridgeEstimate | null {
  const computed = calculateHealthcareBridge(input);
  if (!computed.ok) return null;
  const { currentAge, retirementAge, annualGrowthRate } = input;
  return { ...computed.result, currentAge, retirementAge, annualGrowthRate };
}

const EXAMPLE = estimate({ ...HEALTHCARE_EXAMPLE, priceByAge: true })!;

interface LastEstimate {
  form: FormState;
  premiumTyped: boolean;
  result: BridgeEstimate;
}

let kept: LastEstimate | null = null;

/** For this visit, in memory only: a visitor who comes back finds the last estimate instead of the example. */
export function keepEstimate(estimate: LastEstimate | null): void {
  kept = estimate;
}

onDataCleared(() => keepEstimate(null));

const FIELD_IDS: Record<FieldName, string> = {
  currentAge: 'hb-current-age',
  retirementAge: 'hb-retirement-age',
  annualPremium: 'hb-annual-premium',
  annualGrowthRate: 'hb-growth-rate',
};

const VISIT_NAMES: Record<FieldName, string> = {
  currentAge: 'age',
  retirementAge: 'retire_age',
  annualPremium: 'premium',
  annualGrowthRate: 'premium_growth',
};

interface EntryProps {
  id: string;
  visitName: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  inputMode?: 'numeric' | 'decimal';
  /** Shown inside the field, before and after the typed text. */
  before?: string;
  after?: string;
  error?: string;
  hint?: ReactNode;
}

function Entry({ id, visitName, label, value, onChange, inputMode = 'numeric', before, after, error, hint }: EntryProps) {
  const notes = [after && `${id}-unit`, error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ');
  return (
    <div data-field="true" data-visit-field={visitName} className="min-w-0">
      <label htmlFor={id} className="mb-1 block text-sm font-medium">
        {label}
      </label>
      <div className="flex h-12 items-center gap-1 rounded-lg border border-field bg-card px-3 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/30 has-aria-invalid:border-destructive">
        {before && (
          <span aria-hidden="true" className="text-muted-foreground">
            {before}
          </span>
        )}
        <input
          id={id}
          name={id}
          type="text"
          inputMode={inputMode}
          autoComplete="off"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={selectOnFocus}
          aria-invalid={error ? true : undefined}
          aria-describedby={notes || undefined}
          className="h-full w-full min-w-0 scroll-mt-28 bg-transparent text-base tabular-nums outline-none"
        />
        {after && (
          <span id={`${id}-unit`} className="shrink-0 text-sm text-muted-foreground">
            {before === '$' && <span className="sr-only">dollars </span>}
            {after}
          </span>
        )}
      </div>
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1 text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {hint ? (
        <p id={`${id}-hint`} className="mt-1 text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function HealthcareBridgeCalculator() {
  const [form, setForm] = useState<FormState>(() => kept?.form ?? DEFAULT_FORM);
  const [premiumTyped, setPremiumTyped] = useState(() => kept?.premiumTyped ?? false);
  // undefined: nothing estimated yet, the panel shows the example. null: a field changed since the estimate.
  const [result, setResult] = useState<BridgeEstimate | null | undefined>(() => kept?.result);
  const revealedRef = useRef(result);
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [agreeAlert, setAgreeAlert] = useState<string | null>(null);
  const checkboxRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLDetailsElement>(null);

  // 부속I T03 — hasUserInteracted guard: calc_input_start fires once on the
  // first real field edit; calculator_complete fires only when a result
  // renders AS A CONSEQUENCE of the user's own submit (never on load).
  const hasStartedRef = useRef(false);
  const lastCompleteAtRef = useRef(-Infinity);

  useLayoutEffect(() => {
    const ages = takeCarriedAges();
    if (ages) window.history.replaceState({ ...window.history.state, ...scenarioEntry(encodeAges(ages)) }, '', window.location.href);
    if (ages || takeFromAddress()) keepEstimate(null);
  }, []);
  useEffect(() => {
    // Defer the setState call out of the synchronous effect body (avoids
    // cascading-render lint warning; same pattern as CookieConsentBanner).
    queueMicrotask(() => {
      setTermsAccepted(readStoredConsent());
      const carried = initialFormFromHash(scenarioInHistory());
      if (kept || carried === DEFAULT_FORM) return;
      setForm(carried);
      setPremiumTyped(false);
      setResult(undefined);
    });
  }, []);
  useEffect(() => {
    const onHashChange = () => {
      const pasted = takeFromAddress();
      if (!pasted) return;
      setForm((prev) => ({ ...prev, currentAge: String(pasted.currentAge), retirementAge: String(pasted.retirementAge) }));
      setErrors({});
      setResult((prev) => (prev === undefined ? prev : null));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);
  useEarlyInput(formRef);
  useEffect(() => {
    if (result && result !== revealedRef.current) revealResult(resultRef.current);
    revealedRef.current = result;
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
    setResult((prev) => (prev === undefined ? prev : null));
  };

  const estimateNow = (agreed: boolean, pressedAt: number) => {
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
    const attempt = evaluateAgreeAttempt(agreed);
    setAgreeAlert(attempt.alert);
    // Opened on the element itself: a field inside a closed <details> cannot take the focus below.
    if (moreRef.current && problems.some(({ field }) => field === 'annualGrowthRate')) moreRef.current.open = true;
    if (problems.length > 0) {
      const [{ field }] = problems;
      document.getElementById(FIELD_IDS[field])?.focus();
      calcBlocked(form[field].trim() === '' ? 'missing' : 'invalid', VISIT_NAMES[field]);
    } else if (attempt.focusCheckbox) {
      checkboxRef.current?.focus();
      calcBlocked('terms', 'terms');
    }
    if (!attempt.accepted) return;
    const computed = estimate(parsed);
    if (computed) {
      setResult(computed);
      keepEstimate({ form, premiumTyped, result: computed });
    }

    // Only a successful computation renders an actual RESULT —
    // a validation-error list is not a "result" per T03, so calculator_complete
    // stays scoped to real output. Debounced so rapid re-submits (e.g.
    // double-click) emit at most one event per 2s.
    if (computed) {
      if (pressedAt - lastCompleteAtRef.current >= COMPLETE_DEBOUNCE_MS) {
        lastCompleteAtRef.current = pressedAt;
        trackEvent('calculator_complete', {
          calc_type: CALC_TYPE,
          ...(!IS_SENSITIVE_SITE && !computed.noGapNeeded
            ? { result_bucket: bucketTotalCost(computed.totalEstimatedCost) }
            : {}),
        });
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    estimateNow(termsAccepted, e.timeStamp);
  };

  const entry = (field: FieldName) => ({
    id: FIELD_IDS[field],
    visitName: VISIT_NAMES[field],
    value: form[field],
    error: errors[field],
    onChange: (value: string) => edit({ [field]: value }),
  });

  const rate = form.annualGrowthRate.trim() || '0';

  const pending = result === undefined && form !== DEFAULT_FORM;
  const ownCaption = form === DEFAULT_FORM ? 'Your inputs: still the example' : `Your inputs${result ? `: retire at ${result.retirementAge}` : ''}`;

  const showForm = () => {
    formRef.current?.focus({ preventScroll: true });
    revealResult(formRef.current);
  };

  return (
    <div className="lg:grid lg:grid-cols-[24rem_minmax(0,1fr)] lg:items-start lg:gap-x-12">
      <form
        ref={formRef}
        method="dialog"
        autoComplete="off"
        noValidate
        onSubmit={handleSubmit}
        aria-label="Healthcare bridge cost estimator"
        data-visit-calc="healthcare_bridge"
        tabIndex={-1}
        className="scroll-mt-20 space-y-4 outline-none"
      >
        <div className="grid grid-cols-2 items-start gap-x-3">
          <Entry {...entry('currentAge')} label="Your age now" />
          <Entry {...entry('retirementAge')} label="Age when you retire" />
        </div>
        <Entry
          {...entry('annualPremium')}
          value={premiumTyped ? form.annualPremium : Math.round(example ?? HEALTHCARE_EXAMPLE.annualPremium).toLocaleString('en-US')}
          label="Yearly premium when you retire"
          inputMode="decimal"
          before="$"
          after="a year"
          hint={
            <>
              {premiumTyped ? null : 'The figure filled in is an example from 2027 bronze plan prices. '}
              Get your own price from{' '}
              <a href="https://www.healthcare.gov" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                healthcare.gov
              </a>
              , or start from{' '}
              <a href="#price-by-state-heading" className="underline underline-offset-2">
                your state average
              </a>
              .
            </>
          }
        />

        <details ref={moreRef} className="group">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-md py-1.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
            <ChevronDown
              className="size-4 shrink-0 transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none"
              aria-hidden="true"
            />
            <span>
              <span className="font-medium">More options</span>
              <span className="text-muted-foreground tabular-nums">
                : {rate}% yearly increase, {form.priceByAge ? 'price rises with age' : 'one price for all ages'}
              </span>
            </span>
          </summary>
          <div className="space-y-4 pt-2">
            <p id="hb-premium-basis" className="max-w-note text-sm text-muted-foreground">
              {premiumTyped
                ? null
                : `The example premium is the 2027 average for the lowest-cost bronze plan at ${HEALTHCARE_EXAMPLE.retirementAge} in the states that use HealthCare.gov, which leaves out New York and Vermont${
                    example === null ? '' : ', moved to your retirement age by the federal price-by-age table'
                  }. `}
              Prices from healthcare.gov and the state averages are today&apos;s prices, before Marketplace savings, and will likely be
              higher when you retire.
            </p>
            <Entry
              {...entry('annualGrowthRate')}
              label="Yearly price increase"
              inputMode="decimal"
              after="%"
              hint="On top of your age. 5 is an example, not a published figure. Leave blank for 0%."
            />
            <div data-visit-field="price_by_age" className="flex items-start gap-3">
              <input
                id="hb-price-by-age"
                type="checkbox"
                checked={form.priceByAge}
                onChange={(e) => edit({ priceByAge: e.target.checked })}
                className={`mt-0.5 ${CHECKBOX}`}
              />
              <label htmlFor="hb-price-by-age" className="text-sm">
                Raise the premium with age, by the federal price-by-age table. Clear this in New York and Vermont, or for coverage with
                one price for all ages. D.C., Massachusetts and Utah use their own tables, so totals there will differ.
              </label>
            </div>
          </div>
        </details>

        <div>
          <div data-visit-field="terms" className="flex items-start gap-3">
            <input
              ref={checkboxRef}
              id="hb-terms-checkbox"
              type="checkbox"
              checked={termsAccepted}
              onChange={(e) => {
                const next = e.target.checked;
                setTermsAccepted(next);
                if (!next) return;
                writeStoredConsent();
                setAgreeAlert(null);
                // The press refused a moment ago goes through; a tick nobody asked for starts nothing (contract K70).
                if (agreeAlert !== null) estimateNow(true, e.timeStamp);
              }}
              aria-invalid={agreeAlert !== null}
              aria-describedby="hb-terms-alert"
              className={`mt-2.5 ${CHECKBOX}`}
            />
            <label htmlFor="hb-terms-checkbox" className="py-2 text-sm">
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

          <p id="hb-terms-alert" role="alert" className="pb-2 text-sm text-destructive empty:hidden">
            {agreeAlert}
          </p>
        </div>

        <Button type="submit" className="h-12 w-full px-6 text-base sm:max-lg:w-auto sm:max-lg:min-w-64">
          Estimate my insurance cost
        </Button>
      </form>

      <div ref={resultRef} aria-live="polite" className="mt-10 min-w-0 scroll-mt-20 lg:mt-0">
        <BridgeAnswerPanel
          caption={pending ? NOT_YOUR_NUMBERS : result === undefined ? `Example: retire now at ${HEALTHCARE_EXAMPLE.retirementAge}` : ownCaption}
          estimate={result === undefined ? EXAMPLE : result}
          pending={pending}
          onChangeInputs={result === undefined ? undefined : showForm}
        />
      </div>
    </div>
  );
}
