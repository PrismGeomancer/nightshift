// The NIGHTSHIFT crew as procedural three.js toy figures.
// Glossy white head with black pill eyes, navy body, amber hi-vis vest with white reflective
// stripes, black limbs, sphere hands, one identity accessory each. Motion is code-driven:
// run / brake / idle / action, advanced by update(dt, t).
import * as THREE from 'three';

export const CREW = ['foreman', 'scout', 'doodle', 'reel', 'chatter', 'builder'];
export const CREW_INFO = {
  foreman: { name: 'Foreman', role: 'Team lead', doing: 'Reviewing tonight’s posts' },
  scout:   { name: 'Scout',   role: 'Research',  doing: 'Scanning trends' },
  doodle:  { name: 'Doodle',  role: 'Memes',     doing: 'Drawing a meme' },
  reel:    { name: 'Reel',    role: 'Video',     doing: 'Recording the daily video' },
  chatter: { name: 'Chatter', role: 'X posts',   doing: 'Posting on X' },
  builder: { name: 'Builder', role: 'Web',       doing: 'Shipping the site' },
};

const AMBER = 0xF9A51C, NAVY = 0x0E1630, INK = 0x0A0D16, CORAL = 0xFF6B5C;

// Shared geometry + materials (one set for the whole crew).
let M = null;
function mats() {
  if (M) return M;
  const phys = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.25, ...o });
  M = {
    head: phys(0xE9ECF5, { roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.1 }),
    hand: phys(0xE9ECF5, { roughness: 0.28, clearcoat: 1 }),
    eye: new THREE.MeshStandardMaterial({ color: 0x05070d, roughness: 0.2 }),
    body: phys(NAVY, { roughness: 0.55, clearcoat: 0.2 }),
    vest: new THREE.MeshStandardMaterial({ color: 0xF08C00, roughness: 0.6 }),
    stripe: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, emissive: 0xffffff, emissiveIntensity: 0.35 }),
    limb: phys(INK, { roughness: 0.4, clearcoat: 0.5 }),
    amber: phys(AMBER, { roughness: 0.3, clearcoat: 1 }),
    navy: phys(0x1B2750, { roughness: 0.45 }),
    coral: phys(CORAL, { roughness: 0.6, clearcoat: 0.1 }),
    white: phys(0xF2F4FA, { roughness: 0.5 }),
    wood: new THREE.MeshStandardMaterial({ color: 0xC9A66B, roughness: 0.8 }),
    paper: new THREE.MeshStandardMaterial({ color: 0xFAFAF5, roughness: 0.9 }),
    metal: new THREE.MeshStandardMaterial({ color: 0x2A3150, roughness: 0.35, metalness: 0.6 }),
    rec: new THREE.MeshStandardMaterial({ color: 0xff2b2b, emissive: 0xff2b2b, emissiveIntensity: 2 }),
    screen: new THREE.MeshStandardMaterial({ color: 0x0b1020, emissive: 0xFFD27A, emissiveIntensity: 0.8 }),
  };
  return M;
}

const mesh = (geo, mat, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = false;
  return m;
};
const pivot = (x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); return g; };

