// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, createElement, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { CalculatorClient } from '@/components/features/calculator/calculator-client';
import { CalculatorPanel } from '@/components/features/calculator/calculator-panel';
import { CalculatorPresets } from '@/components/features/calculator/calculator-presets';
import { GrowthChartSection } from '@/components/features/calculator/growth-chart-section';
import { FIREResultRows } from '@/components/features/calculator/fire-result-rows';
import { ResultsPanel } from '@/components/features/calculator/results-panel';
import { SpendingDrop } from '@/components/features/calculator/spending-drop';
import { HealthcareBridgeCalculator } from '@/components/features/healthcare/healthcare-bridge-calculator';
import { ScenarioComparison } from '@/components/features/scenario/scenario-comparison';
import { ScenarioManager } from '@/components/features/scenario/scenario-manager';
import { TooltipProvider } from '@/components/ui/tooltip';
import { CALCULATOR_PRESETS } from '@/constants/calculator-presets';
import { DEFAULT_INPUT } from '@/constants/fire-defaults';
import { FIRE_LABELS, FIRE_TYPES } from '@/constants/fire-colors';
import { useGatedResult } from '@/hooks/use-gated-result';
import { gateResult } from '@/lib/engine/example-scenarios';
import { calculateFIRE } from '@/lib/engine/fire-calculator';
import { resultRows, yearlySavings } from '@/lib/engine/result-view';
import { resultNextSteps } from '@/lib/next-steps';
import { acceptTerms } from '@/lib/terms-consent';
import { revealResult } from '@/lib/utils/reveal-result';
import { useCalculatorStore } from '@/stores/calculator.store';
import { useScenarioStore } from '@/stores/scenario.store';
import type { FIREInput, Scenario } from '@/types/fire.types';

let root: Root;
let host: HTMLElement;

beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});
beforeEach(() => {
  window.localStorage.clear();
  Element.prototype.scrollIntoView = vi.fn();
  useCalculatorStore.getState().resetToDefaults();
  useScenarioStore.setState({ scenarios: [] });
  host = document.createElement('div');
  document.body.append(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
});

const show = (element: ReactElement) =>
  act(async () => {
    root = createRoot(host);
    root.render(createElement(QueryClientProvider, { client: new QueryClient() }, createElement(TooltipProvider, null, element)));
  });
const text = () => host.textContent!.replace(/\s+/g, ' ');
const button = (name: string) => [...host.querySelectorAll('button')].find((b) => b.textContent!.trim() === name);
const click = (name: string) => act(async () => button(name)!.click());
const change = (key: keyof FIREInput, value: number) => act(async () => useCalculatorStore.getState().updateInput(key, value));

const FAMILY: FIREInput = { ...DEFAULT_INPUT, currentAge: 42, annualIncome: 120_000, savingsRate: 0.3, currentNetWorth: 350_000, annualExpenses: 60_000 };
const saved = (name: string, input: FIREInput): Scenario => ({ id: name, name, input, output: calculateFIRE(input), createdAt: 0 });

describe('K65-2: spending and the savings percentage are tied, and the form says how', () => {
  it('the percentage shows what it comes to in dollars, follows the fields and is read with the field', async () => {
    await show(createElement(CalculatorPanel));
    const note = [...host.querySelectorAll('p')].find((p) => p.textContent!.startsWith('= $'))!;
    expect(note.textContent).toBe('= $24,000 a year');
    const described = [...host.querySelectorAll('input[aria-describedby]')].filter((el) => el.getAttribute('aria-describedby')!.split(' ').includes(note.id));
    expect(described).toHaveLength(1);
    expect(host.querySelector(`label[for="${described[0].id}"]`)!.textContent).toContain('You save');
    await change('annualIncome', 120_000);
    await change('savingsRate', 0.3);
    expect(note.textContent).toBe('= $36,000 a year');
    await change('savingsRate', 0);
    expect(note.textContent).toBe('= $0 a year');
  });

  const Under = () => createElement(SpendingDrop, { gated: useGatedResult().gated });
  const enter = (input: FIREInput) => act(async () => (Object.keys(input) as (keyof FIREInput)[]).forEach((key) => useCalculatorStore.getState().updateInput(key, input[key])));

  it('says nothing about a lower spending before the terms are agreed', async () => {
    await show(createElement(Under));
    await enter(FAMILY);
    await change('annualExpenses', 55_000);
    expect(text()).toBe('');
  });

  it('after a lower spending alone, says the savings stayed the same and offers to save the difference', async () => {
    await act(async () => acceptTerms());
    await show(createElement(Under));
    await change('currentAge', 42);
    await change('annualExpenses', 38_000);
    expect(text(), 'the spending before was the example, not the visitor').toBe('');
    await enter(FAMILY);
    expect(text()).toBe('');
    await change('annualExpenses', 61_000);
    expect(text(), 'a higher spending').toBe('');
    await change('annualExpenses', 60_000);
    await change('annualExpenses', 59_000);
    await change('savingsRate', 0.3);
    await change('annualExpenses', 60_000);
    await change('currentNetWorth', 350_000);
    await change('expectedReturn', 0.06);
    expect(text(), 'something else changed since').toBe('');
    await change('expectedReturn', 0.07);
    expect(calculateFIRE(FAMILY).results.regular.reachAge).toBe(59);
    for (const step of [59_000, 57_000, 55_000]) await change('annualExpenses', step);
    expect(useCalculatorStore.getState().output.results.regular.reachAge).toBe(58);
    expect(text()).toContain('This still saves $36,000 a year. If you also save the $5,000 you no longer spend: age 57, in 15 years.');
    await click('Save the $5,000 too');
    const { input, output } = useCalculatorStore.getState();
    expect(yearlySavings(input)).toBe(41_000);
    expect(output.results.regular.reachAge).toBe(57);
    expect(text()).toBe('');
  });
});

describe('K65: the comparison prints the figures of the single result', () => {
  const variants: [string, Partial<FIREInput>, Partial<FIREInput>][] = [
    ['spending', {}, { annualExpenses: 55_000 }],
    ['age and savings', { currentAge: 30, currentNetWorth: 0 }, { currentAge: 66, currentNetWorth: 900_000 }],
    ['nothing saved, never reached', { savingsRate: 0, currentNetWorth: 0 }, { savingsRate: 0.9 }],
    ['retirement age already past, enough saved', { currentAge: 60, retirementAge: 50 }, { currentNetWorth: 5_000_000 }],
    ['return below inflation', { expectedReturn: 0.02, inflation: 0.05 }, { safeWithdrawalRate: 0.06, retirementAge: 80 }],
  ];

  it.each(variants)('%s', async (_, first, second) => {
    const pair: [Scenario, Scenario] = [saved('One', { ...FAMILY, ...first }), saved('Two', { ...FAMILY, ...second })];
    await show(createElement('div', null, createElement(ScenarioComparison, { scenarios: pair, onBack: () => {} }), ...pair.map((s) => createElement(FIREResultRows, { key: s.id, rows: resultRows(s.input, s.output) }))));
    const [compared, ...single] = [...host.querySelectorAll('table')].map((table) => [...table.querySelectorAll('tbody tr')]);
    expect(single).toHaveLength(2);
    for (const type of FIRE_TYPES) {
      const name = FIRE_LABELS[type].replace(' FIRE', '');
      const mine = compared.find((row) => row.querySelector('th')!.textContent === name)!;
      single.forEach((rows, i) => {
        const cells = [...rows.find((row) => row.querySelector('a')!.textContent === name)!.querySelectorAll('td')].map((td) => td.textContent!);
        const cell = mine.querySelectorAll('td')[i].textContent!;
        expect(cell, `${name} age`).toContain(/^\d+$/.test(cells[0]) ? `Age ${cells[0]} ` : cells[0]);
        expect(cell.match(/\$[\d,]+/)![0], `${name} amount`).toBe(cells[1]);
        expect(cell.includes('/mo')).toBe(type !== 'coast');
      });
    }
  });

  it('Coast is the amount needed at the age beside it, not today', async () => {
    await show(createElement(ScenarioComparison, { scenarios: [saved('One', FAMILY), saved('Two', { ...FAMILY, annualExpenses: 55_000, savingsRate: 41 / 120 })], onBack: () => {} }));
    const coast = [...host.querySelectorAll('tbody tr')].find((row) => row.querySelector('th')!.textContent === 'Coast')!;
    expect([...coast.querySelectorAll('td')].map((td) => td.textContent!.replace(/\s+/g, ' ').trim())).toEqual(['Age 52 $914,084', 'Age 49 3 years earlier $747,408']);
    expect(text()).toContain('Two reaches Regular FIRE at age 57, 2 years earlier than One.');
  });
});

describe('K65-1: typed text that is not in the result yet', () => {
  const Panel = () => {
    const { gated, accepted } = useGatedResult();
    return createElement('div', null, createElement(CalculatorPanel), createElement(ResultsPanel, { gated, accepted }));
  };
  const field = (label: string) => {
    const id = [...host.querySelectorAll('label')].find((l) => l.textContent === label)!.htmlFor;
    return [...host.querySelectorAll('input')].find((input) => input.id === id)!;
  };
  const type = (label: string, value: string) =>
    act(async () => {
      field(label).focus();
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(field(label), value);
      field(label).dispatchEvent(new Event('input', { bubbles: true }));
    });
  const caption = () => host.querySelector('[data-result-caption] p')!.textContent;
  const answer = () => host.querySelector('[data-answer-number]')!;

  it('the answer says it belongs to the earlier inputs until the field is left', async () => {
    await act(async () => acceptTerms());
    await show(createElement(Panel));
    await change('annualExpenses', 60_000);
    expect(caption()).toBe('Your inputs');
    await type('Spending', '55,000');
    expect(caption()).toBe('Your earlier inputs');
    expect(answer().className).toContain('text-muted-foreground');
    expect(answer().textContent).toBe('$1,500,000');
    await act(async () => field('Spending').blur());
    expect(caption()).toBe('Your inputs');
    expect(answer().className).toContain('text-primary');
    expect(answer().textContent).toBe('$1,375,000');
  });

  it('a form that leaves the page while a field is typed in does not leave the label behind', async () => {
    await show(createElement(Panel));
    await type('Spending', '55,000');
    expect(useCalculatorStore.getState().editing).toBe(true);
    await act(async () => root.render(null));
    expect(useCalculatorStore.getState().editing).toBe(false);
  });

  it('an example stays called an example', () => {
    expect(gateResult({ input: DEFAULT_INPUT, output: calculateFIRE(DEFAULT_INPUT), accepted: null }).caption).toMatch(/^Example: /);
  });
});

describe('K51-a: the answer comes into view on a busy device too', () => {
  it('jumps when the smooth scroll has not started after 0.4 seconds, and leaves a moved page alone', () => {
    vi.useFakeTimers();
    const scroll = vi.fn();
    const result = document.createElement('div');
    result.scrollIntoView = scroll;
    result.getBoundingClientRect = () => ({ top: -900 }) as DOMRect;
    const at = vi.spyOn(window, 'scrollY', 'get').mockReturnValue(1200);
    try {
      revealResult(result);
      expect(scroll.mock.calls).toEqual([[{ block: 'start', behavior: 'smooth' }]]);
      vi.advanceTimersByTime(400);
      expect(scroll.mock.calls[1]).toEqual([{ block: 'start', behavior: 'instant' }]);
      revealResult(result);
      at.mockReturnValue(900);
      vi.advanceTimersByTime(400);
      expect(scroll).toHaveBeenCalledTimes(3);
      result.getBoundingClientRect = () => ({ top: 80 }) as DOMRect;
      revealResult(result);
      vi.advanceTimersByTime(400);
      expect(scroll).toHaveBeenCalledTimes(3);
    } finally {
      at.mockRestore();
      vi.useRealTimers();
    }
  });
});

describe('K65-1: sentences that repeat the example say so', () => {
  const output = calculateFIRE(DEFAULT_INPUT);

  it('in the next step and over the chart, and never with the visitor\'s own numbers', async () => {
    const reason = (example: boolean) => resultNextSteps(DEFAULT_INPUT, output, example).map((item) => item.reason);
    expect(reason(true)[0]).toMatch(/^In this example, reaching Regular FIRE at 54 leaves 11 years before Medicare/);
    expect(reason(false)[0]).toMatch(/^Reaching Regular FIRE at 54 leaves 11 years/);
    expect(reason(true)[1]).toMatch(/^Example: \$40,000 a year ÷/);
    expect(reason(false)[1]).toMatch(/^\$40,000 a year ÷/);
    await show(createElement(GrowthChartSection, { input: DEFAULT_INPUT, output, example: true }));
    expect(host.querySelector('h2')!.textContent).toMatch(/^In this example, \$50,000 plus \$24,000 a year could reach/);
  });

  it('the insurance example stops looking like an answer as soon as a field is changed', async () => {
    await show(createElement(HealthcareBridgeCalculator));
    const answer = () => host.querySelector('[data-answer-number]')!;
    expect(text()).toContain('Example: retire now at 50');
    expect(answer().className).toContain('text-primary');
    const age = host.querySelector<HTMLInputElement>('#hb-retirement-age')!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(age, '58');
      age.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(text()).toContain('Example, not your numbersPress Estimate my insurance cost for your total.');
    expect(answer().className).toContain('text-muted-foreground');
  });
});

describe('K65-5: the comparison is named by the question it answers', () => {
  const lines = () => [...host.querySelectorAll('li span span:last-child')].map((line) => line.textContent);

  it('each saved row shows the spending, the savings and the answer', async () => {
    useScenarioStore.getState().addScenario('Now', FAMILY);
    useScenarioStore.getState().addScenario('Less', { ...FAMILY, annualExpenses: 55_000 });
    await show(createElement(ScenarioManager, { onCompare: () => {}, agreed: true }));
    expect(host.querySelector('h2')!.textContent).toBe('What if you spent $5,000 less?');
    expect(lines()).toEqual(['Spends $60,000, saves $36,000 a year: age 59', 'Spends $55,000, saves $36,000 a year: age 58']);
    expect(text()).not.toContain('agree to the terms');
  });

  it('two rows never read alike when any other field sets them apart', async () => {
    for (const other of [{ currentAge: 43 }, { currentNetWorth: 0 }, { retirementAge: 60 }, { expectedReturn: 0.06 }, { inflation: 0.02 }, { safeWithdrawalRate: 0.035 }]) {
      useScenarioStore.setState({ scenarios: [saved('One', FAMILY), saved('Two', { ...FAMILY, ...other })] });
      await show(createElement(ScenarioManager, { onCompare: () => {}, agreed: false }));
      expect(new Set(lines()).size, Object.keys(other)[0]).toBe(2);
      await act(async () => root.unmount());
    }
    await show(createElement('div'));
  });

  it('gives no answer and says that the comparison waits, before the agreement', async () => {
    useScenarioStore.setState({ scenarios: [saved('One', FAMILY)] });
    await show(createElement(ScenarioManager, { onCompare: () => {}, agreed: false }));
    expect(lines()).toEqual(['Spends $60,000, saves $36,000 a year']);
    expect(text()).toContain('The comparison opens after you agree to the terms.');
  });
});

describe('K65-7: an example does not throw away what was entered', () => {
  it('offers the way back after an example replaced own numbers, and only then', async () => {
    await show(createElement(CalculatorPresets, { onApply: () => {} }));
    await click(CALCULATOR_PRESETS[0].short);
    expect(button('Back to my numbers')).toBeUndefined();
    await change('annualExpenses', 61_000);
    const mine = useCalculatorStore.getState().input;
    await click(CALCULATOR_PRESETS[1].short);
    await click(CALCULATOR_PRESETS[2].short);
    expect(useCalculatorStore.getState().input).toEqual(CALCULATOR_PRESETS[2].input);
    await click('Back to my numbers');
    expect(useCalculatorStore.getState().input).toEqual(mine);
    expect(button('Back to my numbers')).toBeUndefined();
  });
});

describe('K65-4: the insurance answer leads to the next question', () => {
  const read = (file: string) => readFileSync(join(process.cwd(), file), 'utf8');

  it('links to the income limits from inside the answer, and the contents list uses the visitor\'s words', async () => {
    await show(createElement(HealthcareBridgeCalculator));
    const link = host.querySelector<HTMLAnchorElement>('[aria-live="polite"] a[href="#income-heading"]')!;
    expect(link.textContent!.trim()).toBe('See the income limits');
    expect(read('src/app/(main)/healthcare-bridge/facts.tsx')).toContain('id="income-heading"');
    expect(read('src/app/(main)/healthcare-bridge/page.tsx')).toContain('label: "Income limits for savings and Medicaid"');
  });
});

describe('K65-13: the saved numbers are offered only when they are not on the screen already', () => {
  it('offers them on a new visit, not after a link and Back', async () => {
    acceptTerms();
    await show(createElement(CalculatorClient));
    await change('currentAge', 42);
    await act(async () => root.unmount());
    await show(createElement(CalculatorClient));
    expect(useCalculatorStore.getState().input.currentAge).toBe(42);
    expect(text()).not.toContain('Continue where you left off?');
    expect(button('Saver at 25')).toBeDefined();
    await change('currentAge', 43);
    expect(text()).not.toContain('Continue where you left off?');

    await act(async () => root.unmount());
    useCalculatorStore.getState().resetToDefaults();
    await show(createElement(CalculatorClient));
    expect(text()).toContain('Continue where you left off?');
    await click('Restore');
    expect(useCalculatorStore.getState().input.currentAge).toBe(43);
  });
});
