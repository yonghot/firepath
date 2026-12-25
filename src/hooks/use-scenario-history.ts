'use client';

import { useEffect, useLayoutEffect } from 'react';
import { useCalculatorStore } from '@/stores/calculator.store';
import { decodeState, encodeState } from '@/lib/engine/url-state';
import type { FIREInput } from '@/types/fire.types';

const SAVE_AFTER_MS = 300;

/** Google's ad code sends the whole page address, # included, so a scenario found there moves into the history entry, which also survives a reload. */
export function takeFromAddress(): FIREInput | null {
  const { hash, pathname, search } = window.location;
  const scenario = decodeState(hash);
  // Without __NA in the new state, Next copies its own and updates the address it keeps.
  if (scenario) window.history.replaceState({ scenario: hash.slice(1) }, '', `${pathname}${search}`);
  return scenario;
}

export const scenarioInHistory = (): string => window.history.state?.scenario ?? '';

function save(input: FIREInput) {
  try {
    window.history.replaceState({ ...window.history.state, scenario: encodeState(input) }, '', window.location.href);
  } catch {
    // Safari allows 100 calls in 30 seconds.
  }
}

export function useScenarioHistory() {
  const { input, setInput } = useCalculatorStore();

  // A layout effect, so the address is clean before any ad slot's effect asks for an ad.
  useLayoutEffect(() => {
    // Back on the page inside the app, the store is newer than the history entry.
    const untouched = encodeState(useCalculatorStore.getState().input) === '';
    const scenario = takeFromAddress() ?? (untouched ? decodeState(scenarioInHistory()) : null);
    if (scenario) setInput(scenario);
  }, [setInput]);

  useEffect(() => {
    const onHashChange = () => {
      const pasted = takeFromAddress();
      if (pasted) setInput(pasted);
      else save(useCalculatorStore.getState().input);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [setInput]);

  useEffect(() => {
    const timer = setTimeout(() => save(input), SAVE_AFTER_MS);
    return () => clearTimeout(timer);
  }, [input]);
}
