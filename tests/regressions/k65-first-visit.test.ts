// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act, createElement, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { CalculatorPanel } from '@/components/features/calculator/calculator-panel';
import { CalculatorPresets } from '@/components/features/calculator/calculator-presets';
import { GrowthChartSection } from '@/components/features/calculator/growth-chart-section';
import { HealthcareBridgeCalculator } from '@/components/features/healthcare/healthcare-bridge-calculator';
import { ScenarioManager } from '@/components/features/scenario/scenario-manager';
import { TooltipProvider } from '@/components/ui/tooltip';
import { CALCULATOR_PRESETS } from '@/constants/calculator-presets';
import { DEFAULT_INPUT } from '@/constants/fire-defaults';
import { calculateFIRE } from '@/lib/engine/fire-calculator';
import { resultNextSteps } from '@/lib/next-steps';
import { useCalculatorStore } from '@/stores/calculator.store';
import { useScenarioStore } from '@/stores/scenario.store';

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
    root.render(createElement(TooltipProvider, null, element));
  });
const text = () => host.textContent!.replace(/\s+/g, ' ');
const button = (name: string) => [...host.querySelectorAll('button')].find((b) => b.textContent!.trim() === name);
const click = (name: string) => act(async () => button(name)!.click());
const change = (key: 'annualExpenses' | 'annualIncome' | 'savingsRate', value: number) => act(async () => useCalculatorStore.getState().updateInput(key, value));

describe('K65-2: spending and the savings percentage are tied, and the form says how', () => {
  it('the note gives the yearly amount of the percentage, follows the fields and is read with the field', async () => {
    await show(createElement(CalculatorPanel));
    expect(text()).toContain('You save $24,000 a year. If you spend less and save the difference, raise the percentage too.');
    const note = [...host.querySelectorAll('p')].find((p) => p.textContent!.startsWith('You save $'))!;
    const described = [...host.querySelectorAll('input[aria-describedby]')].filter((el) => el.getAttribute('aria-describedby')!.split(' ').includes(note.id));
    expect(described).toHaveLength(1);
    expect(host.querySelector(`label[for="${described[0].id}"]`)!.textContent).toContain('You save');
    await change('annualIncome', 120_000);
    await change('savingsRate', 0.3);
    expect(note.textContent).toContain('You save $36,000 a year.');
    await change('savingsRate', 0);
    expect(note.textContent).toContain('You save nothing.');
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
  it('each saved row shows the spending, so two rows that differ only there do not look alike', async () => {
    const own = { ...DEFAULT_INPUT, currentAge: 42, annualIncome: 120_000, savingsRate: 0.3 };
    useScenarioStore.getState().addScenario('Now', { ...own, annualExpenses: 60_000 });
    useScenarioStore.getState().addScenario('Less', { ...own, annualExpenses: 55_000 });
    await show(createElement(ScenarioManager, { onCompare: () => {}, agreed: true }));
    expect(host.querySelector('h2')!.textContent).toBe('What if you spent $5,000 less?');
    expect(text()).toContain('Age 42, spends $60,000, saves 30% of $120,000, 7% return');
    expect(text()).toContain('Age 42, spends $55,000, saves 30% of $120,000, 7% return');
    expect(text()).not.toContain('agree to the terms');
  });

  it('says before the first press that the comparison waits for the agreement', async () => {
    await show(createElement(ScenarioManager, { onCompare: () => {}, agreed: false }));
    expect(text()).toContain('see both side by side. The comparison opens after you agree to the terms.');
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
