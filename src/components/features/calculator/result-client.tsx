'use client';

import { useScenarioHistory } from '@/hooks/use-scenario-history';
import { ResultsPanel } from '@/components/features/calculator/results-panel';
import { ResultRelated } from '@/components/features/calculator/result-related';
import { ShareResultButtons } from '@/components/features/calculator/share-result-buttons';
import { TermsGate } from '@/components/compliance/TermsGate';
import { useGatedResult } from '@/hooks/use-gated-result';
import { Button } from '@/components/ui/button';
import { Calculator } from 'lucide-react';
import Link from 'next/link';

export function ResultClient() {
  useScenarioHistory();
  const { gated, accepted } = useGatedResult();

  return (
    <>
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-4xl font-bold">This Scenario&apos;s FIRE Results</h1>
        <div className="flex gap-2">
          {accepted === true && <ShareResultButtons />}
          <Link href="/">
            <Button size="sm">
              <Calculator className="h-4 w-4 mr-1" />
              Edit
            </Button>
          </Link>
        </div>
      </div>

      <TermsGate className="space-y-6">
        <ResultsPanel gated={gated} accepted={accepted} showActions={false} />
      </TermsGate>

      <ResultRelated output={gated.output} input={gated.input} />
    </>
  );
}
