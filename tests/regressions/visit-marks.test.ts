// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, createElement, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { CalculatorClient } from '@/components/features/calculator/calculator-client';
import { HealthcareBridgeCalculator, keepEstimate } from '@/components/features/healthcare/healthcare-bridge-calculator';
import { TooltipProvider } from '@/components/ui/tooltip';
import { DEFAULT_INPUT } from '@/constants/fire-defaults';
import { trackEvent } from '@/lib/analytics';
import { calculateFIRE } from '@/lib/engine/fire-calculator';
import { writeTermsConsent } from '@/lib/terms-consent';
import * as visit from '@/lib/visit-events';
import { useCalculatorStore } from '@/stores/calculator.store';
import { useScenarioStore } from '@/stores/scenario.store';
import { PAGE_LOADERS, renderPage, renderWithProviders } from './helpers/render-pages';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

const names = (inside: Element, attribute: string) => [...new Set([...inside.querySelectorAll(`[${attribute}]`)].map((el) => el.getAttribute(attribute)!))];
async function pageOf(path: string): Promise<HTMLElement> {
  const page = document.createElement('div');
  page.innerHTML = await renderPage(path);
  return page;
}

describe('every box of a calculator has a fixed name', () => {
  it.each([
    [
      '/',
      'fire_timeline',
      'age spending income savings_rate invested retire_age return_rate inflation withdrawal_rate reset terms example compare',
      /^Agree and view results$/,
    ],
    ['/healthcare-bridge', 'healthcare_bridge', 'age retire_age premium premium_growth price_by_age terms', /^Estimate my insurance cost$/],
  ])('%s', async (path, calc, fields, mainButton) => {
    const page = await pageOf(path);
    expect(names(page, 'data-visit-calc')).toEqual([calc]);
    const controls = [...page.querySelectorAll(`[data-visit-calc="${calc}"] :is(button, input, select, textarea)`)];
    expect(controls.length).toBeGreaterThan(6);
    expect(controls.filter((el) => !el.closest('[data-visit-field]') && !mainButton.test(el.textContent!)).map((el) => el.outerHTML)).toEqual([]);
    expect([...new Set([...page.querySelectorAll(`[data-visit-calc="${calc}"] [data-visit-field]`)].map((el) => el.getAttribute('data-visit-field')))].join(' ')).toBe(fields);
    expect(page.querySelectorAll('[data-visit-answer]')).toHaveLength(1);
    expect(page.querySelector('[data-visit-answer]')!.getAttribute('data-visit-answer')).toBe(calc);
  });
});

describe('the parts of a page have fixed names', () => {
  it.each([
    ['/', 'top form terms-consent fire-results next-steps scenarios growth-chart short-answer how-it-works faq embed-snippet explore'],
    [
      '/healthcare-bridge',
      'top calculator next-steps short-answer retirement-age price-by-age price-by-state income work-rule dates employer hsa method faq sources',
    ],
    ['/fire-types', 'top short-answer lean regular fat coast barista next-steps faq sources'],
    ['/guide', 'top short-answer short-answers next-steps'],
  ])('%s', async (path, expected) => {
    const page = await pageOf(path);
    expect([...page.querySelectorAll('[data-visit-section], section[id]')].map((el) => el.getAttribute('data-visit-section') ?? el.id).join(' ')).toBe(expected);
  });

  it('no name stands twice on a page', async () => {
    for (const path of Object.keys(PAGE_LOADERS)) {
      const page = await pageOf(path);
      const all = [...page.querySelectorAll('[data-visit-section], section[id]')].map((el) => el.getAttribute('data-visit-section') ?? el.id);
      expect(all.filter((name, i) => all.indexOf(name) !== i && name !== 'partner'), path).toEqual([]);
      expect(all.filter((name) => !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)), path).toEqual([]);
    }
  });
});

