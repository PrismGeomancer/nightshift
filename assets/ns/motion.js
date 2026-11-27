// Site-wide motion: section reveals, count-ups, card tilt, panel spotlight, top ticker,
// the ⇧ day/night wipe, magnetic buttons. Never removes React-owned DOM; it only adds
// attributes, inline styles and its own elements.
import { gsap, ScrollTrigger } from 'gsap';
import { getTheme } from './theme.js';

gsap.registerPlugin(ScrollTrigger);
const ns = (window.__ns ||= { ready: false, wipes: 0 });
const root = document.documentElement;
const finePointer = () => matchMedia('(hover: hover) and (pointer: fine)').matches;

// ---------------------------------------------------------------- ticker
const TICKER_ITEMS = [
  '<i class="ns-dot"></i>ON SHIFT · 24/7',
  'Six agents on every coin past $10K',
  'Fees collected every 15 minutes',
  'Memes · X posts · a site · a daily video',
  'Paired with $SHIFT',
  'Foreman · Scout · Doodle · Reel · Chatter · Builder',
];

/** Adds the status ticker above the header (once). Returns its clock slot for the shift clock. */
export function ensureTicker() {
  let bar = document.getElementById('ns-ticker');
  if (!bar) {
    const items = TICKER_ITEMS.map((t) => `<span>${t}</span>`).join('');
    bar = document.createElement('div');
    bar.id = 'ns-ticker';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Shift status');
    bar.innerHTML = `<div class="ns-clock-slot"></div><div class="ns-marquee" aria-hidden="true"><div class="ns-track">${items}${items}</div></div>`;
    const header = document.querySelector('header.top');
    if (header && header.parentNode) header.parentNode.insertBefore(bar, header);
    else document.body.prepend(bar);
  }
  return bar.querySelector('.ns-clock-slot');
}

// ---------------------------------------------------------------- reveals
const GROUPS = [
  // [container, ordered child selectors] — label → headline → body → cards
  ['.sh', ['.label', 'h2', 'p']],
  ['.hx-steps', ['.hx-step']],
  ['.crew', [':scope > *']],
  ['.hx-cta', ['.label', 'h2', 'p', '.row', '.hx-links']],
  ['.page > section, main section', ['h2', ':scope > p', '.panel', '.lbrow']],
];

const st0 = (box) => ({ trigger: box, start: 'top 88%', once: true });

function markReveals(reduced) {
  const vh = innerHeight;
  const seen = new Set();
  for (const [sel, kids] of GROUPS) {
    for (const box of document.querySelectorAll(sel)) {
      const els = [];
      for (const k of kids) {
        for (const el of box.querySelectorAll(k)) {
          if (seen.has(el) || el.closest('#ns-ticker, footer, header')) continue;
          if (el.getBoundingClientRect().top < vh * 0.92) continue; // above the fold: leave alone
          seen.add(el); els.push(el);
        }
      }
      if (!els.length) continue;
      els.forEach((el) => el.setAttribute('data-ns-reveal', ''));
      const cssAnimated = els.filter((e) => getComputedStyle(e).animationName !== 'none');
      if (cssAnimated.length) {
        gsap.from(cssAnimated, { opacity: 0, duration: 0.6, stagger: 0.08, scrollTrigger: st0(box) });
        els.splice(0, els.length, ...els.filter((e) => !cssAnimated.includes(e)));
        if (!els.length) continue;
      }
      const heads = els.filter((e) => /^H[1-3]$/.test(e.tagName));
      const rest = els.filter((e) => !heads.includes(e));
      const st = st0(box);
      if (reduced) {
        gsap.from(els, { opacity: 0, duration: 0.4, stagger: 0.04, scrollTrigger: st });
        continue;
      }
      const tl = gsap.timeline({ scrollTrigger: st, defaults: { ease: 'power3.out' } });
      if (heads.length) {
        tl.from(heads, { yPercent: 35, opacity: 0, clipPath: 'inset(0 0 100% 0)', duration: 0.8, stagger: 0.08, clearProps: 'transform,clipPath' }, 0);
      }
      if (rest.length) {
        tl.from(rest, { y: 28, opacity: 0, duration: 0.7, stagger: 0.07, clearProps: 'transform' }, heads.length ? 0.15 : 0);
      }
    }
  }
}

// ---------------------------------------------------------------- count-up
const NUM = /^(\$?)([\d,]+(?:\.\d+)?)([KMB%]?)$/;

/** Animates a numeric text from 0 to its value and ends on the exact original text. */
export function countUp(el, { reduced = false, immediate = false } = {}) {
  const node = el.firstChild;
  if (!node || node.nodeType !== 3 || el.childNodes.length !== 1) return;
  const orig = node.nodeValue.trim();
  const m = orig.match(NUM);
  if (!m) return;
  el.dataset.nsCount = orig;
  if (reduced) return;
  const [, pre, num, suf] = m;
  const target = parseFloat(num.replace(/,/g, ''));
  const dec = (num.split('.')[1] || '').length;
  const commas = num.includes(',');
  const o = { v: 0 };
  const fmt = (v) => {
    let s = v.toFixed(dec);
    if (commas) s = Number(s).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
    return pre + s + suf;
  };
  gsap.to(o, {
    v: target, duration: 1.4, ease: 'power2.out',
    ...(immediate ? {} : { scrollTrigger: { trigger: el, start: 'top 92%', once: true } }),
    onStart: () => { node.nodeValue = fmt(0); },
    onUpdate: () => { node.nodeValue = fmt(o.v); },
    onComplete: () => { node.nodeValue = orig; },
  });
}

