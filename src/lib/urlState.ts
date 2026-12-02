/**
 * Keep the address bar in step with the visitor's choices, so the link they copy reproduces what
 * they see. Only on the pages that read those choices back, and without adding a history entry.
 */
export function mirrorQuery(query: string, pages: RegExp): void {
  if (typeof window === 'undefined') return;
  const { pathname, search, hash } = window.location;
  if (!pages.test(pathname) || search === query) return;
  // Next's router follows replaceState, so this does not trigger a navigation
  window.history.replaceState(null, '', `${pathname}${query}${hash}`);
}

/** Home, and everything under /tv, in either language. */
export const TV_PAGES = /^\/(zh\/?)?$|^\/(zh\/)?tv(\/|$)/;
/** Everything under /monitor, in either language. */
export const MONITOR_PAGES = /^\/(zh\/)?monitor(\/|$)/;
