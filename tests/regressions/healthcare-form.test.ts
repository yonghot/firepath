// @vitest-environment happy-dom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { HealthcareBridgeCalculator, keepEstimate } from '@/components/features/healthcare/healthcare-bridge-calculator';
import { NOT_YOUR_NUMBERS } from '@/lib/engine/example-scenarios';
import { HEALTHCARE_EXAMPLE, examplePremium } from '@/lib/engine/healthcare-bridge';
import { carryAges } from '@/lib/carried-ages';
import { bridgeScenario } from '@/lib/seo/healthcare-facts';
import { formatCurrencyFull } from '@/lib/utils/format';
import { AGREE_ALERT } from '@/lib/terms-consent';

let root: Root;
let host: HTMLElement;

beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});
beforeEach(async () => {
  window.localStorage.clear();
  keepEstimate(null);
  Element.prototype.scrollIntoView = vi.fn();
  host = document.createElement('div');
  document.body.append(host);
  await act(async () => {
    root = createRoot(host);
    root.render(createElement(HealthcareBridgeCalculator));
  });
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
});

const field = (id: string) => host.querySelector<HTMLInputElement>(`#${id}`)!;
const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
const type = (id: string, value: string) =>
  act(async () => {
    setValue.call(field(id), value);
    field(id).dispatchEvent(new Event('input', { bubbles: true }));
  });