function markCounts(reduced) {
  for (const el of document.querySelectorAll('.panel b, .stat b, .stats b, .kpi b, [data-count]')) {
    if (el.closest('#ns-ticker, .lbrow') || el.id.startsWith('ns-s-')) continue; // live stats own their text
    countUp(el, { reduced });
  }
}

// ---------------------------------------------------------------- pointer effects
function tilt(el) {
  el.classList.add('ns-tilt');
  const qx = gsap.quickTo(el, 'rotationY', { duration: 0.5, ease: 'power3.out' });
  const qy = gsap.quickTo(el, 'rotationX', { duration: 0.5, ease: 'power3.out' });
  gsap.set(el, { transformPerspective: 900 });
  el.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect();
    qx(((e.clientX - r.left) / r.width - 0.5) * 12);
    qy(-((e.clientY - r.top) / r.height - 0.5) * 12);
  });
  el.addEventListener('pointerleave', () => { qx(0); qy(0); });
}

function spotlight(el) {
  if (getComputedStyle(el).backgroundImage !== 'none') return;
  el.classList.add('ns-spot');
  el.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - r.left}px`);
    el.style.setProperty('--my', `${e.clientY - r.top}px`);
  });
}

function magnetic(el) {
  el.classList.add('ns-mag');
  const qx = gsap.quickTo(el, 'x', { duration: 0.4, ease: 'power3.out' });
  const qy = gsap.quickTo(el, 'y', { duration: 0.4, ease: 'power3.out' });
  el.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect();
    qx((e.clientX - r.left - r.width / 2) * 0.18);
    qy((e.clientY - r.top - r.height / 2) * 0.25);
  });
  el.addEventListener('pointerleave', () => { qx(0); qy(0); });
}

// ---------------------------------------------------------------- ⇧ wipe
let replaying = false;
let wiping = false;

function wipeOrigin() {
  const k = [...document.querySelectorAll('kbd')].find((e) => e.textContent.includes('⇧') && e.getBoundingClientRect().width);
  if (k) { const r = k.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) return [r.left + r.width / 2, r.top + r.height / 2]; }
  return [innerWidth - 60, 40];
}

// Polls with timers, not animation frames: rendering is paused while a view transition's
// update callback runs, so requestAnimationFrame never fires there (it froze the page 4s).
const waitFor = (fn, ms = 400) => new Promise((ok) => {
  const t0 = performance.now();
  const tick = () => (fn() || performance.now() - t0 > ms ? ok() : setTimeout(tick, 4));
  tick();
});

/** Flip the theme with a circular reveal from the ⇧ key. `flip` performs the actual change.
 *  Presses during a running wipe are ignored: starting a second view transition over the
 *  first one crashes the tab in Chrome. */
export function shiftWipe(flip) {
  if (wiping) return Promise.resolve();
  const before = getTheme();
  if (!document.startViewTransition) { flip(); return Promise.resolve(); }
  const [x, y] = wipeOrigin();
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  wiping = true;
  root.classList.add('ns-wiping');
  const vt = document.startViewTransition(async () => { flip(); await waitFor(() => getTheme() !== before); });
  vt.ready.then(() => {
    root.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
      { duration: 750, easing: 'cubic-bezier(.65,0,.25,1)', pseudoElement: '::view-transition-new(root)' },
    );
  }).catch(() => {});
  return vt.finished.finally(() => { wiping = false; root.classList.remove('ns-wiping'); ns.wipes = (ns.wipes || 0) + 1; });
}

/** Re-dispatch ⇧ so the page's own toggle runs (React on home, pages.js on sub-pages). */
function replayShift() {
  replaying = true;
  try { document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Shift', bubbles: true })); }
  finally { replaying = false; }
}

function wireShiftKey(reduced) {
  if (reduced) return; // the page flips instantly on its own
  window.addEventListener('keydown', (e) => {
    if (replaying || e.key !== 'Shift' || e.repeat) return;
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName ?? '')) return;
    e.stopImmediatePropagation();
    shiftWipe(replayShift);
  }, { capture: true });
}

// ---------------------------------------------------------------- entry
export function initMotion({ reduced }) {
  root.classList.toggle('ns-reduced', reduced);
  ensureTicker();
  wireShiftKey(reduced);
  markReveals(reduced);
  markCounts(reduced);
  if (!reduced && finePointer()) {
    document.querySelectorAll('.hx-step, .crew .badge').forEach(tilt);
    document.querySelectorAll('.panel').forEach(spotlight);
    document.querySelectorAll('.btn, .wbtn, .fx-cta').forEach(magnetic);
  }
  ScrollTrigger.refresh();
  // the page keeps growing after we start (deferred sections, fonts, the hero): keep trigger
  // positions in step so nothing near the end is left waiting for a scroll that can't happen
  let pending = 0;
  new ResizeObserver(() => { cancelAnimationFrame(pending); pending = requestAnimationFrame(() => ScrollTrigger.refresh()); }).observe(document.body);
  addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
}
