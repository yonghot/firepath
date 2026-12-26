/**
 * calculator.store.ts — unit tests
 *
 * interactionCount moves with every press that fills the form (CalculatorClient
 * saves on it), never on setInput() or resetToDefaults(). entered says whether
 * what stands there is the visitor's own entry: only then may calc_input_start
 * and calculator_complete go out.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { useCalculatorStore } from '@/stores/calculator.store';
import { DEFAULT_INPUT } from '@/constants/fire-defaults';
import { calculateFIRE } from '@/lib/engine/fire-calculator';

beforeEach(() => {
  useCalculatorStore.setState({
    input: DEFAULT_INPUT,
    interactionCount: 0,
    entered: false,
  });
});

describe('calculator.store entered (whose numbers stand in the form)', () => {
  const filled = { ...DEFAULT_INPUT, currentAge: 45 };

  it('is true after an entry, and false again after an example, a restore and a reset', () => {
    const { updateInput, fillInput, setInput, resetToDefaults } = useCalculatorStore.getState();
    expect(useCalculatorStore.getState().entered).toBe(false);
    for (const takeAway of [() => fillInput(filled), () => setInput(filled), resetToDefaults]) {
      updateInput('currentAge', 40);
      expect(useCalculatorStore.getState().entered).toBe(true);
      takeAway();
      expect(useCalculatorStore.getState().entered).toBe(false);
    }
  });

  it('an example fills every box at once, with its answer, and is one press to save', () => {
    useCalculatorStore.getState().fillInput(filled);
    const { input, output, interactionCount } = useCalculatorStore.getState();
    expect(input).toEqual(filled);
    expect(output).toEqual(calculateFIRE(filled));
    expect(interactionCount).toBe(1);
  });
});

describe('calculator.store interactionCount', () => {
  it('starts at 0 on the default/initial state', () => {
    expect(useCalculatorStore.getState().interactionCount).toBe(0);
  });

  it('increments on a real user-driven updateInput() call', () => {
    useCalculatorStore.getState().updateInput('currentAge', 40);
    expect(useCalculatorStore.getState().interactionCount).toBe(1);
  });

  it('increments once per updateInput() call, in order', () => {
    useCalculatorStore.getState().updateInput('currentAge', 40);
    useCalculatorStore.getState().updateInput('retirementAge', 60);
    useCalculatorStore.getState().updateInput('savingsRate', 0.3);
    expect(useCalculatorStore.getState().interactionCount).toBe(3);
  });

  it('does NOT increment on setInput() (URL-hash / shared-result hydration)', () => {
    useCalculatorStore.getState().setInput({ ...DEFAULT_INPUT, currentAge: 45 });
    expect(useCalculatorStore.getState().interactionCount).toBe(0);
  });

  it('does NOT increment on resetToDefaults()', () => {
    useCalculatorStore.getState().updateInput('currentAge', 40);
    expect(useCalculatorStore.getState().interactionCount).toBe(1);

    useCalculatorStore.getState().resetToDefaults();
    // resetToDefaults doesn't touch interactionCount at all — it stays at
    // whatever it was (guard logic lives in the consuming component's refs,
    // not the store), but critically a reset alone must not increment it.
    expect(useCalculatorStore.getState().interactionCount).toBe(1);
  });

  it('setInput() followed by a real updateInput() still increments exactly once', () => {
    useCalculatorStore.getState().setInput({ ...DEFAULT_INPUT, currentAge: 45 });
    expect(useCalculatorStore.getState().interactionCount).toBe(0);

    useCalculatorStore.getState().updateInput('currentAge', 50);
    expect(useCalculatorStore.getState().interactionCount).toBe(1);
  });
});
