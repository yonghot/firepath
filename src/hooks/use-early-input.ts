'use client';

import { useEffect, useState, useSyncExternalStore, type RefObject } from 'react';

const never = () => () => {};

/** What a visitor types or ticks before hydration fires no React event, and the next render overwrites it. */
export function useEarlyInput(root: RefObject<HTMLElement | null>): void {
  const hydrating = useSyncExternalStore(never, () => false, () => true);
  // Fields React builds itself carry no default, so they would all look changed.
  const [wasHydrated] = useState(hydrating);
  useEffect(() => {
    if (!wasHydrated) return;
    // A range input here belongs to a slider thumb and is only as wide as it, so an early drag leaves a meaningless value there.
    const fields = root.current?.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input:not([type="range"]), textarea') ?? [];
    const replays: Array<() => void> = [];
    for (const el of fields) {
      if (el instanceof HTMLInputElement && el.type === 'checkbox') {
        if (el.checked === el.defaultChecked) continue;
        el.checked = el.defaultChecked;
        replays.push(() => el.click());
      } else if (el.value !== el.defaultValue) {
        const typed = el.value;
        const prototype = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
        el.value = el.defaultValue;
        replays.push(() => {
          // The prototype's setter skips React's value tracker, so React sees the event as a change.
          Object.getOwnPropertyDescriptor(prototype, 'value')!.set!.call(el, typed);
          el.dispatchEvent(new Event('input', { bubbles: true }));
        });
      }
    }
    // Later than every mount effect, so an entry wins over state read from the address.
    queueMicrotask(() => replays.forEach((replay) => replay()));
  }, [root, wasHydrated]);
}
