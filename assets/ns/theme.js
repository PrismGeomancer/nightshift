// Theme state lives in html[data-shift="night"|"day"]; the site's own code owns it.
const root = document.documentElement;

/** @returns {'night'|'day'} */
export const getTheme = () => (root.dataset.shift === 'day' ? 'day' : 'night');

/** Calls cb(theme) whenever data-shift changes. Returns an unsubscribe function. */
export function onTheme(cb) {
  let last = getTheme();
  const mo = new MutationObserver(() => { const t = getTheme(); if (t !== last) { last = t; cb(t); } });
  mo.observe(root, { attributes: true, attributeFilter: ['data-shift'] });
  return () => mo.disconnect();
}

export const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** True on the Next/React page (home and coin routes), whose bundle owns the ⇧ toggle. */
export const isReactPage = () => Array.isArray(self.__next_f);

/** Sets the theme directly (pages without the React toggle) and remembers it. */
export function writeTheme(theme) {
  root.dataset.shift = theme;
  try { localStorage.setItem('shift', theme); } catch {}
}

/** True inside the sub-pages' scene iframe (the home app in ?embed mode). */
export const isEmbed = () => /[?&]embed/.test(location.search) || window.top !== window;

/** Resolves after DOMContentLoaded and, on the React page, once React owns the header
 *  (so nodes we add can't disturb hydration). Gives up waiting after 3s. */
export function whenHydrated() {
  const dom = document.readyState === 'loading'
    ? new Promise((ok) => addEventListener('DOMContentLoaded', ok, { once: true })) : Promise.resolve();
  return dom.then(() => new Promise((ok) => {
    if (!isReactPage()) return requestAnimationFrame(() => ok());
    const t0 = performance.now();
    const hydrated = () => { const h = document.querySelector('header'); return h && Object.keys(h).some((k) => k.startsWith('__reactFiber')); };
    const tick = () => (hydrated() || performance.now() - t0 > 3000 ? requestAnimationFrame(() => ok()) : setTimeout(tick, 30));
    tick();
  }));
}
