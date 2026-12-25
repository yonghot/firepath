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

describe('a link of the menu or the footer to the page that is already open', () => {
  const linksIn = (win: Window, html: string) => {
    const box = win.document.createElement('div');
    box.innerHTML = html;
    win.document.body.appendChild(box);
    const scrolled = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const click = (selector: string, keys: object = {}) => {
      const e = new win.MouseEvent('click', { bubbles: true, cancelable: true, ...keys });
      box.querySelector(selector)!.dispatchEvent(e);
      return e.defaultPrevented;
    };
    return { scrolled, click };
  };

  it.each(['<header><a href="/fire-guide"><b>Guide</b></a></header>', '<nav aria-label="Main"><a href="/fire-guide"><b>Guide</b></a></nav>', '<footer><a href="/fire-guide"><b>Guide</b></a></footer>'])(
    'goes to the top: %s',
    async (html) => {
      const { scrolled, click } = linksIn(await openSite(), html);
      expect(click('b')).toBe(true);
      expect(scrolled.mock.calls).toEqual([[{ top: 0, behavior: 'instant' }]]);
    },
  );

  it('from a place inside the page the address loses its #, and the entry keeps the numbers', async () => {
    const win = await openSite();
    win.history.replaceState({ __NA: true, scenario: 'age=47', cleared: 2 }, '', `${PAGE}#limits`);
    const pushed = vi.spyOn(win.history, 'pushState');
    const { click } = linksIn(win, '<header><a href="/fire-guide">Guide</a></header>');
    expect(click('a')).toBe(true);
    expect(pushed.mock.calls).toEqual([[{ __NA: undefined, scenario: 'age=47', cleared: 2 }, '', PAGE]]);
  });

  it('every other link and every click for a new tab stays with the browser and Next', async () => {
    const { scrolled, click } = linksIn(
      await openSite(),
      '<header><a id="other" href="/fire-types">Types</a><a id="own" href="/fire-guide">Guide</a><button>Menu</button></header><footer><a id="place" href="/fire-guide#limits">Limits</a><a id="tab" target="_blank" href="/fire-guide">Guide</a></footer><main><a id="text" href="/fire-guide">Guide</a></main>',
    );
    for (const id of ['#other', '#place', '#tab', '#text', 'button']) expect(click(id), id).toBe(false);
    for (const keys of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { button: 1 }]) expect(click('#own', keys), JSON.stringify(keys)).toBe(false);
    expect(scrolled).not.toHaveBeenCalled();
  });
});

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
