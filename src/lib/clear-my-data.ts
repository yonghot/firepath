export const RECENT_KEY = 'cc_recent';
export const SCENARIOS_KEY = 'firepath-scenarios';
/** No cc_ prefix, or the button would remove its own count. */
export const CLEARED_KEY = 'firepath_cleared';
const CLEARED = 'firepath:data-cleared';

function storedCount(): number {
  try {
    return Number(window.localStorage.getItem(CLEARED_KEY)) || 0;
  } catch {
    return 0;
  }
}

/** The count this page knows of: everything on it was entered after that many clearings. */
let times = typeof window === 'undefined' ? 0 : storedCount();

export const timesCleared = (): number => times;

/** Runs when "Clear my data" was pressed, on this page or in another tab. */
export function onDataCleared(run: () => void): () => void {
  if (typeof window === 'undefined' || !window.addEventListener) return () => {};
  window.addEventListener(CLEARED, run);
  return () => window.removeEventListener(CLEARED, run);
}

function startOver(count: number): void {
  times = count;
  window.dispatchEvent(new Event(CLEARED));
}

export function countClearing(): void {
  const count = Math.max(times, storedCount()) + 1;
  try {
    window.localStorage.setItem(CLEARED_KEY, String(count));
  } catch {
    // Storage is blocked: nothing is saved, and only this page has numbers to forget.
  }
  startOver(count);
}

/** Another tab counts a clearing at once; a page that Back brings back whole finds out when it is shown. */
export function watchForClearing(): () => void {
  const look = () => {
    if (storedCount() > times) startOver(storedCount());
  };
  const inOtherTab = (e: StorageEvent) => {
    if (e.key === CLEARED_KEY) look();
  };
  window.addEventListener('storage', inOtherTab);
  window.addEventListener('pageshow', look);
  return () => {
    window.removeEventListener('storage', inOtherTab);
    window.removeEventListener('pageshow', look);
  };
}
