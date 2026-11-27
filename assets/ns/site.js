// Entry on every page: motion system and site-wide features.
// Each feature is isolated so one failure never stops the others.
import { initMotion, ensureTicker } from './motion.js';
import { mountShiftClock } from './clock.js';
import { mountCoinCheck } from './coin-check.js';
import { mountCrewPreview } from './crew-preview.js';
import { mountLeaderboard } from './leaderboard.js';
import { prefersReducedMotion, isEmbed } from './theme.js';

const ns = (window.__ns ||= { ready: false, wipes: 0 });
const reduced = prefersReducedMotion();
const run = (name, fn) => { try { fn(); } catch (e) { console.warn(`[nightshift] ${name} failed`, e); } };

function start() {
  if (isEmbed()) { ns.ready = true; return; } // the scene iframe on sub-pages: no chrome, no motion
  run('motion', () => initMotion({ reduced }));
  run('shift clock', () => mountShiftClock(ensureTicker()));
  const path = location.pathname.replace(/^\/nightshift(?=\/|$)/, '').replace(/\.html$/, '').replace(/\/$/, '') || '/';
  if (path === '/coins') run('coin check', () => {
    const page = document.querySelector('main .page') || document.querySelector('main');
    mountCoinCheck(page, { before: page.querySelector('section') });
  });
  if (path === '/leaderboard') run('leaderboard', () => {
    const slot = document.getElementById('ns-board-slot');
    if (slot) mountLeaderboard(slot);
  });
  if (path === '/crew') run('crew preview', () => {
    const page = document.querySelector('main .page') || document.querySelector('main');
    mountCrewPreview(page, { before: page.querySelector('section') });
  });
  ns.ready = true;
}

// Start once the page is hydrated (React has attached to the header) rather than on `load`,
// which waits ~6s for third-party wallet iframes. Static pages start right away.
import { whenHydrated } from './theme.js';
whenHydrated().then(start);
