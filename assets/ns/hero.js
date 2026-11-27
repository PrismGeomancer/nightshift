// Home hero: replaces the old floor canvas with the NIGHTSHIFT scene, plays the intro once
// per session, then keeps the scene running live. Falls back to a static poster.
import { gsap } from 'gsap';
import { createScene } from './scene.js';
import { buildIntro, shouldPlayIntro } from './intro.js';
import { getTheme, onTheme, prefersReducedMotion, isEmbed } from './theme.js';

const root = document.documentElement;
const SEEN = 'ns-intro-seen';
const setState = (s) => { root.dataset.nsIntro = s; };

function hasWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

function showPoster(hero, floor) {
  const img = document.createElement('img');
  img.id = 'ns-poster'; img.alt = 'The NIGHTSHIFT crew at work on the night shift';
  img.decoding = 'async';
  const src = () => `/nightshift/assets/ns/poster-${getTheme()}.jpg`;
  img.src = src();
  floor.after(img);
  onTheme(() => { img.src = src(); });
  hero.classList.add('ns-live');     // same legibility gradient as the live scene
  setState('poster');
}

export async function mountHero() {
  if (isEmbed()) return;
  const hero = document.querySelector('.hero');
  const floor = document.getElementById('floor');
  if (!hero || !floor) return;
  floor.style.display = 'none';

  const reduced = prefersReducedMotion();
  const webgl = hasWebGL();
  let seen = false;
  try { seen = sessionStorage.getItem(SEEN) === '1'; } catch {}
  if (reduced || !webgl) return showPoster(hero, floor);

  const canvas = document.createElement('canvas');
  canvas.id = 'ns-canvas';
  canvas.setAttribute('aria-label', 'The NIGHTSHIFT crew starting their night shift');
  canvas.setAttribute('role', 'img');
  floor.after(canvas);
  const mobile = innerWidth <= 1080;
  let scene;
  try { scene = createScene(canvas, { theme: getTheme(), mobile }); }
  catch (e) { console.warn('[nightshift] WebGL scene failed, showing poster', e); canvas.remove(); return showPoster(hero, floor); }
  window.__ns.scene = scene;
  onTheme((t) => scene.setTheme(t, 0.8));

  // hover names + click the ⇧ keycap
  const tip = document.createElement('div');
  tip.className = 'ns-tip'; tip.setAttribute('aria-hidden', 'true'); hero.appendChild(tip);
  let introRunning = false;
  canvas.addEventListener('pointermove', (e) => {
    if (introRunning) return;
    const hit = scene.pick(e);
    canvas.style.cursor = hit ? 'pointer' : '';
    if (hit?.agent) {
      const r = hero.getBoundingClientRect();
      tip.innerHTML = `<b>${hit.agent.info.name}</b><span>${hit.agent.info.doing}</span>`;
      tip.style.transform = `translate(${e.clientX - r.left + 14}px, ${e.clientY - r.top + 14}px)`;
      tip.classList.add('on');
    } else tip.classList.remove('on');
  });
  canvas.addEventListener('pointerleave', () => tip.classList.remove('on'));
  canvas.addEventListener('click', (e) => {
    if (introRunning) return;
    if (scene.pick(e)?.keycap) {
      scene.keyPress = 1;
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Shift' })); // same path as the real key
    }
  });

  const copy = [...hero.querySelectorAll('.copy > *')];
  const finishIntro = () => {
    introRunning = false;
    gsap.ticker.lagSmoothing(500, 33);
    hero.classList.add('ns-live');
    scene.finalize();
    gsap.set(copy, { opacity: 1, clearProps: 'transform,opacity' });
    document.getElementById('ns-skip')?.remove();
    removeEventListener('keydown', onKey, true);
    setState('done');
  };

  if (!shouldPlayIntro({ reduced, webgl, seen })) {
    scene.finalize();
    scene.start();
    hero.classList.add('ns-live');
    setState('done');
    return;
  }

  try { sessionStorage.setItem(SEEN, '1'); } catch {}
  introRunning = true;
  gsap.set(copy, { opacity: 0 });   // headline waits for its cue at 5.5s
  const tl = buildIntro(scene, { copy, mobile });
  window.__ns.introTl = tl;          // lets the QA frame script seek the intro
  tl.call(() => hero.classList.add('ns-live'), null, 5.6);
  tl.progress(0.0001).progress(0);   // apply the t=0 state (reset, start camera) before warm-up
  await scene.warmup();
  const skip = () => { if (!introRunning) return; tl.progress(1, false); tl.kill(); finishIntro(); };
  const btn = document.createElement('button');
  btn.id = 'ns-skip'; btn.type = 'button'; btn.textContent = 'Skip intro';
  btn.addEventListener('click', skip);
  hero.appendChild(btn);
  function onKey(e) { if (e.key === 'Escape') skip(); }
  addEventListener('keydown', onKey, true);
  canvas.addEventListener('click', skip, { once: true });
  tl.eventCallback('onComplete', () => { if (introRunning) finishIntro(); });
  // a page restored from the back/forward cache never shows a frozen half-intro
  addEventListener('pageshow', (e) => { if (e.persisted && introRunning) skip(); });
  gsap.ticker.lagSmoothing(0);      // the intro follows the wall clock: 7 seconds, even on slow frames
  scene.start();
  setState('playing');
  window.__ns.introStart = performance.now();
  tl.play(0);
}
