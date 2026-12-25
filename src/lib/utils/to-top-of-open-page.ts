/** Next leaves the screen where it is when the menu or the footer leads to the page that is already open, and empties its history entry. */
export function toTopOfOpenPage(e: MouseEvent): void {
  const link = (e.target as Element | null)?.closest<HTMLAnchorElement>('a[href]');
  // The phone menu is a dialog outside the header.
  if (!link?.closest('header, footer, nav[aria-label="Main"]') || link.target) return;
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const { href } = window.location;
  const page = href.replace(/#.*$/, '');
  if (link.href !== page) return;
  e.preventDefault();
  // Without __NA in the new state, Next copies its own and updates the address it keeps.
  if (page !== href) window.history.pushState({ ...window.history.state, __NA: undefined }, '', page);
  window.scrollTo({ top: 0, behavior: 'instant' });
}
