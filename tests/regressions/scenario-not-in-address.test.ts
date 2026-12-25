import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, createElement } from 'react';
import { populateGlobal } from 'vitest/environments';
import { Window } from 'happy-dom';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { DEFAULT_INPUT } from '@/constants/fire-defaults';
import { SCENARIO_OUT_OF_ADDRESS, decodeState, encodeState } from '@/lib/engine/url-state';

const QUERY = '?crew=1&utm_source=newsletter&gclid=abc';
const LANDING = `https://gofirepath.com/${QUERY}`;
const OWN = { ...DEFAULT_INPUT, currentAge: 41, savingsRate: 0.35 };

const cleanups: Array<() => void | Promise<void>> = [];

afterEach(async () => {
  while (cleanups.length) await cleanups.pop()?.();
});

const wait = (ms: number) => act(() => new Promise<void>((resolve) => setTimeout(resolve, ms)));

async function openAt(url: string, state: unknown = null) {
  const win = new Window({ url });
  if (state) win.history.replaceState(state, '', url);
  const populated = populateGlobal(globalThis, win, { bindFunctions: true });
  cleanups.push(() => {
    for (const key of populated.keys) {
      delete (globalThis as Record<string, unknown>)[key];
      if (populated.originals.has(key)) (globalThis as Record<string, unknown>)[key] = populated.originals.get(key);
    }
    for (const key of ['window', 'self', 'top', 'parent']) delete (globalThis as Record<string, unknown>)[key];
    delete (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT;
  });
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

  vi.resetModules();
  const { useScenarioHistory } = await import('@/hooks/use-scenario-history');
  const { useCalculatorStore } = await import('@/stores/calculator.store');
  const { createRoot } = await import('react-dom/client');
  const seenByEffects: string[] = [];
  const { useEffect } = await import('react');
  function AdSlot() {
    useEffect(() => {
      seenByEffects.push(window.location.href);
    }, []);
    return null;
  }
  function Calculator() {
    useScenarioHistory();
    return createElement(AdSlot);
  }
  const container = win.document.createElement('div');
  win.document.body.appendChild(container);
  const mount = async () => {
    const root = createRoot(container as unknown as Element);
    await act(async () => {
      root.render(createElement(Calculator));
    });
    return () => act(() => root.unmount());
  };
  const unmount = await mount();
  cleanups.push(unmount);
  return { win, store: useCalculatorStore, seenByEffects, mount, unmount, input: () => useCalculatorStore.getState().input };
}

const kept = (win: Window) => (win.history.state as { scenario?: string } | null)?.scenario ?? '';
const runInline = (win: Window) => new Function('location', 'history', SCENARIO_OUT_OF_ADDRESS)(win.location, win.history);

describe('the visitor\'s figures never stay in the page address, which Google\'s ad request carries with its #', () => {
  it('a changed input leaves the address alone and is kept in the history entry', async () => {
    const { win, store } = await openAt(LANDING);
    await act(async () => store.getState().setInput(OWN));
    await wait(350);
    expect(win.location.href).toBe(LANDING);
    expect(decodeState(kept(win))).toEqual(OWN);
  });

  it('a shared link opens its scenario, and the address is clean before any other effect on the page runs', async () => {
    const { win, input, seenByEffects } = await openAt(`${LANDING}#${encodeState(OWN)}`);
    expect(input()).toEqual(OWN);
    expect(win.location.href).toBe(LANDING);
    expect(seenByEffects).toEqual([LANDING]);
  });

  it('a shared link pasted into a tab that already shows the page opens its scenario too', async () => {
    const { win, input } = await openAt(LANDING);
    await act(async () => {
      win.location.hash = `#${encodeState(OWN)}`;
    });
    await wait(0);
    expect(input()).toEqual(OWN);
    expect(win.location.href).toBe(LANDING);
  });

  it('a reload brings the inputs back from the history entry', async () => {
    const { win, input } = await openAt(LANDING, { scenario: encodeState(OWN) });
    expect(input()).toEqual(OWN);
    expect(win.location.href).toBe(LANDING);
  });

  it('returning inside the app keeps the newest inputs, not the older history entry', async () => {
    const { win, store, input, mount, unmount } = await openAt(LANDING, { scenario: encodeState({ ...DEFAULT_INPUT, currentAge: 50 }) });
    await act(async () => store.getState().setInput(OWN));
    await unmount();
    expect(decodeState(kept(win))?.currentAge).toBe(50);
    cleanups.push(await mount());
    expect(input()).toEqual(OWN);
  });

  it('an in-page anchor stays in the address, and the inputs are kept with that entry (UX P0-1 / D2)', async () => {
    const { win, store, input } = await openAt(LANDING);
    await act(async () => store.getState().setInput(OWN));
    await act(async () => {
      win.location.hash = '#results-disclaimer';
    });
    await wait(0);
    expect(win.location.href).toBe(`${LANDING}#results-disclaimer`);
    expect(input()).toEqual(OWN);
    expect(decodeState(kept(win))).toEqual(OWN);
  });
});

describe('the inline script takes the scenario out while the page is still loading', () => {
  it('moves every scenario a link can carry, and keeps the query GA reads (K20)', () => {
    for (const key of Object.keys(DEFAULT_INPUT) as (keyof typeof DEFAULT_INPUT)[]) {
      const scenario = encodeState({ ...DEFAULT_INPUT, [key]: DEFAULT_INPUT[key] + 1 });
      const win = new Window({ url: `${LANDING}#${scenario}` });
      runInline(win);
      expect(win.location.href, key).toBe(LANDING);
      expect(win.history.state, key).toEqual({ scenario });
    }
  });

  it('leaves in-page anchors and other fragments alone', () => {
    for (const hash of ['#income-heading', '#price-by-state-heading', '#regular', '#google_vignette', '']) {
      const win = new Window({ url: `${LANDING}${hash}` });
      runInline(win);
      expect(win.location.href).toBe(`${LANDING}${hash}`);
    }
  });

  it('sits in <head> between the consent default and the ad loader (K58)', () => {
    const layout = readFileSync(path.join(__dirname, '../../src/app/layout.tsx'), 'utf8');
    expect(layout).toMatch(
      /<ConsentDefault \/>\s*<script dangerouslySetInnerHTML=\{\{ __html: SCENARIO_OUT_OF_ADDRESS \}\} \/>\s*\{_adsenseId && <AdLoader/,
    );
  });
});
