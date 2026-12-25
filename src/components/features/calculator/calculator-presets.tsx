'use client';

import { useCalculatorStore } from '@/stores/calculator.store';
import { CALCULATOR_PRESETS } from '@/constants/calculator-presets';
import type { FIREInput } from '@/types/fire.types';

interface CalculatorPresetsProps {
  onApply: () => void;
}

export function CalculatorPresets({ onApply }: CalculatorPresetsProps) {
  const updateInput = useCalculatorStore((s) => s.updateInput);

  // Every field goes through updateInput(), the visitor's own edit path: setInput() would suppress calc_input_start and calculator_complete.
  const applyPreset = (input: FIREInput) => {
    (Object.keys(input) as Array<keyof FIREInput>).forEach((key) => updateInput(key, input[key]));
    onApply();
  };

  return (
    <div data-testid="calculator-presets" className="text-sm">
      <p className="text-muted-foreground">Or try an example</p>
      <div className="flex flex-wrap gap-x-4">
        {CALCULATOR_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => applyPreset(preset.input)}
            aria-label={`${preset.short}: fill the calculator with the ${preset.label.replace(/^Try: /, '')} scenario`}
            className="min-h-11 rounded-sm font-medium underline underline-offset-4 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {preset.short}
          </button>
        ))}
      </div>
    </div>
  );
}
