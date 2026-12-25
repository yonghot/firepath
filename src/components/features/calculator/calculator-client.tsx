'use client';

import { useEffect, useRef, useState } from 'react';
import { useCalculatorStore } from '@/stores/calculator.store';
import { useScenarioStore } from '@/stores/scenario.store';
import { useScenarioHistory } from '@/hooks/use-scenario-history';
import { CalculatorPanel } from '@/components/features/calculator/calculator-panel';
import { CalculatorPresets } from '@/components/features/calculator/calculator-presets';
import { ResultsPanel } from '@/components/features/calculator/results-panel';
import { GrowthChartSection } from '@/components/features/calculator/growth-chart-section';
import { ScenarioManager } from '@/components/features/scenario/scenario-manager';
import { ScenarioComparison } from '@/components/features/scenario/scenario-comparison';
import { MonteCarloPanel } from '@/components/features/monte-carlo/monte-carlo-panel';
import { PortfolioPanel } from '@/components/features/portfolio/portfolio-panel';
import { ResultRelated } from '@/components/features/calculator/result-related';
import { SpendingDrop } from '@/components/features/calculator/spending-drop';
import { TermsConsentRow, focusTermsConsent, showInputs, showResults } from '@/components/compliance/TermsGate';
import { ResultDisclaimer } from '@/components/compliance/ResultDisclaimer';
import { ContinueBanner } from '@/components/common/continue-banner';
import { Button } from '@/components/ui/button';
import type { FIREInput, Scenario } from '@/types/fire.types';
import { trackEvent, IS_SENSITIVE_SITE } from '@/lib/analytics';
import { useCalculatorPersistence } from '@/hooks/use-calculator-persistence';
import { useGatedResult } from '@/hooks/use-gated-result';
import { sameInput } from '@/lib/engine/example-scenarios';

type ViewMode = 'calculator' | 'compare';

/** Stable calc_type slug for this calculator (부속I T03). */
const CALC_TYPE = 'fire_timeline';
/** Minimum ms between calculator_complete events per calc_type (debounce). */
const COMPLETE_DEBOUNCE_MS = 2000;

/**
 * Coarse, output-derived bucket for the Regular-FIRE target amount — never
 * the raw dollar value. FIREPath is not IS_SENSITIVE_SITE, so this is safe
 * to include; the caller still gates on IS_SENSITIVE_SITE defensively should
 * this component ever be reused on a sensitive site build.
 */
function bucketTargetAmount(targetAmount: number): string {
  if (targetAmount < 500_000) return 'under_500k';
  if (targetAmount < 1_000_000) return '500k_1m';
  if (targetAmount < 2_500_000) return '1m_2.5m';
  return 'over_2.5m';
}

const isShown = (saved: FIREInput) => sameInput(saved, useCalculatorStore.getState().input);

interface CalculatorClientProps {
  premiumAvailable?: boolean;
  embedded?: boolean;
  /** ISO date of the page's last real content change, shown with the disclaimer. */
  lastUpdated?: string;
}

