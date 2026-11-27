// The 7-second intro: night falls, the shift starts, the crew runs in and gets to work,
// then the camera settles on the hero framing and the headline rises.
import { gsap } from 'gsap';
import { CREW } from './agents.js';
export { shouldPlayIntro } from './intro-gate.js';

export const INTRO_SECONDS = 7.0;

/**
 * @param scene the object from createScene()
 * @param {{copy?: Element[], mobile?: boolean}} opts copy = hero text to rise at the end
 * @returns gsap timeline, exactly 7.0s, labels: start, run, work, settle
 */
export function buildIntro(scene, { copy = [], mobile = false } = {}) {
  const { rig, HERO, props, motion, agents } = scene;
  const dirty = () => { scene.dirty = true; };
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'power2.out' } });
  const startCam = mobile
    ? { pos: [0.5, 2.6, 10.5], look: [-2.5, 1.2, -3.2], fov: 42 }
    : { pos: [-1.2, 1.5, 7.2], look: [-4.2, 1.3, -3.4], fov: 38 };

  tl.addLabel('start', 0)
    .call(() => {
      scene.reset();
      rig.pos.set(...startCam.pos); rig.look.set(...startCam.look); rig.offset = 0; rig.fov = startCam.fov; rig.drift = 0.4;
      if (copy.length) gsap.set(copy, { opacity: 0, y: 28 });
    }, null, 0);

  // 0.0–1.5  moon rises, lamp flickers on, punch clock flips to 00:00, SHIFT START
  tl.fromTo(scene, { moonY: -4 }, { moonY: 9, duration: 1.5, ease: 'power2.out', onUpdate: dirty }, 0);
  tl.to(scene, { keyframes: [
    { lampLevel: 0.8, duration: 0.08 }, { lampLevel: 0.1, duration: 0.06 }, { lampLevel: 1, duration: 0.06 },
    { lampLevel: 0.35, duration: 0.07 }, { lampLevel: 1, duration: 0.12 }], onUpdate: dirty }, 0.45);
  tl.call(() => props.punch.setTime('00:00'), null, 1.0);
  tl.fromTo(props.punch.stamp.material, { opacity: 0 }, { opacity: 1, duration: 0.12 }, 1.12);
  tl.fromTo(props.punch.stamp.scale, { x: 2.0, y: 0.63 }, { x: 1.3, y: 0.41, duration: 0.22, ease: 'back.out(3)' }, 1.12);

  // 1.5–3.5  gate bursts open, six agents sprint in on staggered curved paths
  tl.addLabel('run', 1.5);
  const gate = { v: 0 };
  tl.to(gate, { v: 1, duration: 0.45, ease: 'back.out(2.2)', onUpdate: () => props.gate.set(gate.v) }, 1.5);
  CREW.forEach((kind, i) => {
    const a = agents.find((x) => x.kind === kind);
    const at = 1.58 + i * 0.13;
    tl.call(() => a.setState('run'), null, at);
    tl.fromTo(motion[kind], { p: 0 }, { p: 1, duration: 1.72 - i * 0.04, ease: 'power1.inOut' }, at);
    const arrive = at + 1.72 - i * 0.04;
    tl.call(() => a.setState('brake'), null, arrive);
    tl.call(() => a.setState('action'), null, Math.min(arrive + 0.3, 5.4));
  });
  tl.to(props.punch.stamp.material, { opacity: 0, duration: 0.4 }, 2.6);
  tl.to(rig.pos, { x: mobile ? 0.5 : 1.8, y: mobile ? 4.5 : 2.6, z: mobile ? 13 : 9.5, duration: 2.0, ease: 'power1.inOut' }, 1.5);
  tl.to(rig.look, { x: 0, y: 0.9, z: -1.2, duration: 2.0, ease: 'power1.inOut' }, 1.5);

  // 3.5–5.5  stations come alive; the split-flap board flips to POSTED / LIVE / DONE / PASSED
  tl.addLabel('work', 3.5);
  tl.to(scene, { screens: 1, duration: 0.6, onUpdate: dirty }, 3.55);
  const easel = { p: 0 };
  tl.to(easel, { p: 1, duration: 1.6, ease: 'none', onUpdate: () => props.easel.setProgress(easel.p) }, 3.6);
  tl.call(() => { scene.boardLive = true; }, null, 3.7);
  props.board.flips.forEach((_, i) => {
    const f = { p: 0 };
    tl.to(f, { p: 1, duration: 0.55, ease: 'none', onUpdate: () => props.board.setFlip(i, f.p, performance.now() / 1000) }, 3.8 + i * 0.35);
  });
  tl.call(() => { scene.boardLive = false; props.board.flips.forEach((_, i) => props.board.setFlip(i, 1, 0)); }, null, 5.4);
  tl.fromTo(props.bubble.material, { opacity: 0 }, { opacity: 1, duration: 0.2 }, 4.4);
  tl.fromTo(props.bubble.scale, { x: 0.4, y: 0.17 }, { x: 1.15, y: 0.5, duration: 0.35, ease: 'back.out(2.5)' }, 4.4);

  // 5.5–7.0  camera eases back to the hero framing; headline and CTA rise; idle
  tl.addLabel('settle', 5.5);
  tl.to(rig.pos, { x: HERO.pos.x, y: HERO.pos.y, z: HERO.pos.z, duration: 1.5, ease: 'power2.inOut' }, 5.5);
  tl.to(rig.look, { x: HERO.look.x, y: HERO.look.y, z: HERO.look.z, duration: 1.5, ease: 'power2.inOut' }, 5.5);
  tl.to(rig, { offset: HERO.offset, fov: HERO.fov, drift: 1, duration: 1.5, ease: 'power2.inOut' }, 5.5);
  if (copy.length) tl.to(copy, { opacity: 1, y: 0, duration: 0.7, stagger: 0.08, ease: 'power3.out', clearProps: 'transform' }, 5.75);
  tl.set({}, {}, INTRO_SECONDS);
  return tl;
}
