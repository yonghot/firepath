// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, createElement, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ClearMyDataLink } from '@/components/common/clear-my-data-link';
import { RecentCalculations } from '@/components/common/recent-calculations';
import { StartsOverOnClear } from '@/components/common/starts-over-on-clear';
import { CalculatorClient } from '@/components/features/calculator/calculator-client';
import { HealthcareBridgeCalculator, keepEstimate } from '@/components/features/healthcare/healthcare-bridge-calculator';
import { TooltipProvider } from '@/components/ui/tooltip';
import { DEFAULT_INPUT } from '@/constants/fire-defaults';
import { CLEARED_KEY, countClearing, timesCleared } from '@/lib/clear-my-data';
import { encodeState } from '@/lib/engine/url-state';
import { acceptTerms } from '@/lib/terms-consent';
import { useCalculatorStore } from '@/stores/calculator.store';
import { useScenarioStore } from '@/stores/scenario.store';

const SAVED_AFTER = 350;
let root: Root;
let host: HTMLElement;

beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});
beforeEach(() => {
  window.localStorage.clear();
  window.history.replaceState(null, '', '/');
  Element.prototype.scrollIntoView = vi.fn();
  useCalculatorStore.getState().resetToDefaults();
  useScenarioStore.setState({ scenarios: [] });
  keepEstimate(null);
  host = document.createElement('div');
  document.body.append(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
});

const page = (content: ReactElement) =>
  createElement(
    QueryClientProvider,
    { client: new QueryClient() },
    createElement(TooltipProvider, null, createElement(StartsOverOnClear, null, content), createElement(ClearMyDataLink)),
  );
const show = async (content: ReactElement) => {
  root = createRoot(host);
  await act(async () => root.render(page(content)));
};
const home = () => createElement('div', null, createElement(CalculatorClient), createElement(RecentCalculations));
const text = () => host.textContent!.replace(/\s+/g, ' ');
const press = (name: string) =>
  act(async () => [...host.querySelectorAll('button')].find((b) => b.textContent!.trim() === name)!.click());
const settle = () => act(async () => new Promise((done) => setTimeout(done, SAVED_AFTER)));
const type = async (field: HTMLInputElement, value: string) => {
  await act(async () => {
    field.focus();
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(field, value);
    field.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await act(async () => field.blur());
};
const field = (label: string) => {
  const own = [...host.querySelectorAll('label')].find((l) => l.textContent!.includes(label))!;
  return host.querySelector<HTMLInputElement>(`#${CSS.escape(own.htmlFor)}`)!;
};
/** What the button does in another tab, as far as this one can see. */
const clearedElsewhere = () => {
  window.localStorage.clear();
  window.localStorage.setItem(CLEARED_KEY, String(timesCleared() + 1));
};
const ours = () => Object.keys(window.localStorage).filter((key) => /^cc_|scenario/.test(key));

async function ownNumbers() {
  acceptTerms();
  await show(home());
  await type(field('Saved and invested so far'), '412345');
  await act(async () => void useScenarioStore.getState().addScenario('Mine', useCalculatorStore.getState().input));
  await settle();
  expect(useCalculatorStore.getState().input.currentNetWorth).toBe(412_345);
  expect(window.history.state.scenario).toBe(encodeState({ ...DEFAULT_INPUT, currentNetWorth: 412_345 }));
  expect(ours().length).toBeGreaterThanOrEqual(3);
}

function expectExample() {
  expect(useCalculatorStore.getState().input).toEqual(DEFAULT_INPUT);
  expect(host.innerHTML).not.toMatch(/412,?345/);
  expect([...host.querySelectorAll('input')].map((el) => el.value).join()).not.toMatch(/412,?345/);
  expect(text()).toContain('still the example');
  expect(text()).not.toContain('Continue where you left off');
  expect(text()).not.toContain('Mine');
}

describe('"Clear my data" empties the page on the screen as well as the storage', () => {
  it('the calculator, the saved scenarios and the recent list are gone, and nothing is written back', async () => {
    await ownNumbers();
    await press('Clear my saved calculator data');
    expectExample();
    await settle();
    expect(ours()).toEqual([]);
    expect(window.history.state?.scenario ?? '').toBe('');
    await act(async () => root.unmount());
    await show(home());
    expectExample();
    expect(text()).not.toContain('Recent calculations');
  });

  it('works a second time in the same visit', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      await ownNumbers();
      await press('Clear my saved calculator data');
      expect(text()).toContain('Data cleared');
      await act(async () => vi.advanceTimersByTime(2600));
      await type(field('Saved and invested so far'), '412345');
      await press('Clear my saved calculator data');
      expectExample();
    } finally {
      vi.useRealTimers();
    }
  });

  it('the insurance estimate goes back to its example', async () => {
    await show(createElement(HealthcareBridgeCalculator));
    const fresh = text();
    await type(host.querySelector<HTMLInputElement>('#hb-current-age')!, '53');
    await type(host.querySelector<HTMLInputElement>('#hb-retirement-age')!, '58');
    await act(async () => host.querySelector<HTMLInputElement>('input[type="checkbox"][id*="terms"], [data-terms-consent] input, form input[type="checkbox"]:last-of-type')!.click());
    await act(async () => host.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
    expect(host.querySelector<HTMLInputElement>('#hb-current-age')!.value).toBe('53');
    await press('Clear my saved calculator data');
    expect(host.querySelector<HTMLInputElement>('#hb-current-age')!.value).not.toBe('53');
    expect(host.querySelector<HTMLInputElement>('#hb-retirement-age')!.value).not.toBe('58');
    expect(text().replace('Data cleared', 'Clear my saved calculator data')).toBe(fresh);
  });

  it('Back to an address of before finds the example, one of after finds its numbers', async () => {
    const before = encodeState({ ...DEFAULT_INPUT, currentAge: 47 });
    await ownNumbers();
    await press('Clear my saved calculator data');
    await act(async () => root.unmount());

    window.history.replaceState({ scenario: before }, '', '/');
    await show(home());
    expectExample();

    await type(field('Saved and invested so far'), '512345');
    await settle();
    const after = window.history.state;
    await act(async () => root.unmount());
    useCalculatorStore.getState().resetToDefaults();
    window.history.replaceState(after, '', '/');
    await show(home());
    expect(useCalculatorStore.getState().input.currentNetWorth).toBe(512_345);
  });

  it('another tab hears of it, and of nothing else', async () => {
    await ownNumbers();
    const heard = (key: string) => act(async () => void window.dispatchEvent(new StorageEvent('storage', { key })));
    await heard('cc_state_fire_timeline');
    await heard('cc_recent');
    expect(useCalculatorStore.getState().input.currentNetWorth).toBe(412_345);
    clearedElsewhere();
    await heard(CLEARED_KEY);
    expectExample();
  });

  it('a page that Back brings back whole finds a clearing it missed, and only that', async () => {
    await ownNumbers();
    const shown = () => act(async () => void window.dispatchEvent(new Event('pageshow')));
    await shown();
    expect(useCalculatorStore.getState().input.currentNetWorth).toBe(412_345);
    clearedElsewhere();
    await shown();
    expect(useCalculatorStore.getState().input).toEqual(DEFAULT_INPUT);
  });

  it('a scenario saved in another tab after the clearing is shown here and stays saved', async () => {
    await ownNumbers();
    await act(async () => void useScenarioStore.getState().addScenario('Old', { ...DEFAULT_INPUT, currentAge: 47 }));
    const old = window.localStorage.getItem('firepath-scenarios')!;
    clearedElsewhere();
    window.localStorage.setItem('firepath-scenarios', old.replace('"Old"', '"New"'));
    await act(async () => void window.dispatchEvent(new Event('pageshow')));
    expect(useScenarioStore.getState().scenarios.map((s) => s.name)).toEqual(['Mine', 'New']);
    expect(window.localStorage.getItem('firepath-scenarios')).toContain('"New"');
  });

  it('after a reload the count still tells older addresses of this tab from later ones', async () => {
    const own = encodeState({ ...DEFAULT_INPUT, currentAge: 47 });
    window.localStorage.setItem(CLEARED_KEY, '3');
    vi.resetModules();
    const { scenarioEntry, scenarioInHistory } = await import('@/hooks/use-scenario-history');
    for (const [entry, found] of [[{ scenario: own }, ''], [{ scenario: own, cleared: 2 }, ''], [{ scenario: own, cleared: 3 }, own], [scenarioEntry(own), own]] as const) {
      window.history.replaceState(entry, '', '/');
      expect(scenarioInHistory(), JSON.stringify(entry)).toBe(found);
    }
  });

  it('the count is no calculator data: the button leaves it, and it holds a number only', async () => {
    await ownNumbers();
    const before = Number(window.localStorage.getItem(CLEARED_KEY));
    await press('Clear my saved calculator data');
    expect(Number(window.localStorage.getItem(CLEARED_KEY))).toBeGreaterThan(before);
    expect(window.localStorage.getItem(CLEARED_KEY)).toMatch(/^\d+$/);
  });

  it('does not throw where storage is blocked', async () => {
    await show(home());
    const blocked = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    await act(async () => {
      countClearing();
    });
    blocked.mockRestore();
    expect(useCalculatorStore.getState().input).toEqual(DEFAULT_INPUT);
  });
});
