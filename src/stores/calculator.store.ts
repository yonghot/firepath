'use client';

import { create } from 'zustand';
import type { FIREInput, FIREOutput } from '@/types/fire.types';
import { DEFAULT_INPUT } from '@/constants/fire-defaults';
import { calculateFIRE } from '@/lib/engine/fire-calculator';
import { onDataCleared } from '@/lib/clear-my-data';

interface CalculatorState {
  input: FIREInput;
  output: FIREOutput;
  /** Moves with every press that fills the form (updateInput, fillInput), never with setInput or resetToDefaults: CalculatorClient saves on it. */
  interactionCount: number;
  /** The visitor's own entry stands in the form, not an example, a shared link or a save: only then may calc_input_start and calculator_complete go out. */
  entered: boolean;
  advancedOpen: boolean;
  /** A field holds typed text that is not in `input` yet. */
  editing: boolean;
  setEditing: (editing: boolean) => void;
  setAdvancedOpen: (open: boolean) => void;
  updateInput: <K extends keyof FIREInput>(key: K, value: FIREInput[K]) => void;
  /** An example, or the visitor's numbers put back after one. */
  fillInput: (input: FIREInput) => void;
  setInput: (input: FIREInput) => void;
  resetToDefaults: () => void;
}

const initialOutput = calculateFIRE(DEFAULT_INPUT);

export const useCalculatorStore = create<CalculatorState>((set) => ({
  input: DEFAULT_INPUT,
  output: initialOutput,
  interactionCount: 0,
  entered: false,
  advancedOpen: false,
  editing: false,

  setEditing: (editing) => set({ editing }),
  setAdvancedOpen: (open) => set({ advancedOpen: open }),

  updateInput: (key, value) =>
    set((state) => {
      const newInput = { ...state.input, [key]: value };
      return {
        input: newInput,
        output: calculateFIRE(newInput),
        interactionCount: state.interactionCount + 1,
        entered: true,
      };
    }),

  fillInput: (input) =>
    set((state) => ({ input, output: calculateFIRE(input), interactionCount: state.interactionCount + 1, entered: false })),

  setInput: (input) =>
    set({ input, output: calculateFIRE(input), entered: false }),

  resetToDefaults: () =>
    set({ input: DEFAULT_INPUT, output: initialOutput, entered: false }),
}));

onDataCleared(() => useCalculatorStore.setState({ input: DEFAULT_INPUT, output: initialOutput, entered: false, advancedOpen: false, editing: false }));