/** Builds the accessory for one crew member. Returns {hat?, held?, hand: 'L'|'R'}. */
function accessory(kind, m) {
  const g = {};
  if (kind === 'foreman') {
    const hat = new THREE.Group();
    hat.add(mesh(new THREE.SphereGeometry(0.43, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), m.amber, 0, 0.02, 0));
    hat.add(mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.04, 40), m.amber, 0, 0.02, 0.04));
    hat.add(mesh(new THREE.BoxGeometry(0.08, 0.06, 0.62), m.amber, 0, 0.4, 0));
    g.hat = hat;
    const board = new THREE.Group();
    board.add(mesh(new THREE.BoxGeometry(0.3, 0.4, 0.03), m.wood));
    board.add(mesh(new THREE.BoxGeometry(0.24, 0.3, 0.012), m.paper, 0, -0.02, 0.02));
    board.add(mesh(new THREE.BoxGeometry(0.12, 0.04, 0.04), m.metal, 0, 0.19, 0.01));
    g.held = board; g.hand = 'L';
  } else if (kind === 'scout') {
    const hat = new THREE.Group();
    hat.add(mesh(new THREE.SphereGeometry(0.42, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2.2), m.navy, 0, 0.04, 0));
    const visor = mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.03, 32, 1, false, -Math.PI / 2, Math.PI), m.navy, 0, 0.08, 0.3);
    hat.add(visor);
    g.hat = hat;
    const bino = new THREE.Group();
    bino.add(mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.18, 16), m.limb, -0.07, 0, 0));
    bino.add(mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.18, 16), m.limb, 0.07, 0, 0));
    bino.rotation.x = Math.PI / 2;
    g.held = bino; g.hand = 'R';
  } else if (kind === 'doodle') {
    const hat = mesh(new THREE.SphereGeometry(0.36, 32, 16), m.coral, 0.06, 0.12, 0);
    hat.scale.set(1.15, 0.32, 1.1); hat.rotation.z = -0.25;
    const g2 = new THREE.Group(); g2.add(hat); g2.add(mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.08, 8), m.coral, 0.06, 0.25, 0));
    g.hat = g2;
    const brush = new THREE.Group();
    brush.add(mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.42, 10), m.wood));
    brush.add(mesh(new THREE.ConeGeometry(0.035, 0.09, 12), m.amber, 0, 0.25, 0));
    g.held = brush; g.hand = 'R';
  } else if (kind === 'reel') {
    const hat = new THREE.Group();
    const band = mesh(new THREE.TorusGeometry(0.44, 0.035, 10, 40, Math.PI), m.limb, 0, 0, 0);
    band.rotation.z = 0; hat.add(band);
    hat.add(mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 24), m.limb, -0.44, -0.02, 0).rotateZ(Math.PI / 2));
    hat.add(mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 24), m.limb, 0.44, -0.02, 0).rotateZ(Math.PI / 2));
    g.hat = hat; g.hatY = -0.15;
    const cam = new THREE.Group();
    cam.add(mesh(new THREE.BoxGeometry(0.26, 0.18, 0.18), m.limb));
    cam.add(mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.12, 16), m.metal, 0, 0, 0.14).rotateX(Math.PI / 2));
    const rec = mesh(new THREE.SphereGeometry(0.022, 10, 8), m.rec, 0.09, 0.07, 0.09); cam.add(rec); cam.userData.rec = rec;
    g.held = cam; g.hand = 'R';
  } else if (kind === 'chatter') {
    const mega = new THREE.Group();
    const cone = mesh(new THREE.CylinderGeometry(0.16, 0.05, 0.38, 24, 1, true), m.white);
    cone.material = m.white.clone(); cone.material.side = THREE.DoubleSide;
    cone.rotation.x = -Math.PI / 2; mega.add(cone);
    mega.add(mesh(new THREE.TorusGeometry(0.16, 0.018, 8, 28), m.amber, 0, 0, 0.19));
    mega.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.14, 10), m.limb, 0, -0.09, -0.08));
    g.held = mega; g.hand = 'R';
  } else if (kind === 'builder') {
    const hat = new THREE.Group();
    const cap = mesh(new THREE.SphereGeometry(0.43, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), m.amber, 0, 0.02, 0);
    cap.scale.y = 1.05; hat.add(cap);
    hat.add(mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.12, 36), m.white, 0, 0.04, 0));
    hat.add(mesh(new THREE.SphereGeometry(0.09, 16, 12), m.white, 0, 0.47, 0));
    g.hat = hat;
    const lap = new THREE.Group();
    lap.add(mesh(new THREE.BoxGeometry(0.36, 0.02, 0.24), m.metal));
    const scr = mesh(new THREE.BoxGeometry(0.36, 0.24, 0.015), m.screen, 0, 0.12, -0.12); scr.rotation.x = -0.25; lap.add(scr);
    g.held = lap; g.hand = 'L';
  }
  return g;
}

/**
 * @param {string} kind one of CREW
 * @returns {{root: THREE.Group, kind: string, info: object, setState(s:string):void, update(dt:number,t:number):void,
 *            setTheme(theme:string):void, heading:number, onFootfall:null|function, parts:object}}
 */
