// @vitest-environment happy-dom
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { act, cloneElement, createElement, useState, type ReactElement } from 'react';
import { hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_INPUT } from '@/constants/fire-defaults';
import { ageRatio } from '@/lib/engine/age-rating';
import { encodeState } from '@/lib/engine/url-state';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

const calculator = async () => {
  const [{ CalculatorClient }, { TooltipProvider }] = await Promise.all([
    import('@/components/features/calculator/calculator-client'),
    import('@/components/ui/tooltip'),
  ]);
  return createElement(QueryClientProvider, { client: new QueryClient() }, createElement(TooltipProvider, null, createElement(CalculatorClient)));
};
const healthcare = async () => createElement((await import('@/components/features/healthcare/healthcare-bridge-calculator')).HealthcareBridgeCalculator);
const contact = async () => createElement((await import('@/components/features/contact/contact-form')).ContactForm);
const login = async () => createElement((await import('@/app/(auth)/login/page')).default);
const signup = async () => createElement((await import('@/app/(auth)/signup/page')).default);

let root: Root | undefined;
let host: HTMLElement;
let events: string[];

beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});
beforeEach(() => {
  events = [];
  window.localStorage.clear();
  window.history.replaceState(null, '', '/');
  vi.stubGlobal('gtag', (_command: string, name: string) => void events.push(name));
});
afterEach(async () => {
  await act(async () => root?.unmount());
  root = undefined;
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

/** The server's HTML in a page, what the visitor does to it before any script runs, then hydration. */
async function open(page: () => Promise<ReactElement>, early?: () => void): Promise<ReactElement> {
  // The hook acts on the first page of a visit only, so each opening needs a new copy of the site's modules.
  vi.resetModules();
  const element = await page();
  host = document.createElement('div');
  host.innerHTML = renderToString(element);
  document.body.append(host);
  early?.();
  await act(async () => {
    root = hydrateRoot(host, element);
  });
  return element;
}

const field = (selector: string) => host.querySelector<HTMLInputElement>(selector)!;
/** The box that the visible label names. */
const labelled = (label: string) => field(`input[id="${[...host.querySelectorAll('label')].find((l) => l.textContent === label)!.htmlFor}"]`);
const text = () => host.textContent!.replace(/\s+/g, ' ');
const press = (label: string) => act(async () => [...host.querySelectorAll('button')].find((b) => b.textContent!.trim() === label)!.click());
const tick = (el: HTMLInputElement) => void (el.checked = !el.checked);
const input = async () => (await import('@/stores/calculator.store')).useCalculatorStore.getState().input;

// Each opening evaluates the site's modules again, which takes seconds on a busy computer.
describe('what a visitor enters before the script has loaded', { timeout: 60_000 }, () => {
  it('positive control: a field without the hook goes back to its starting value at the next render', async () => {
    function Plain() {
      const [value, setValue] = useState('30');
      const [, again] = useState(0);
      return createElement('div', null, createElement('input', { value, onChange: (e: { target: { value: string } }) => setValue(e.target.value) }), createElement('button', { onClick: () => again((n) => n + 1) }, 'Again'));
    }
    await open(async () => createElement(Plain), () => void (field('input').value = '44'));
    await press('Again');
    expect(field('input').value).toBe('30');
  });

  it('reaches the calculator, with fields in dollars, percent and years', async () => {
    await open(calculator, () => {
      labelled('Age now').value = '44';
      labelled('Spending').value = '$52,000';
      labelled('You save').value = '35';
    });
    expect(await input()).toMatchObject({ currentAge: 44, annualExpenses: 52_000, savingsRate: 0.35, annualIncome: DEFAULT_INPUT.annualIncome });
    expect(labelled('Age now').value).toBe('44');
    expect(events).toContain('calc_input_start');
  });

  it('counts for a field the visitor is still in, at the moment the visitor leaves it', async () => {
    await open(calculator, () => {
      labelled('Age now').focus();
      labelled('Age now').value = '44';
    });
    expect(labelled('Age now').value).toBe('44');
    expect((await input()).currentAge).toBe(DEFAULT_INPUT.currentAge);
    await act(async () => labelled('Age now').blur());
    expect((await input()).currentAge).toBe(44);
  });

  it('wins over the numbers in a shared address, which fill the other fields', async () => {
    window.history.replaceState(null, '', `/#${encodeState({ ...DEFAULT_INPUT, currentAge: 51, annualIncome: 95_000 })}`);
    await open(calculator, () => void (labelled('Age now').value = '44'));
    expect(await input()).toMatchObject({ currentAge: 44, annualIncome: 95_000 });
  });

  it('no tick on the terms is still no agreement', async () => {
    await open(calculator);
    await press('Agree and view results');
    expect(host.querySelector('#terms-consent-alert')!.textContent).not.toBe('');
    expect(document.activeElement).toBe(field('#terms-gate-checkbox'));
  });

  it('a tick on the terms alone shows nothing of the visitor yet', async () => {
    await open(calculator);
    await act(async () => field('#terms-gate-checkbox').click());
    expect(host.querySelector('#terms-consent')).not.toBeNull();
    expect([...host.querySelectorAll('button')].map((b) => b.textContent)).not.toContain('View results');
  });

  it('the tick that a refused press asked for brings up the results without a second press', async () => {
    await open(calculator, () => void (labelled('Spending').value = '$52,000'));
    await press('Agree and view results');
    expect(host.querySelector('#terms-consent')).not.toBeNull();
    await act(async () => field('#terms-gate-checkbox').click());
    expect(host.querySelector('#terms-consent')).toBeNull();
    expect([...host.querySelectorAll('button')].map((b) => b.textContent)).toContain('View results');
  });

  it('a request for the agreement from another part of the page does not press the button for the visitor', async () => {
    await open(async () => createElement((await import('@/components/compliance/TermsGate')).TermsConsentRow, { reason: 'Agree to the terms to compare scenarios.' }));
    await act(async () => field('#terms-gate-checkbox').click());
    expect(window.localStorage.getItem('firepath_terms_consent')).toBeNull();
  });

  it('a tick on the terms counts at the first press', async () => {
    await open(calculator, () => tick(field('#terms-gate-checkbox')));
    expect(field('#terms-gate-checkbox').checked).toBe(true);
    await press('Agree and view results');
    expect(host.querySelector('#terms-consent')).toBeNull();
    expect([...host.querySelectorAll('button')].map((b) => b.textContent)).toContain('View results');
  });

  it('gives the health insurance estimate for the numbers typed, the age box cleared and the terms ticked', async () => {
    await open(healthcare, () => {
      field('#hb-current-age').value = '40';
      field('#hb-retirement-age').value = '60';
      field('#hb-annual-premium').value = '10000';
      field('#hb-growth-rate').value = '0';
      tick(field('#hb-price-by-age'));
      tick(field('#hb-terms-checkbox'));
    });
    expect([field('#hb-price-by-age').checked, field('#hb-terms-checkbox').checked]).toEqual([false, true]);
    await press('Estimate my insurance cost');
    expect(host.querySelector('#hb-terms-alert')!.textContent).toBe('');
    expect(text()).toContain('$50,000');
  });

  it('leaves the age box ticked when the visitor did not touch it', async () => {
    await open(healthcare, () => {
      field('#hb-retirement-age').value = '63';
      field('#hb-annual-premium').value = '10000';
      field('#hb-growth-rate').value = '0';
      tick(field('#hb-terms-checkbox'));
    });
    await press('Estimate my insurance cost');
    const total = Math.round(10_000 * (1 + ageRatio(64) / ageRatio(63)));
    expect(text()).toContain(`$${total.toLocaleString('en-US')}`);
  });

  it('sends the message as typed', async () => {
    const sent: unknown[] = [];
    vi.stubGlobal('fetch', async (_url: string, init: { body: string }) => {
      sent.push(JSON.parse(init.body));
      return { ok: true, json: async () => ({ ok: true }) };
    });
    const message = { name: 'A reader', email: 'reader@example.com', message: 'A correction for the guide.' };
    await open(contact, () => {
      for (const [key, value] of Object.entries(message)) field(`#contact-${key}`).value = value;
    });
    await act(async () => void host.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
    expect(sent).toEqual([message]);
  });

  it.each([
    ['sign-in', login, { email: 'reader@example.com', password: 'not-a-real-one' }],
    ['sign-up', signup, { name: 'A reader', email: 'reader@example.com', password: 'not-a-real-one' }],
  ])('stays in the %s form', async (_name, page, typed) => {
    const element = await open(page, () => {
      for (const [key, value] of Object.entries(typed)) field(`#${key}`).value = value;
    });
    await act(async () => root!.render(cloneElement(element)));
    for (const [key, value] of Object.entries(typed)) expect(field(`#${key}`).value, key).toBe(value);
  });

  it('nothing entered changes nothing and reports nothing', async () => {
    for (const page of [healthcare, contact, calculator]) {
      await open(page);
      await act(async () => root!.unmount());
      document.body.replaceChildren();
    }
    expect(await input()).toEqual(DEFAULT_INPUT);
    expect(events).toEqual([]);
  });

  it('every component with a field uses the hook, or its fields are not in the page before the script', () => {
    const WITHOUT_IT: Record<string, string> = {
      'src/components/common/email-result-capture.tsx': 'switched off',
      'src/components/common/feedback-widget.tsx': 'opens on a press',
      'src/components/features/calculator/email-my-results-form.tsx': 'switched off',
      'src/components/features/calculator/save-calculation-button.tsx': 'needs an account',
      'src/components/features/calculator/number-field.tsx': 'covered by calculator-panel',
      'src/components/features/scenario/scenario-manager.tsx': 'opens on a press',
    };
    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name).replace(/\\/g, '/')]));
    const withFields = ['src/app', 'src/components']
      .flatMap(walk)
      .filter((f) => f.endsWith('.tsx') && !f.startsWith('src/components/ui/') && /^\s*<(input|select|textarea|Input|NumberField)\b/m.test(readFileSync(f, 'utf8')));
    expect(withFields.length).toBeGreaterThanOrEqual(11);
    expect(withFields.filter((f) => !readFileSync(f, 'utf8').includes('useEarlyInput(')).sort()).toEqual(Object.keys(WITHOUT_IT).sort());
  });
});
