// The NIGHTSHIFT worksite: one three.js scene that plays the intro and then runs as the
// live home hero. Navy night (moon, amber lamp) ⇄ pale day (sun), driven by setTheme().
import * as THREE from 'three';
import { RoundedBoxGeometry, EffectComposer, RenderPass, UnrealBloomPass, OutputPass, RoomEnvironment } from 'three';
import { CREW, createAgent } from './agents.js';
import {
  makeBoard, makePunchClock, makeEasel, makeLamp, makeGate, makeKeycap, makeCity, makeSky,
  makeStation, makeBubble, makeDust,
} from './props.js';

// Station layout on the platform (x, z, facing yaw).
export const STATIONS = {
  foreman: [-3.7, 0.5, 0.55],
  scout:   [-2.3, -1.7, 0.35],
  doodle:  [-0.5, -2.3, 0.0],
  reel:    [1.6, -1.9, -0.35],
  chatter: [3.4, -0.5, -0.7],
  builder: [2.2, 1.3, -0.25],
};
const GATE = new THREE.Vector3(-4.6, 0, -3.55);

const NIGHT = {
  bg: new THREE.Color('#070B18'), fog: new THREE.Color('#0A1226'), ground: new THREE.Color('#0B1226'), deck: new THREE.Color('#1A2444'),
  hemiSky: new THREE.Color('#5E74C8'), hemiGround: new THREE.Color('#0A1022'), hemi: 0.75, key: new THREE.Color('#B9C8FF'), keyI: 1.6,
  exposure: 1.0, bloom: 0.38, env: 0.3, line: new THREE.Color('#2C3A68'),
};
const DAY = {
  bg: new THREE.Color('#E8EEFF'), fog: new THREE.Color('#E4EAFB'), ground: new THREE.Color('#CBD5EE'), deck: new THREE.Color('#8E9FCB'),
  hemiSky: new THREE.Color('#FFFFFF'), hemiGround: new THREE.Color('#8C99BF'), hemi: 1.05, key: new THREE.Color('#FFE2B5'), keyI: 2.4,
  exposure: 0.92, bloom: 0.0, env: 0.55, line: new THREE.Color('#7787B4'),
};