export function createAgent(kind) {
  const m = mats();
  const root = new THREE.Group(); root.name = kind;
  const body = new THREE.Group(); root.add(body);           // bob / lean / squash
  // torso
  const torso = new THREE.Group(); torso.position.y = 0.95; body.add(torso);
  torso.add(mesh(new THREE.CapsuleGeometry(0.3, 0.32, 8, 20), m.body, 0, 0, 0));
  const vest = mesh(new THREE.CylinderGeometry(0.325, 0.345, 0.46, 28, 1, true), m.vest, 0, -0.02, 0);
  vest.material = m.vest; torso.add(vest);
  for (const y of [-0.12, 0.06]) torso.add(mesh(new THREE.TorusGeometry(0.335 + (y < 0 ? 0.004 : 0), 0.022, 6, 40), m.stripe, 0, y, 0).rotateX(Math.PI / 2));
  // head
  const neck = pivot(0, 1.36, 0); body.add(neck);
  const head = mesh(new THREE.SphereGeometry(0.42, 40, 28), m.head, 0, 0.3, 0); head.scale.set(1, 0.92, 0.96); neck.add(head);
  const eyes = new THREE.Group(); eyes.position.set(0, 0.32, 0.36); neck.add(eyes);
  const eyeL = mesh(new THREE.CapsuleGeometry(0.05, 0.09, 6, 12), m.eye, -0.14, 0, 0);
  const eyeR = mesh(new THREE.CapsuleGeometry(0.05, 0.09, 6, 12), m.eye, 0.14, 0, 0);
  eyes.add(eyeL, eyeR);
  // limbs (pivots at shoulders / hips)
  const limb = (len) => mesh(new THREE.CapsuleGeometry(0.075, len, 6, 12), m.limb, 0, -len / 2 - 0.02, 0);
  const armL = pivot(-0.4, 1.14, 0), armR = pivot(0.4, 1.14, 0);
  armL.add(limb(0.38)); armR.add(limb(0.38));
  const handL = mesh(new THREE.SphereGeometry(0.1, 20, 14), m.hand, 0, -0.5, 0); armL.add(handL);
  const handR = mesh(new THREE.SphereGeometry(0.1, 20, 14), m.hand, 0, -0.5, 0); armR.add(handR);
  armL.rotation.z = 0.12; armR.rotation.z = -0.12;
  const legL = pivot(-0.15, 0.62, 0), legR = pivot(0.15, 0.62, 0);
  legL.add(limb(0.38)); legR.add(limb(0.38));
  const foot = () => { const f = mesh(new THREE.CapsuleGeometry(0.085, 0.1, 6, 12), m.limb, 0, -0.56, 0.05); f.rotation.x = Math.PI / 2; return f; };
  legL.add(foot()); legR.add(foot());
  body.add(armL, armR, legL, legR);
  // accessory
  const acc = accessory(kind, m);
  if (acc.hat) { acc.hat.position.y = 0.52 + (acc.hatY || 0); neck.add(acc.hat); }
  if (acc.held) {
    const hand = acc.hand === 'L' ? handL : handR;
    acc.held.position.set(0, -0.06, 0.14);
    hand.add(acc.held);
  }

  let state = 'idle', stateT = 0, phase = Math.random() * 6, blinkAt = 1 + Math.random() * 3, lookAt = 2 + Math.random() * 4, lookYaw = 0;
  let speed = 0; // run intensity 0..1, eased
  let lastStep = 0;
  const seed = CREW.indexOf(kind) * 1.37;
  const agent = {
    root, kind, info: CREW_INFO[kind], heading: 0, bank: 0, onFootfall: null,
    parts: { body, torso, neck, head, eyes, armL, armR, legL, legR, handL, handR, held: acc.held },
    setState(s) { if (s !== state) { state = s; stateT = 0; } },
    get state() { return state; },
    setTheme(theme) {
      const night = theme !== 'day';
      m.stripe.emissiveIntensity = night ? 0.3 : 0.08;
    },
    update(dt, t) {
      stateT += dt;
      const target = state === 'run' ? 1 : 0;
      speed += (target - speed) * Math.min(1, dt * (state === 'brake' ? 5 : 8));
      // --- run cycle (blended by speed) ---
      phase += dt * (6 + 5.5 * speed);
      const s = Math.sin(phase), c = Math.cos(phase);
      const swing = 0.95 * speed;
      legL.rotation.x = s * swing; legR.rotation.x = -s * swing;
      const bob = Math.abs(Math.sin(phase)) * 0.12 * speed;            // 2 bobs per stride
      const step = Math.sign(Math.sin(phase));
      if (speed > 0.5 && step !== lastStep) { lastStep = step; agent.onFootfall?.(agent, step); }
      const footfall = Math.max(0, 1 - Math.abs(Math.sin(phase)) * 6) * speed; // squash near contact
      // --- idle / action layers ---
      const idle = 1 - speed;
      const breathe = Math.sin(t * 2.1 + seed) * 0.012 * idle;
      body.position.y = bob + breathe;
      body.scale.set(1 + footfall * 0.04, 1 - footfall * 0.06 + breathe * 0.5, 1 + footfall * 0.04);
      body.rotation.x = 0.28 * speed - (state === 'brake' ? 0.22 * Math.exp(-stateT * 5) : 0);
      body.rotation.z = Math.sin(t * 0.9 + seed) * 0.03 * idle + agent.bank * speed;
      armL.rotation.x = -s * 0.9 * speed; armR.rotation.x = s * 0.9 * speed;
      armL.rotation.z = 0.12 + 0.1 * speed; armR.rotation.z = -0.12 - 0.1 * speed;
      // blink + look-around
      if (t > blinkAt) { blinkAt = t + 2.5 + Math.random() * 3; agent._blink = t; }
      const b = agent._blink ? Math.max(0, 1 - Math.abs(t - agent._blink - 0.07) / 0.07) : 0;
      eyes.scale.y = 1 - 0.9 * b;
      if (t > lookAt) { lookAt = t + 3 + Math.random() * 4; lookYaw = (Math.random() - 0.5) * 0.9; }
      const yawGoal = state === 'idle' ? lookYaw : 0;
      neck.rotation.y += (yawGoal - neck.rotation.y) * Math.min(1, dt * 3);
      neck.rotation.x = 0.06 * speed + Math.sin(t * 1.7 + seed) * 0.02 * idle;
      if (state === 'action') act(kind, agent, t, stateT);
      else if (acc.held?.userData.rec) acc.held.userData.rec.visible = true;
    },
  };
  return agent;
}

