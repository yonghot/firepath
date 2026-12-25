/** Brings a new result into view when it is not. Give the target a scroll margin, or the sticky header covers its title. */
export function revealResult(result: HTMLElement | null): void {
  if (!result) return;
  const top = result.getBoundingClientRect().top;
  if (top >= 0 && top < window.innerHeight * 0.5) return;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const from = window.scrollY;
  result.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
  // A busy device starts a smooth scroll seconds late, or never.
  setTimeout(() => {
    if (window.scrollY === from) result.scrollIntoView({ block: 'start', behavior: 'instant' });
  }, 400);
}