export function CalculatorClient({ premiumAvailable = false, embedded = false, lastUpdated }: CalculatorClientProps) {
  const { input, output, interactionCount, setInput } = useCalculatorStore();
  const { scenarios, compareIds } = useScenarioStore();
  const [viewMode, setViewMode] = useState<ViewMode>('calculator');

  useScenarioHistory();
  const { gated, accepted } = useGatedResult();

  const [consentReason, setConsentReason] = useState<string | null>(null);
  const handleCompare = () => {
    if (accepted === true) {
      setViewMode('compare');
      requestAnimationFrame(showResults);
      return;
    }
    setConsentReason('Agree to the terms to compare scenarios.');
    focusTermsConsent();
  };

  const handleBack = () => {
    setViewMode('calculator');
    requestAnimationFrame(showResults);
  };

  // 부속I T16 — localStorage persistence. save() is called from the same
  // interaction effect below (only on a REAL user-driven change, never on
  // the default render). applyRestore() hydrates via setInput() — like
  // hash-restoration (T15), this does NOT bump interactionCount, so
  // restoring a save never itself fires calculator_complete.
  const { pendingRestore, applyRestore, dismissRestore, save } = useCalculatorPersistence<FIREInput>({
    calcType: CALC_TYPE,
    path: '/',
    onRestore: setInput,
    isShown,
  });

  // 부속I T03 — calc_input_start / calculator_complete funnel.
  // interactionCount only increments on a real user-driven slider/field
  // change (see calculator.store.ts updateInput) — never on the initial
  // SSR/default render, hash-restored state, or resetToDefaults. This is the
  // hasUserInteracted guard: calc_input_start fires exactly once on the
  // first real change, calculator_complete fires on every change after that
  // (debounced to at most one per 2s) since a result re-renders as a direct
  // consequence of each interaction.
  const hasStartedRef = useRef(interactionCount > 0);
  const lastInteractionCountRef = useRef(interactionCount);
  const lastCompleteAtRef = useRef(0);

  useEffect(() => {
    if (interactionCount === 0) return;
    if (interactionCount === lastInteractionCountRef.current) return;
    lastInteractionCountRef.current = interactionCount;

    if (!hasStartedRef.current) {
      hasStartedRef.current = true;
      trackEvent('calc_input_start', { calc_type: CALC_TYPE });
    }

    // 부속I T16 — persist the latest real input state on every actual change
    // (not gated by the calculator_complete debounce below; auto-save should
    // reflect the user's current inputs even between debounce windows).
    save(input);

    const now = Date.now();
    if (now - lastCompleteAtRef.current < COMPLETE_DEBOUNCE_MS) return;
    lastCompleteAtRef.current = now;
    trackEvent('calculator_complete', {
      calc_type: CALC_TYPE,
      ...(!IS_SENSITIVE_SITE
        ? { result_bucket: bucketTargetAmount(output.results.regular.targetAmount) }
        : {}),
    });
    // `output`/`save`/`input` are intentionally excluded from deps: they're
    // read at event-fire time only (latest value via closure over component
    // scope on each render), and this effect must key SOLELY on
    // interactionCount (the hasUserInteracted signal) — reacting to their
    // changes too would break the debounce-per-interaction contract.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [interactionCount]);

  const compareScenarios: [Scenario, Scenario] | null = (() => {
    if (!compareIds) return null;
    const first = scenarios.find((s) => s.id === compareIds[0]);
    const second = scenarios.find((s) => s.id === compareIds[1]);
    return first && second ? [first, second] : null;
  })();

  const comparing = viewMode === 'compare' && compareScenarios !== null;

  return (
    <div className="lg:grid lg:grid-cols-[24rem_minmax(0,1fr)] lg:items-start lg:gap-x-12">
      <div
        data-calculator-form="true"
        tabIndex={-1}
        className="scroll-mt-20 outline-none lg:top-20 lg:[@media(min-height:54rem)]:not-has-[details[open]]:sticky"
      >
        <CalculatorPanel />
        {accepted === true ? (
          <Button type="button" onClick={showResults} className="mt-4 h-12 w-full text-base lg:hidden">
            View results
          </Button>
        ) : (
          <TermsConsentRow className="mt-2" reason={consentReason} />
        )}
        <div className="mt-4">
          {pendingRestore !== null ? (
            <ContinueBanner onApply={applyRestore} onDismiss={dismissRestore} />
          ) : (
            <CalculatorPresets onApply={showResults} />
          )}
        </div>
      </div>

      <div className="mt-10 min-w-0 space-y-16 lg:mt-0">
        {comparing ? (
          <ScenarioComparison scenarios={compareScenarios} onBack={handleBack} />
        ) : (
          <ResultsPanel gated={gated} accepted={accepted} embedded={embedded} onChangeInputs={showInputs} note={<SpendingDrop gated={gated} />} />
        )}

        <ResultRelated output={gated.output} input={gated.input} example={gated.isExample} embedded={embedded} />

        <ScenarioManager onCompare={handleCompare} agreed={accepted === true} />

        {premiumAvailable && !comparing && (
          <>
            <MonteCarloPanel input={gated.input} results={gated.output.results} isPremium={false} embedded={embedded} />
            <PortfolioPanel input={gated.input} results={gated.output.results} isPremium={false} embedded={embedded} />
          </>
        )}

        {!comparing && <GrowthChartSection input={gated.input} output={gated.output} example={gated.isExample} />}

        <ResultDisclaimer lastUpdated={lastUpdated} embedded={embedded} />
      </div>
    </div>
  );
}
