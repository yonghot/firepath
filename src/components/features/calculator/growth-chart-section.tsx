'use client';

import type { FIREInput, FIREOutput } from '@/types/fire.types';
import { FIRETimelineChart } from '@/components/features/calculator/fire-timeline-chart';
import { growthFinding, yearlySavings } from '@/lib/engine/result-view';
import { formatCurrencyFull } from '@/lib/utils/format';

interface GrowthChartSectionProps {
  input: FIREInput;
  output: FIREOutput;
  example?: boolean;
}

export function GrowthChartSection({ input, output, example = false }: GrowthChartSectionProps) {
  const yearly = yearlySavings(input);
  return (
    <section aria-labelledby="growth-chart-heading" data-visit-section="growth-chart">
      <h2 id="growth-chart-heading" className="text-2xl font-semibold text-balance">
        {`${example ? 'In this example, ' : ''}${growthFinding(input, output)}`}
      </h2>
      <p className="mt-1 mb-4 max-w-note text-sm text-muted-foreground">
        Savings by age in today&apos;s dollars, with {yearly > 0 ? `${formatCurrencyFull(yearly)} added each year` : 'nothing added'}.
        Each dot is the age a FIRE type is reached, in the colors used above.
      </p>
      <FIRETimelineChart output={output} />
    </section>
  );
}
