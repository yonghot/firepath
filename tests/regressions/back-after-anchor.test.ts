import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, createElement } from 'react';
import { populateGlobal } from 'vitest/environments';
import { Window } from 'happy-dom';

const PAGE = 'https://gofirepath.com/fire-guide';
const cleanups: Array<() => void | Promise<void>> = [];

afterEach(async () => {
  while (cleanups.length) await cleanups.pop()?.();
  vi.restoreAllMocks();
});

async function openSite() {
  const win = new Window({ url: PAGE });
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
  const { Providers } = await import('@/components/providers');
  const { createRoot } = await import('react-dom/client');
  const container = win.document.createElement('div');
  win.document.body.appendChild(container);
  const root = createRoot(container as unknown as Element);
  await act(async () => root.render(createElement(Providers, null, 'page')));
  cleanups.push(() => act(() => root.unmount()));
  return win;
}

const anchorClicked = (win: Window, state: unknown) => {
  win.history.replaceState(state, '', `${PAGE}#limits`);
  const replaced = vi.spyOn(win.history, 'replaceState');
  win.dispatchEvent(new win.HashChangeEvent('hashchange'));
  return replaced;
};

describe('Back returns to a page left after a click on an in-page link', () => {
  it('an entry made by a plain #link goes through replaceState, where Next adds its own state', async () => {
    const win = await openSite();
    expect(anchorClicked(win, null).mock.calls).toEqual([[null, '', `${PAGE}#limits`]]);
  });

  it('an entry that already has a state is left alone', async () => {
    const win = await openSite();
    expect(anchorClicked(win, { __NA: true })).not.toHaveBeenCalled();
  });
});
