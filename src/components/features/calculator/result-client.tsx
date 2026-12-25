'use client';

import { useScenarioHistory } from '@/hooks/use-scenario-history';
import { ResultsPanel } from '@/components/features/calculator/results-panel';
import { ResultRelated } from '@/components/features/calculator/result-related';
import { GrowthChartSection } from '@/components/features/calculator/growth-chart-section';
import { ButtonLink } from '@/components/common/button-link';
import { ResultDisclaimer } from '@/components/compliance/ResultDisclaimer';
import { TermsConsentRow } from '@/components/compliance/TermsGate';
import { useGatedResult } from '@/hooks/use-gated-result';

export function ResultClient() {
  useScenarioHistory();
  const { gated, accepted } = useGatedResult();

  return (
    <div className="space-y-16">
      <div className="space-y-6">
        {accepted !== true && <TermsConsentRow />}
        <ResultsPanel gated={gated} accepted={accepted} />
        <ButtonLink href="/" variant="outline">
          Change the numbers
        </ButtonLink>
      </div>
      <ResultRelated output={gated.output} input={gated.input} example={gated.isExample} />
      <GrowthChartSection input={gated.input} output={gated.output} example={gated.isExample} />
      <ResultDisclaimer />
    </div>
  );
}
