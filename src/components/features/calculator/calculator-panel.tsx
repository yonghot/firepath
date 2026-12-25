'use client';

import { Fragment, useId, useRef } from 'react';
import { ChevronDown } from 'lucide-react';
import { NumberField } from '@/components/features/calculator/number-field';
import { Button } from '@/components/ui/button';
import { useCalculatorStore } from '@/stores/calculator.store';
import { useEarlyInput } from '@/hooks/use-early-input';
import { SLIDER_CONFIGS } from '@/constants/fire-defaults';
import { yearlySavings } from '@/lib/engine/result-view';
import { advancedSummary } from '@/lib/utils/advanced-inputs';
import { formatCurrencyFull } from '@/lib/utils/format';
import type { SliderConfig } from '@/types/fire.types';

const PRIMARY_CONFIGS = SLIDER_CONFIGS.filter((config) => !config.advanced);
const ADVANCED_CONFIGS = SLIDER_CONFIGS.filter((config) => config.advanced);

export function CalculatorPanel() {
  const { input, updateInput, resetToDefaults, advancedOpen, setAdvancedOpen } = useCalculatorStore();
  const rootRef = useRef<HTMLDivElement>(null);
  useEarlyInput(rootRef);
  const savesId = useId();
  const yearly = yearlySavings(input);

  const field = (config: SliderConfig) => (
    <NumberField
      key={config.key}
      label={config.label}
      value={input[config.key]}
      min={config.min}
      max={config.max}
      step={config.step}
      unit={config.unit}
      per={config.per}
      className={config.wide ? 'min-[22.5rem]:col-span-2' : undefined}
      hintId={config.key === 'savingsRate' ? savesId : undefined}
      onChange={(value) => updateInput(config.key, value)}
    />
  );

  return (
    <div ref={rootRef} data-calculator-inputs="true">
      <div className="grid gap-x-3 gap-y-4 min-[22.5rem]:grid-cols-2 sm:max-lg:grid-cols-3">
        {PRIMARY_CONFIGS.map((config) => (
          <Fragment key={config.key}>
            {field(config)}
            {config.key === 'savingsRate' && (
              <p
                id={savesId}
                className="-mt-2 text-sm text-muted-foreground tabular-nums min-[22.5rem]:col-span-2 sm:max-lg:order-last sm:max-lg:col-span-3"
              >
                {`You save ${yearly > 0 ? `${formatCurrencyFull(yearly)} a year` : 'nothing'}. If you spend less and save the difference, raise the percentage too.`}
              </p>
            )}
          </Fragment>
        ))}
      </div>

      <details
        open={advancedOpen}
        onToggle={(event) => setAdvancedOpen(event.currentTarget.open)}
        className="group mt-2"
      >
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-md py-1.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
          <ChevronDown
            className="size-4 shrink-0 transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none"
            aria-hidden="true"
          />
          <span>
            <span className="font-medium">More options</span>
            <span className="text-muted-foreground tabular-nums">: {advancedSummary(input)}</span>
          </span>
        </summary>
        <div className="grid gap-x-3 gap-y-4 pt-2 pb-3 min-[22.5rem]:grid-cols-2 sm:max-lg:grid-cols-3">
          {ADVANCED_CONFIGS.map(field)}
        </div>
        <Button type="button" variant="ghost" className="-ml-2.5" onClick={resetToDefaults}>
          Reset all to the defaults
        </Button>
      </details>
    </div>
  );
}
