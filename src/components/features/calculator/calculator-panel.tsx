'use client';

import { useRef } from 'react';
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

const VISIT_NAMES: Record<SliderConfig['key'], string> = {
  currentAge: 'age',
  annualExpenses: 'spending',
  annualIncome: 'income',
  savingsRate: 'savings_rate',
  currentNetWorth: 'invested',
  retirementAge: 'retire_age',
  expectedReturn: 'return_rate',
  inflation: 'inflation',
  safeWithdrawalRate: 'withdrawal_rate',
};
const PRIMARY_CONFIGS = SLIDER_CONFIGS.filter((config) => !config.advanced);
const ADVANCED_CONFIGS = SLIDER_CONFIGS.filter((config) => config.advanced);

export function CalculatorPanel() {
  const { input, updateInput, resetToDefaults, advancedOpen, setAdvancedOpen, setEditing } = useCalculatorStore();
  const rootRef = useRef<HTMLDivElement>(null);
  useEarlyInput(rootRef);

  const field = (config: SliderConfig) => (
    <NumberField
      key={config.key}
      visitName={VISIT_NAMES[config.key]}
      label={config.label}
      value={input[config.key]}
      min={config.min}
      max={config.max}
      step={config.step}
      unit={config.unit}
      per={config.per}
      className={config.wide ? 'min-[22.5rem]:col-span-2' : undefined}
      hint={config.key === 'savingsRate' ? `= ${formatCurrencyFull(yearlySavings(input))} a year` : undefined}
      onChange={(value) => updateInput(config.key, value)}
      onEditing={setEditing}
    />
  );

  return (
    <div ref={rootRef} data-calculator-inputs="true" data-visit-section="form">
      <div className="grid gap-x-3 gap-y-4 min-[22.5rem]:grid-cols-2 sm:max-lg:grid-cols-3">
        {PRIMARY_CONFIGS.map(field)}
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
        <Button type="button" variant="ghost" className="-ml-2.5" onClick={resetToDefaults} data-visit-field="reset">
          Reset all to the defaults
        </Button>
      </details>
    </div>
  );
}