/** Builds the scene into `canvas`. Throws if WebGL is unavailable. */
export function createScene(canvas, { theme = 'night', mobile = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.5 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = NIGHT.env;
  scene.background = NIGHT.bg.clone();
  scene.fog = new THREE.Fog(NIGHT.fog.clone(), 34, 80);

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);

  // ---- ground + platform
  const groundMat = new THREE.MeshStandardMaterial({ color: NIGHT.ground.clone(), roughness: 1 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), groundMat);
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.5; ground.receiveShadow = true; scene.add(ground);
  const deckMat = new THREE.MeshPhysicalMaterial({ color: NIGHT.deck.clone(), roughness: 0.55, clearcoat: 0.4, clearcoatRoughness: 0.4 });
  const deck = new THREE.Mesh(new RoundedBoxGeometry(13, 0.5, 9.2, 6, 0.24), deckMat);
  deck.position.y = -0.25; deck.receiveShadow = true; scene.add(deck);
  const grid = new THREE.GridHelper(12.4, 31, NIGHT.line.clone(), NIGHT.line.clone());
  grid.position.y = 0.006; grid.scale.z = 8.6 / 12.4; grid.material.transparent = true; grid.material.opacity = 0.55; scene.add(grid);

  // ---- light
  const hemi = new THREE.HemisphereLight(NIGHT.hemiSky.clone(), NIGHT.hemiGround.clone(), NIGHT.hemi); scene.add(hemi);
  const key = new THREE.DirectionalLight(NIGHT.key.clone(), NIGHT.keyI);
  key.position.set(-6, 11, 6); key.castShadow = true;
  key.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -8, right: 8, top: 7, bottom: -7, near: 1, far: 30 });
  key.shadow.bias = -0.0005; key.shadow.radius = 3; scene.add(key);

  // ---- props
  const sky = makeSky();
  sky.moonRig.position.set(-9, 9, -34); sky.sunRig.position.set(11, -6, -36); scene.add(sky.moonRig, sky.sunRig);
  const city = makeCity(); scene.add(city.group);
  const board = makeBoard(); board.group.position.set(1.0, 0, -3.9); scene.add(board.group);
  const punch = makePunchClock(); punch.group.position.set(-2.8, 0, -3.7); punch.group.rotation.y = 0.25; scene.add(punch.group);
  const gate = makeGate(); gate.group.position.copy(GATE); gate.group.rotation.y = 0.35; scene.add(gate.group);
  const lamp = makeLamp(); lamp.group.position.set(5.6, 0, -2.6); lamp.group.rotation.y = -0.5; scene.add(lamp.group);
  const easel = makeEasel();
  const keycap = makeKeycap(); keycap.group.position.set(4.6, 0, 3.1); keycap.group.rotation.y = -0.35; scene.add(keycap.group);
  const dust = makeDust(mobile ? 24 : 48); scene.add(dust.group);
  const bubble = makeBubble(); scene.add(bubble);
  const cones = [];
  for (const [x, z] of [[-5.6, 3.6], [5.7, 1.0], [-1.6, 3.9]]) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.62, 24), new THREE.MeshStandardMaterial({ color: 0xF9A51C, roughness: 0.5 }));
    c.position.set(x, 0.31, z); c.castShadow = true; scene.add(c); cones.push(c);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.175, 0.1, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.3 }));
    band.position.set(x, 0.38, z); scene.add(band);
  }

  // ---- stations + agents
  const stations = {};
  const agents = [];
  const motion = {};      // per agent: { curve, p, done }
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  CREW.forEach((kind, i) => {
    const [x, z, yaw] = STATIONS[kind];
    const st = makeStation(kind);
    st.group.position.set(x, 0, z); st.group.rotation.y = yaw; scene.add(st.group);
    stations[kind] = st;
    if (kind === 'doodle') { easel.group.position.set(0.0, 0, 0.75); easel.group.rotation.y = Math.PI; st.group.add(easel.group); }
    const a = createAgent(kind);
    a.root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    a.setTheme(theme);
    scene.add(a.root);
    agents.push(a);
    // curved run from the gate to the station, fanning out
    const end = new THREE.Vector3(x, 0, z);
    const out = GATE.clone().add(new THREE.Vector3(0.6 + i * 0.05, 0, 1.4));
    const bend = new THREE.Vector3((GATE.x + x) / 2 + (i - 2.5) * 0.4, 0, Math.min(z, 0) + 1.8 - i * 0.15);
    const curve = new THREE.CatmullRomCurve3([GATE.clone().add(new THREE.Vector3(0, 0, -1.2)), GATE.clone(), out, bend, end], false, 'centripetal', 0.5);
    motion[kind] = { curve, p: 1, yaw };
    a.onFootfall = (ag) => { if (ag.state === 'run') dust.puff(ag.root.position); };
  });

  // ---- camera rig (tweened by the intro, drifts in idle)
  const HERO = mobile
    ? { pos: new THREE.Vector3(0.6, 9.5, 17.5), look: new THREE.Vector3(0.3, 0.6, -0.6), offset: 0, fov: 34 }
    : { pos: new THREE.Vector3(8.2, 10.6, 21), look: new THREE.Vector3(0.9, 0.5, -0.4), offset: 0.25, fov: 29 };
  const rig = { pos: HERO.pos.clone(), look: HERO.look.clone(), offset: HERO.offset, fov: HERO.fov, drift: 1 };

  // ---- composer
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), NIGHT.bloom, 0.45, 0.9);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // ---- theme (k: 0 night → 1 day)
  const themeState = { k: theme === 'day' ? 1 : 0, from: 0, to: 0, t: 1, dur: 0.8 };
  function applyTheme(k) {
    const L = (a, b) => a + (b - a) * k;
    scene.background.copy(NIGHT.bg).lerp(DAY.bg, k);
    scene.fog.color.copy(NIGHT.fog).lerp(DAY.fog, k);
    groundMat.color.copy(NIGHT.ground).lerp(DAY.ground, k);
    deckMat.color.copy(NIGHT.deck).lerp(DAY.deck, k);
    grid.material.color.copy(NIGHT.line).lerp(DAY.line, k);
    hemi.color.copy(NIGHT.hemiSky).lerp(DAY.hemiSky, k); hemi.groundColor.copy(NIGHT.hemiGround).lerp(DAY.hemiGround, k);
    hemi.intensity = L(NIGHT.hemi, DAY.hemi);
    key.color.copy(NIGHT.key).lerp(DAY.key, k); key.intensity = L(NIGHT.keyI, DAY.keyI);
    key.position.set(L(-6, 7), L(11, 12), L(6, 5));
    renderer.toneMappingExposure = L(NIGHT.exposure, DAY.exposure);
    bloom.strength = L(NIGHT.bloom, DAY.bloom);
    scene.environmentIntensity = L(NIGHT.env, DAY.env);
    sky.moonRig.position.y = L(api.moonY, -8);           // moon sets
    sky.sunRig.position.y = L(-6, 11);                    // sun rises
    sky.halo.material.opacity = 1 - k;
    lamp.set(api.lampLevel * (1 - k * 0.85));
    city.set(1 - k);
    agents.forEach((a) => a.setTheme(k > 0.5 ? 'day' : 'night'));
  }

  // ---- loop
  let running = false, raf = 0, last = performance.now(), visible = true, onScreen = true;
  const ns = (window.__ns ||= {});
  ns.frames = ns.frames || 0;
  const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; });
  io.observe(canvas);
  const onVis = () => { visible = !document.hidden; last = performance.now(); };
  document.addEventListener('visibilitychange', onVis);

  function resize() {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    if (canvas.width !== Math.round(w * renderer.getPixelRatio()) || canvas.height !== Math.round(h * renderer.getPixelRatio())) {
      renderer.setSize(w, h, false); composer.setSize(w, h);
      bloom.resolution.set(Math.max(128, w / 2), Math.max(128, h / 2));
    }
    camera.aspect = w / h;
    // push the scene right on wide layouts so the headline has room
    if (rig.offset) camera.setViewOffset(w, h, -w * rig.offset, 0, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }

  let elapsed = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!visible || !onScreen) return;
    elapsed += dt;
    step(dt, elapsed);
    composer.render(dt);
    ns.frames++;
  }

  function step(dt, t) {
    // theme transition
    if (themeState.t < 1) {
      themeState.t = Math.min(1, themeState.t + dt / themeState.dur);
      const e = themeState.t < 0.5 ? 2 * themeState.t ** 2 : 1 - (-2 * themeState.t + 2) ** 2 / 2;
      themeState.k = themeState.from + (themeState.to - themeState.from) * e;
      applyTheme(themeState.k);
    } else if (api.dirty) { applyTheme(themeState.k); }
    api.dirty = false;
    // agents along their paths
    for (const a of agents) {
      const m = motion[a.kind];
      const p = Math.min(1, Math.max(0, m.p));
      if (p < 1) {
        m.curve.getPointAt(p, tmp); a.root.position.copy(tmp);
        m.curve.getTangentAt(Math.min(0.999, p + 0.001), tmp2);
        const yaw = Math.atan2(tmp2.x, tmp2.z);
        let d = yaw - a.heading; d = Math.atan2(Math.sin(d), Math.cos(d));
        a.bank = THREE.MathUtils.clamp(-d * 6, -0.3, 0.3);
        a.heading += d * Math.min(1, dt * 10);
      } else {
        const [x, z] = STATIONS[a.kind];
        a.root.position.set(x, 0, z);
        let d = m.yaw - a.heading; d = Math.atan2(Math.sin(d), Math.cos(d));
        a.heading += d * Math.min(1, dt * 4); a.bank = 0;
      }
      a.root.rotation.y = a.heading;
      a.update(dt, t);
    }
    dust.update(dt);
    // keycap bob + press
    keycap.press.position.y = api.keyPress * -0.16 + Math.sin(t * 2) * 0.01;
    api.keyPress = Math.max(0, api.keyPress - dt * 3);
    // station screens, scope pan
    if (stations.builder.screen) stations.builder.screen.emissiveIntensity = api.screens * (0.9 + Math.sin(t * 13) * 0.08);
    if (stations.reel.ring) stations.reel.ring.emissiveIntensity = api.screens * 1.4;
    if (stations.scout.scope) stations.scout.scope.rotation.y = Math.sin(t * 0.6) * 0.5 * api.screens;
    if (api.boardLive) board.redraw(t);
    // camera rig + handheld drift
    const dr = rig.drift;
    camera.position.set(rig.pos.x + Math.sin(t * 0.21) * 0.35 * dr, rig.pos.y + Math.sin(t * 0.33) * 0.18 * dr, rig.pos.z + Math.cos(t * 0.17) * 0.3 * dr);
    camera.fov = rig.fov;
    camera.lookAt(rig.look);
    resize();
  }

  // ---- pointer: hover names, click the ⇧ key
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pick(ev) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects([...agents.map((a) => a.root), keycap.group], true);
    if (!hits.length) return null;
    let o = hits[0].object;
    while (o && !o.userData.keycap && !CREW.includes(o.name)) o = o.parent;
    if (!o) return null;
    return o.userData.keycap ? { keycap: true } : { agent: agents.find((a) => a.root === o) };
  }

  const api = {
    three: { renderer, scene, camera }, agents, stations, motion, rig, HERO,
    props: { sky, board, punch, gate, lamp, easel, keycap, bubble, city, cones },
    moonY: 9, lampLevel: 1, screens: 1, keyPress: 0, boardLive: false, dirty: true,
    pick,
    setTheme(t, seconds = 0.8) {
      const to = t === 'day' ? 1 : 0;
      if (seconds <= 0) { themeState.k = to; themeState.t = 1; api.dirty = true; return; }
      Object.assign(themeState, { from: themeState.k, to, t: 0, dur: seconds });
    },
    /** Puts every prop and agent in its end-of-intro state (the live hero). */
    finalize() {
      api.moonY = 9; api.lampLevel = 1; api.screens = 1; api.boardLive = false; api.dirty = true;
      punch.setTime('00:00'); punch.stamp.material.opacity = 0;
      gate.set(1);
      board.flips.forEach((_, i) => board.setFlip(i, 1, 0));
      easel.setProgress(1);
      bubble.material.opacity = 1;
      for (const a of agents) { motion[a.kind].p = 1; a.heading = motion[a.kind].yaw; a.setState('action'); }
      rig.pos.copy(HERO.pos); rig.look.copy(HERO.look); rig.offset = HERO.offset; rig.fov = HERO.fov; rig.drift = 1;
    },
    /** The state at t = 0 of the intro. */
    reset() {
      api.moonY = -4; api.lampLevel = 0; api.screens = 0; api.dirty = true;
      punch.setTime('23:59'); punch.stamp.material.opacity = 0;
      gate.set(0);
      board.flips.forEach((_, i) => board.setFlip(i, 0, 0));
      easel.setProgress(0);
      bubble.material.opacity = 0;
      for (const a of agents) { motion[a.kind].p = 0; a.heading = 0.35; a.setState('idle'); }
    },
    start() { if (!running) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); } },
    stop() { running = false; cancelAnimationFrame(raf); },
    renderOnce() { step(0, elapsed); composer.render(0); },
    /** Compiles every shader and draws one frame so the first animated frames don't stall. */
    async warmup() {
      resize();
      try { await renderer.compileAsync(scene, camera); } catch { renderer.compile(scene, camera); }
      api.renderOnce();
    },
    dispose() { api.stop(); io.disconnect(); document.removeEventListener('visibilitychange', onVis); renderer.dispose(); pmrem.dispose(); },
  };
  bubble.position.set(STATIONS.chatter[0] - 0.3, 2.6, STATIONS.chatter[1] + 0.2);
  applyTheme(themeState.k);
  api.finalize();
  resize();
  return api;
}