/** One looping station action per crew member (layered over idle). */
function act(kind, a, t, k) {
  const { armL, armR, neck, held, body } = a.parts;
  const e = Math.min(1, k * 3); // ease in
  if (kind === 'doodle') {          // brush strokes
    armR.rotation.x = -1.2 * e + Math.sin(t * 7) * 0.25 * e;
    armR.rotation.z = -0.3 + Math.cos(t * 7) * 0.2 * e;
    neck.rotation.z = Math.sin(t * 1.5) * 0.08;
  } else if (kind === 'reel') {     // filming, REC light blinking
    armR.rotation.x = -1.45 * e; armL.rotation.x = -1.2 * e; armL.rotation.z = 0.5 * e;
    if (held?.userData.rec) held.userData.rec.visible = Math.sin(t * 6) > 0;
    body.rotation.y = Math.sin(t * 0.8) * 0.15 * e;
  } else if (kind === 'builder') {  // typing
    armL.rotation.x = -0.9 * e + Math.sin(t * 18) * 0.06 * e;
    armR.rotation.x = -0.9 * e + Math.sin(t * 18 + 1.4) * 0.06 * e;
    neck.rotation.x = 0.22 * e;
  } else if (kind === 'scout') {    // panning with binoculars
    armR.rotation.x = -1.6 * e; armL.rotation.x = -1.5 * e; armL.rotation.z = -0.35 * e;
    body.rotation.y = Math.sin(t * 0.7) * 0.6 * e;
  } else if (kind === 'chatter') {  // megaphone bob
    armR.rotation.x = -1.5 * e + Math.sin(t * 5) * 0.12 * e;
    armL.rotation.z = 0.5 + Math.sin(t * 5 + 1) * 0.3 * e;
    body.position.y += Math.abs(Math.sin(t * 5)) * 0.03 * e;
  } else if (kind === 'foreman') {  // clipboard + stamp
    armL.rotation.x = -1.1 * e;
    const stamp = Math.max(0, Math.sin(t * 2.4));
    armR.rotation.x = -0.6 * e - stamp ** 6 * 0.7 * e;
    neck.rotation.x = 0.18 * e;
  }
}