describe('what goes out', () => {
  let root: Root | undefined;
  let host: HTMLElement;
  let sent: [string, Record<string, unknown>][];
  let views = 0;

  beforeAll(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    Element.prototype.scrollIntoView = vi.fn();
    visit.startVisitEvents(trackEvent);
  });
  beforeEach(() => {
    vi.useFakeTimers();
    // React reads an event at 0 ms as Date.now().
    vi.advanceTimersByTime(1000);
    window.localStorage.clear();
    window.history.replaceState(null, '', window.location.href);
    useCalculatorStore.setState(useCalculatorStore.getInitialState(), true);
    useScenarioStore.setState({ scenarios: [], compareIds: null });
    keepEstimate(null);
    vi.stubGlobal('gtag', (_: string, name: string, params: Record<string, unknown>) => void sent.push([name, params]));
    sent = [];
    visit.visitPage(`/view-${(views += 1)}`);
    sent = [];
  });
  afterEach(async () => {
    await close();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  async function open(element: ReactElement): Promise<void> {
    host = document.createElement('div');
    document.body.append(host);
    root = createRoot(host);
    await act(async () => root!.render(createElement(QueryClientProvider, { client: new QueryClient() }, createElement(TooltipProvider, null, element))));
  }
  async function close(): Promise<void> {
    await act(async () => root?.unmount());
    root = undefined;
    document.body.replaceChildren();
  }
  const own = <E extends Event>(event: E) => Object.defineProperty(event, 'isTrusted', { value: true });
  const press = (el: Element) =>
    act(async () => {
      el.dispatchEvent(own(new Event('pointerdown', { bubbles: true })));
      el.dispatchEvent(own(new MouseEvent('click', { bubbles: true, cancelable: true })));
    });
  const button = (label: string) => [...host.querySelectorAll('button')].find((b) => b.textContent!.trim() === label)!;
  const box = (field: string) => host.querySelector<HTMLInputElement>(`[data-visit-field="${field}"] input:not([type=range])`)!;
  async function type(field: string, value: string): Promise<void> {
    const input = box(field);
    await press(input);
    await act(async () => {
      input.focus();
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(async () => input.blur());
  }
  const wait = (ms: number) => act(async () => void vi.advanceTimersByTime(ms));
  const went = () => sent.map(([name, { field, reason }]) => [name, reason, field].filter(Boolean).join(' '));

  const calculator = () => createElement(CalculatorClient);
  const bridge = () => createElement(HealthcareBridgeCalculator);

  it('an example: its own mark and nothing else, also after the terms are agreed; the first own entry counts', async () => {
    writeTermsConsent();
    await open(calculator());
    await press(button('Saver at 25'));
    await wait(5000);
    await press(button('Coast at 35'));
    await wait(5000);
    expect(went()).toEqual(['calc_field example']);
    expect(sent[0][1]).toMatchObject({ calc_type: 'fire_timeline', field_order: 0 });
    await type('spending', '51,000');
    await wait(5000);
    expect(went().slice(1)).toEqual(['calc_field spending', 'calc_input_start', 'calculator_complete']);
    expect(sent[1][1]).toMatchObject({ field_order: 2 });
  });

  it("back from an example to the visitor's numbers, and back on the page: the answer was counted before", async () => {
    writeTermsConsent();
    await open(calculator());
    await type('spending', '51,000');
    await wait(5000);
    expect(went()).toEqual(['calc_field spending', 'calc_input_start', 'calculator_complete']);
    await close();
    await open(calculator());
    await wait(5000);
    expect(useCalculatorStore.getState().input.annualExpenses).toBe(51_000);
    expect(went()).toHaveLength(3);
    await press(button('Saver at 40'));
    await wait(5000);
    await press(button('Back to my numbers'));
    await wait(5000);
    expect(useCalculatorStore.getState().input.annualExpenses).toBe(51_000);
    expect(went().slice(3)).toEqual(['calc_field example']);
  });

  it('what was saved: only state_restored; the next own entry counts', async () => {
    writeTermsConsent();
    await open(calculator());
    await type('spending', '51,000');
    await wait(5000);
    await close();
    useCalculatorStore.setState(useCalculatorStore.getInitialState(), true);
    window.history.replaceState(null, '', window.location.href);
    visit.visitPage(`/view-${(views += 1)}`);
    await open(calculator());
    sent = [];
    await press(button('Restore'));
    await wait(5000);
    expect(useCalculatorStore.getState().input.annualExpenses).toBe(51_000);
    expect(went()).toEqual(['state_restored']);
    await type('spending', '52,000');
    await wait(5000);
    expect(went().slice(1)).toEqual(['calc_field spending', 'calc_input_start', 'calculator_complete']);
  });

  it('comparing two scenarios before the terms are agreed is a block', async () => {
    const saved = (id: string, annualExpenses: number) => {
      const input = { ...DEFAULT_INPUT, annualExpenses };
      return { id, name: id, input, output: calculateFIRE(input), createdAt: 0 };
    };
    useScenarioStore.setState({ scenarios: [saved('a', 50_000), saved('b', 45_000)] });
    await open(calculator());
    await press(button('Compare the two scenarios'));
    expect(went()).toEqual(['calc_field compare', 'calc_blocked terms compare']);
    expect(sent.map(([, params]) => params.calc_type)).toEqual(['fire_timeline', 'fire_timeline']);
  });

  it('a press on the slider beside a box counts for that box', async () => {
    await open(calculator());
    await press(host.querySelector('[data-visit-field="income"] [data-slot="slider-track"]')!);
    expect(went()).toEqual(['calc_field income']);
  });

  // Last of the main calculator: the agreement is kept in memory from here on.
  it('numbers typed before agreeing are no answer; the button without the tick is a block, and agreeing brings the answer', async () => {
    await open(calculator());
    await type('spending', '51,000');
    await wait(5000);
    expect(went()).toEqual(['calc_field spending', 'calc_input_start']);
    await press(button('Agree and view results'));
    expect(went().slice(2)).toEqual(['calc_blocked terms terms']);
    expect(sent[2][1].calc_type).toBe('fire_timeline');
    await press(box('terms'));
    await press(button('Agree and view results'));
    await wait(5000);
    expect(went().slice(3)).toEqual(['calc_field terms', 'calculator_complete']);
    expect(host.querySelectorAll('[data-visit-field="terms"]')).toHaveLength(1);
  });

  it('the health insurance estimate: a wrong box, then the missing tick, then the answer, also when no bridge is needed', async () => {
    await open(bridge());
    const estimate = () => press(button('Estimate my insurance cost'));
    await type('age', '');
    await estimate();
    await type('age', '58');
    await type('retire_age', '50');
    await estimate();
    await type('retire_age', '60');
    await estimate();
    expect(went()).toEqual([
      'calc_field age',
      'calc_input_start',
      'calc_blocked missing age',
      'calc_field retire_age',
      'calc_blocked invalid retire_age',
      'calc_blocked terms terms',
    ]);
    await press(box('terms'));
    await estimate();
    expect(went().slice(6)).toEqual(['calc_field terms', 'calculator_complete']);
    await wait(5000);
    await type('retire_age', '66');
    await estimate();
    expect(host.textContent).toContain('No bridge to pay for');
    expect(host.querySelector('[data-visit-answer="healthcare_bridge"]')!.textContent).toBe('No bridge to pay for');
    expect(went().slice(8)).toEqual(['calculator_complete']);
  });

  it('every event names the page it happened on, without what follows ? or #, and none carries what was typed', async () => {
    window.history.pushState(null, '', '/healthcare-bridge?utm_source=x#age');
    writeTermsConsent();
    await open(calculator());
    await type('spending', '51,234');
    await wait(5000);
    expect(sent.length).toBeGreaterThan(2);
    for (const [, params] of sent) expect(params.page_location).toBe(`${window.location.origin}/healthcare-bridge`);
    expect(JSON.stringify(sent)).not.toMatch(/51,?234/);
    trackEvent('page_leave', { page_location: 'https://gofirepath.com/' });
    expect(sent.at(-1)![1].page_location).toBe('https://gofirepath.com/');
    window.history.pushState(null, '', '/');
  });

  it('the counter hears of an answer also before the Google tag is there', () => {
    const note = vi.spyOn(visit, 'noteEvent');
    vi.stubGlobal('gtag', undefined);
    trackEvent('calculator_complete', { calc_type: 'fire_timeline' });
    expect(note).toHaveBeenCalledWith('calculator_complete');
    note.mockRestore();
  });

  it('a partner link says whose it is and where it stood', async () => {
    vi.stubEnv('NEXT_PUBLIC_PRIMARY_CTA_TYPE', 'cpl');
    vi.stubEnv('NEXT_PUBLIC_CPL_URL', 'https://forms.example.com/start');
    vi.stubEnv('NEXT_PUBLIC_SPONSOR_BACKFILL_URL', 'https://sponsor.example.com/');
    vi.stubEnv('NEXT_PUBLIC_ADVISOR_CTA_URL', 'https://advisors.example.com/');
    vi.resetModules();
    const { ResultMonetization } = await import('@/components/monetization/ResultMonetization');
    const { AdvisorCta } = await import('@/components/common/advisor-cta');
    await open(
      createElement(
        'div',
        null,
        createElement(ResultMonetization, { displayAd: false, featuredPartners: [{ label: 'Big Broker, Inc', figure: '0.25%', href: 'https://broker.example.com/a' }] }),
        createElement(AdvisorCta),
      ),
    );
    for (const link of host.querySelectorAll('a[rel~="sponsored"]')) await press(link);
    expect(sent.filter(([name]) => name === 'outbound_click').map(([, p]) => [p.link_domain, p.link_type, p.partner, p.place].join(' '))).toEqual([
      'forms.example.com affiliate cpl button',
      'broker.example.com affiliate big_broker_inc table',
      'sponsor.example.com affiliate sponsor sponsor',
      'advisors.example.com affiliate advisor advisor',
    ]);
    expect(host.querySelectorAll('[data-visit-section="partner"]')).toHaveLength(4);
    vi.unstubAllEnvs();
  });

  it('the privacy page says what is counted and what is not', async () => {
    const page = document.createElement('div');
    page.innerHTML = renderWithProviders((await (await PAGE_LOADERS['/privacy']()).default()) as ReactElement);
    const text = page.textContent!.replace(/\s+/g, ' ');
    expect(text).toContain('They also count which parts of a page were on screen, which boxes of a calculator you used and at which one your visit stopped.');
    expect(text).toContain('a number drawn for that one page view, never what you typed.');
  });
});
