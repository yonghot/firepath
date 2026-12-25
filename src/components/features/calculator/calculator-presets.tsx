'use client';

import { useState } from 'react';
import { useCalculatorStore } from '@/stores/calculator.store';
import { CALCULATOR_PRESETS } from '@/constants/calculator-presets';
import { resolveScenario } from '@/lib/engine/example-scenarios';
import type { FIREInput } from '@/types/fire.types';

interface CalculatorPresetsProps {
  onApply: () => void;
}

const TEXT_BUTTON =
  'min-h-11 rounded-sm font-medium underline underline-offset-4 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

export function CalculatorPresets({ onApply }: CalculatorPresetsProps) {
  const current = useCalculatorStore((s) => s.input);
  const updateInput = useCalculatorStore((s) => s.updateInput);

  // Every field goes through updateInput(), the visitor's own edit path: setInput() would suppress calc_input_start and calculator_complete.
  const fill = (input: FIREInput) => {
    (Object.keys(input) as Array<keyof FIREInput>).forEach((key) => updateInput(key, input[key]));
  };
  const [mine, setMine] = useState<FIREInput | null>(null);

  const applyPreset = (input: FIREInput) => {
    if (resolveScenario(current).kind === 'custom') setMine(current);
    fill(input);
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
            className={TEXT_BUTTON}
          >
            {preset.short}
          </button>
        ))}
      </div>
      {mine && (
        <button
          type="button"
          onClick={() => {
            fill(mine);
            setMine(null);
          }}
          className={TEXT_BUTTON}
        >
          Back to my numbers
        </button>
      )}
    </div>
  );
}