const agree = () => act(async () => field('hb-terms-checkbox').click());
const press = () => act(async () => void host.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
const result = () => host.querySelector('[aria-live="polite"]')!.textContent!.replace(/\s+/g, ' ');
const answer = () => host.querySelector('[data-answer-number]')?.textContent ?? null;
const EXAMPLE_CAPTION = `Example: retire now at ${HEALTHCARE_EXAMPLE.retirementAge}`;
const EXAMPLE_TOTAL = formatCurrencyFull(bridgeScenario(HEALTHCARE_EXAMPLE.retirementAge).total);
const STALE = 'Press Estimate my insurance cost for the new total.';
/** Nothing has been worked out from the visitor's entries: the panel still shows the labelled example. */
const expectOnlyTheExample = (caption = EXAMPLE_CAPTION) => {
  expect(result().startsWith(caption)).toBe(true);
  expect(result()).not.toContain('Your inputs');
  expect(answer()).toBe(EXAMPLE_TOTAL);
};
/** An old number is never left standing beside changed fields. */
const expectNoNumber = () => {
  expect(result()).toContain(STALE);
  expect(answer()).toBeNull();
  expect(result()).not.toContain('$');
};
const errorAt = (id: string) => host.querySelector(`#${id}-error`)?.textContent ?? null;
const errorIds = () => [...host.querySelectorAll('[role="alert"]')].filter((el) => el.textContent).map((el) => el.id);

describe('the health insurance form never answers for numbers the visitor did not enter', () => {
  it.each([
    ['hb-current-age', ''],
    ['hb-current-age', 'forty'],
    ['hb-current-age', '130'],
    ['hb-retirement-age', ''],
    ['hb-retirement-age', '-1'],
    ['hb-annual-premium', ''],
    ['hb-annual-premium', '700 a month'],
    ['hb-growth-rate', 'five'],
  ])('%s = "%s": a message under that field, the cursor in it and no result', async (id, value) => {
    await agree();
    await type(id, value);
    await press();
    expect(errorIds()).toEqual([`${id}-error`]);
    expect(field(id).getAttribute('aria-invalid')).toBe('true');
    expect(field(id).getAttribute('aria-describedby')).toContain(`${id}-error`);
    expect(document.activeElement).toBe(field(id));
    expectOnlyTheExample(NOT_YOUR_NUMBERS);
  });

  it('a blank yearly increase counts as 0%, as the note under the field says', async () => {
    await agree();
    await type('hb-retirement-age', '63');
    await type('hb-annual-premium', '$10,000');
    await act(async () => field('hb-price-by-age').click());
    await type('hb-growth-rate', '');
    await press();
    expect(errorIds()).toEqual([]);
    expect(host.querySelector('#hb-growth-rate-hint')!.textContent).toContain('Leave blank for 0%');
    expect(result()).toContain('$20,000');
    expect(result()).toContain('The last year costs $10,000.');
  });

  it('retiring before the current age is explained, and the message goes away when either age changes', async () => {
    await agree();
    for (const [id, value] of [['hb-current-age', '45'], ['hb-retirement-age', '65']]) {
      await type('hb-current-age', '60');
      await type('hb-retirement-age', '50');
      await press();
      expect(errorAt('hb-retirement-age')).toContain('below your current age');
      await type(id, value);
      expect(errorIds(), id).toEqual([]);
    }
  });

  it('an edit after a result takes the old result away', async () => {
    await agree();
    await press();
    expect(result()).toContain('Your inputs');
    await type('hb-annual-premium', '12000');
    expectNoNumber();
    await type('hb-annual-premium', 'twelve');
    await press();
    expectNoNumber();
  });

  it('a wrong entry inside More options opens it, so the message and the field can be seen', async () => {
    await agree();
    const more = host.querySelector('details')!;
    expect(more.open).toBe(false);
    await type('hb-growth-rate', 'five');
    await press();
    expect(more.open).toBe(true);
    expect(more.contains(host.querySelector('#hb-growth-rate-error'))).toBe(true);
  });

  it('More options names the values in use while it is closed', async () => {
    const summary = () => host.querySelector('summary')!.textContent;
    expect(summary()).toBe('More options: 5% yearly increase, price rises with age');
    await type('hb-growth-rate', '');
    await act(async () => field('hb-price-by-age').click());
    expect(summary()).toBe('More options: 0% yearly increase, one price for all ages');
  });
});

describe('the agreement comes before the result', () => {
  it('without the tick: the message, the cursor on the box and no result; the tick clears the message', async () => {
    await press();
    expect(host.querySelector('#hb-terms-alert')!.textContent).toBe(AGREE_ALERT);
    expect(document.activeElement).toBe(field('hb-terms-checkbox'));
    expectOnlyTheExample();
    expect(window.localStorage.length).toBe(0);
    await agree();
    expect(host.querySelector('#hb-terms-alert')!.textContent).toBe('');
    await press();
    expect(result()).toContain('Your inputs: still the example');
    expect(result()).toContain('Estimated premiums until Medicare at 65');
    await type('hb-retirement-age', '55');
    await press();
    expect(result()).toContain('Your inputs: retire at 55');
  });

  it('the tick that a refused press asked for brings the estimate without a second press', async () => {
    await type('hb-retirement-age', '55');
    await press();
    expectOnlyTheExample(NOT_YOUR_NUMBERS);
    await agree();
    expect(result()).toContain('Your inputs: retire at 55');
  });

  it('a tick nobody asked for starts nothing', async () => {
    await type('hb-retirement-age', '55');
    await agree();
    expectOnlyTheExample(NOT_YOUR_NUMBERS);
  });

  it('a wrong entry still standing at that tick is named, and no result appears', async () => {
    await type('hb-current-age', '');
    await press();
    await agree();
    expect(errorIds()).toEqual(['hb-current-age-error']);
    expect(document.activeElement).toBe(field('hb-current-age'));
    expectOnlyTheExample(NOT_YOUR_NUMBERS);
  });

  it('a wrong entry and the missing tick are both reported at the first press, the entry first', async () => {
    await type('hb-current-age', '');
    await press();
    expect(errorIds()).toEqual(['hb-current-age-error', 'hb-terms-alert']);
    expect(document.activeElement).toBe(field('hb-current-age'));
  });
});

describe('the result', () => {
  it('before any estimate the panel shows the example, named as one, with its own total', () => {
    expectOnlyTheExample();
    expect(result()).toContain('Informational estimate only.');
    expect(result()).not.toContain('from today');
  });

  it('no years to cover from 65 on', async () => {
    await agree();
    await type('hb-retirement-age', '67');
    await press();
    expect(result()).toContain('No bridge to pay for');
    expect(result()).toContain('if you retire at 67');
    expect(result()).toContain('A spouse or partner under 65 still needs coverage');
    expect(result()).not.toContain('$');
  });

  it('one year is written as one year', async () => {
    await agree();
    await type('hb-retirement-age', '64');
    await press();
    expect(result()).toContain(formatCurrencyFull(examplePremium(64)));
    expect(result()).toContain('One year of premiums.');
  });
});

describe('the example premium belongs to the age you retire', () => {
  const premium = () => field('hb-annual-premium').value;
  const hint = () => host.querySelector('#hb-annual-premium-hint')!.textContent!;
  const basis = () => host.querySelector('#hb-premium-basis')!.textContent!;

  it('follows the retirement age until the visitor types a premium, and gives the total in the table', async () => {
    await agree();
    expect(premium()).toBe(HEALTHCARE_EXAMPLE.annualPremium.toLocaleString('en-US'));
    await type('hb-retirement-age', '60');
    expect(premium()).toBe(bridgeScenario(60).firstYear.toLocaleString('en-US'));
    expect(hint()).toContain('The figure filled in is an example');
    expect(basis()).toContain('leaves out New York and Vermont, moved to your retirement age');
    await press();
    expect(result()).toContain(formatCurrencyFull(bridgeScenario(60).total));
  });

  it('a typed premium stays when the age changes, and is no longer called an example', async () => {
    await agree();
    await type('hb-annual-premium', '9000');
    await type('hb-retirement-age', '60');
    expect(premium()).toBe('9000');
    expect(hint() + basis()).not.toContain('example');
    await act(async () => field('hb-price-by-age').click());
    await type('hb-growth-rate', '0');
    await press();
    expect(result()).toContain('$45,000');
  });

  it('with one price for all ages the example does not move', async () => {
    await act(async () => field('hb-price-by-age').click());
    await type('hb-retirement-age', '60');
    expect(premium()).toBe(HEALTHCARE_EXAMPLE.annualPremium.toLocaleString('en-US'));
    expect(hint()).toContain('The figure filled in is an example');
    expect(basis()).toContain('leaves out New York and Vermont.');
    await type('hb-annual-premium', '9000');
    expect(hint() + basis()).not.toContain('example');
  });
});

describe('a price from today', () => {
  it('is also raised for the years before retirement, in its own sentence', async () => {
    await agree();
    await type('hb-current-age', '60');
    await type('hb-retirement-age', '62');
    await type('hb-annual-premium', '10000');
    await act(async () => field('hb-price-by-age').click());
    await type('hb-growth-rate', '10');
    await press();
    expect(result()).toContain('$33,100');
    expect(result()).toContain('with 10% a year for 2 years, the total would be about $40,100.');
  });

  it('ages with a decimal are printed as typed', async () => {
    await agree();
    await type('hb-current-age', '35');
    await type('hb-retirement-age', '50.1');
    await press();
    expect(result()).toContain('14.9 years of premiums, with a 5% yearly increase.');
    expect(result()).toContain('for 15.1 years, the total');
  });

  it('is left out when you retire now or prices do not rise', async () => {
    await agree();
    await type('hb-current-age', '50');
    await press();
    expect(result()).toContain('Your inputs');
    expect(result()).not.toContain('from today');
    await type('hb-current-age', '40');
    await type('hb-growth-rate', '');
    await press();
    expect(result()).toContain('Your inputs');
    expect(result()).not.toContain('from today');
  });
});

describe('K65-13: leaving the page and coming back', () => {
  const leaveAndReturn = async () => {
    await act(async () => root.unmount());
    await act(async () => {
      root = createRoot(host);
      root.render(createElement(HealthcareBridgeCalculator));
    });
  };

  it('shows the last estimate and the numbers behind it, without moving the page', async () => {
    await agree();
    await type('hb-current-age', '50');
    await type('hb-retirement-age', '60');
    await type('hb-annual-premium', '12345');
    await press();
    const before = [result(), answer()];
    expect(before[0]).toContain('Your inputs: retire at 60');
    vi.mocked(Element.prototype.scrollIntoView).mockClear();
    await leaveAndReturn();
    expect([result(), answer()]).toEqual(before);
    expect(['hb-current-age', 'hb-retirement-age', 'hb-annual-premium'].map((id) => field(id).value)).toEqual(['50', '60', '12345']);
    expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled();
    expect(window.location.href + JSON.stringify(window.history.state) + JSON.stringify({ ...window.localStorage })).not.toContain('12345');
  });

  it('shows the example again when nothing was estimated', async () => {
    await type('hb-current-age', '50');
    await leaveAndReturn();
    expectOnlyTheExample();
  });

  it('starts anew when the calculator sends other ages', async () => {
    await agree();
    await type('hb-retirement-age', '60');
    await press();
    await act(async () => root.unmount());
    carryAges({ currentAge: 44, retirementAge: 57 });
    await act(async () => {
      root = createRoot(host);
      root.render(createElement(HealthcareBridgeCalculator));
    });
    expect([field('hb-current-age').value, field('hb-retirement-age').value]).toEqual(['44', '57']);
    expectOnlyTheExample(NOT_YOUR_NUMBERS);
    window.history.replaceState(null, '', '/');
  });
});

it('K65-13: the browser does not refill the boxes alone, and the form is an ordinary one again once the page is left', async () => {
  const form = field('hb-current-age').closest('form')!;
  expect(form.getAttribute('autocomplete')).toBe('off');
  expect([...form.elements].filter((el) => el.matches('select, [type=radio], [type=checkbox]') && el.hasAttribute('autocomplete'))).toEqual([]);
  await act(async () => void window.dispatchEvent(new Event('pagehide')));
  expect(form.hasAttribute('autocomplete')).toBe(false);
});

describe('ages carried from the calculator', () => {
  const mountAgain = () =>
    act(async () => {
      root.unmount();
      root = createRoot(host);
      root.render(createElement(HealthcareBridgeCalculator));
    });

  it('open the form, stay out of the address and survive a reload', async () => {
    carryAges({ currentAge: 41, retirementAge: 58 });
    await mountAgain();
    expect([field('hb-current-age').value, field('hb-retirement-age').value]).toEqual(['41', '58']);
    expect(window.location.href).not.toContain('41');
    await mountAgain();
    expect([field('hb-current-age').value, field('hb-retirement-age').value]).toEqual(['41', '58']);
    window.history.replaceState(null, '');
    await mountAgain();
    expect(field('hb-current-age').value).toBe(String(HEALTHCARE_EXAMPLE.currentAge));
  });
});

describe('a link pasted into the open page', () => {
  it('fills in both ages and leaves the address without them', async () => {
    await agree();
    await press();
    await act(async () => {
      window.location.hash = '#a=41&ra=58';
      window.dispatchEvent(new Event('hashchange'));
    });
    expect([field('hb-current-age').value, field('hb-retirement-age').value]).toEqual(['41', '58']);
    expect(field('hb-annual-premium').value).toBe(Math.round(examplePremium(58)!).toLocaleString('en-US'));
    expectNoNumber();
    expect(window.location.hash).toBe('');
  });
});
