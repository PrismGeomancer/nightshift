// Set pieces for the NIGHTSHIFT worksite: split-flap board, punch clock, easel, lamp,
// gate, ⇧ keycap, city skyline, moon/sun, station furniture, dust puffs, speech bubble.
// Every builder returns { group, ...controls }. No textures are downloaded: all are drawn.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three';

const AMBER = '#F9A51C', CREAM = '#FDF7ED', NAVY = '#070B18';
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
const shadowed = (m, cast = true, receive = true) => { m.castShadow = cast; m.receiveShadow = receive; return m; };
const box = (w, h, d, mat, x = 0, y = 0, z = 0) => { const m = shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)); m.position.set(x, y, z); return m; };
const cyl = (rt, rb, h, mat, x = 0, y = 0, z = 0, seg = 16) => { const m = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat)); m.position.set(x, y, z); return m; };

function canvasTex(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return { c, x: c.getContext('2d'), tex };
}
const rr = (x, ctx, X, Y, W, H, R) => { ctx.beginPath(); ctx.roundRect(X, Y, W, H, R); };

// ------------------------------------------------------------------ split-flap board
export const BOARD_ROWS = [
  ['DOODLE', 'MEME', 'POSTED'],
  ['CHATTER', 'X POST', 'LIVE'],
  ['SCOUT', 'TREND SCAN', 'DONE'],
  ['FOREMAN', 'REVIEW', 'PASSED'],
];
const FLAP = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

export function makeBoard() {
  const { c, x, tex } = canvasTex(1024, 400);
  const flips = BOARD_ROWS.map(() => 0); // 0 = pending, 1 = final status
  function draw(t = 0) {
    x.fillStyle = '#0B0F1C'; x.fillRect(0, 0, c.width, c.height);
    x.font = '600 26px GeistMono, ui-monospace, monospace'; x.textBaseline = 'middle';
    x.fillStyle = '#F9A51C'; x.fillText('● NIGHT SHIFT', 34, 34);
    x.fillStyle = '#8D97B5'; x.textAlign = 'right'; x.fillText('00:00', c.width - 34, 34); x.textAlign = 'left';
    const cw = 30, ch = 52, gap = 4;
    const cell = (ch0, X, Y, color) => {
      x.fillStyle = '#151C33'; rr(0, x, X, Y, cw, ch, 4); x.fill();
      x.fillStyle = '#0B0F1C'; x.fillRect(X, Y + ch / 2 - 1, cw, 2);
      x.fillStyle = color; x.font = '600 30px GeistMono, ui-monospace, monospace'; x.textAlign = 'center';
      x.fillText(ch0, X + cw / 2, Y + ch / 2 + 1); x.textAlign = 'left';
    };
    BOARD_ROWS.forEach(([who, job, status], i) => {
      const Y = 76 + i * 78;
      [...who.padEnd(8)].forEach((ch0, k) => cell(ch0, 34 + k * (cw + gap), Y, '#F5F7FF'));
      [...job.padEnd(10)].forEach((ch0, k) => cell(ch0, 330 + k * (cw + gap), Y, '#8D97B5'));
      const p = flips[i];
      const txt = p >= 1 ? status : p <= 0 ? '······' : [...status].map((s, k) => (p * 7 > k ? s : FLAP[Math.floor((t * 37 + k * 7 + i * 3) % FLAP.length)])).join('');
      [...txt.padEnd(6)].forEach((ch0, k) => cell(ch0, 712 + k * (cw + gap), Y, p >= 1 ? '#F9A51C' : '#F5F7FF'));
    });
    tex.needsUpdate = true;
  }
  draw();
  const group = new THREE.Group();
  const frame = box(4.3, 1.9, 0.18, std('#1B2342', { roughness: 0.4, metalness: 0.4 }), 0, 2.15, 0);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 1.6), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.5 }));
  face.position.set(0, 2.15, 0.095);
  group.add(frame, face, box(0.12, 1.3, 0.12, std('#1B2342'), -1.7, 0.65, 0), box(0.12, 1.3, 0.12, std('#1B2342'), 1.7, 0.65, 0));
  return {
    group, face,
    setFlip(i, p, t) { flips[i] = Math.max(0, Math.min(1, p)); draw(t); },
    redraw: draw, flips,
  };
}

// ------------------------------------------------------------------ punch clock
export function makePunchClock() {
  const { c, x, tex } = canvasTex(256, 256);
  let shown = '23:59';
  function draw() {
    x.fillStyle = '#0E1630'; x.fillRect(0, 0, 256, 256);
    x.fillStyle = '#F5F7FF'; x.font = '600 64px GeistMono, ui-monospace, monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(shown, 128, 108);
    x.fillStyle = '#8D97B5'; x.font = '500 20px GeistMono, ui-monospace, monospace'; x.fillText('PUNCH CLOCK', 128, 190);
    tex.needsUpdate = true;
  }
  draw();
  const group = new THREE.Group();
  group.add(cyl(0.06, 0.06, 1.3, std('#2A3150', { metalness: 0.5 }), 0, 0.65, 0));
  group.add(box(0.8, 0.8, 0.36, std('#1B2342', { roughness: 0.35, metalness: 0.3 }), 0, 1.6, 0));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.66), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.6 }));
  face.position.set(0, 1.6, 0.185); group.add(face);
  // "SHIFT START" stamp
  const st = canvasTex(512, 160);
  st.x.strokeStyle = AMBER; st.x.lineWidth = 10; rr(0, st.x, 10, 10, 492, 140, 18); st.x.stroke();
  st.x.fillStyle = AMBER; st.x.font = '700 64px Geist, system-ui, sans-serif'; st.x.textAlign = 'center'; st.x.textBaseline = 'middle';
  st.x.fillText('SHIFT START', 256, 84); st.tex.needsUpdate = true;
  const stamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: st.tex, transparent: true, depthTest: false }));
  stamp.scale.set(1.3, 0.41, 1); stamp.position.set(0.2, 2.35, 0.3); stamp.material.rotation = -0.12; stamp.material.opacity = 0;
  stamp.renderOrder = 10;
  group.add(stamp);
  return { group, stamp, setTime(s) { if (s !== shown) { shown = s; draw(); } } };
}

// ------------------------------------------------------------------ easel (Doodle)
const MEME = [
  '..##....##..',
  '...######...',
  '..########..',
  '.##.####.##.',
  '.##########.',
  '############',
  '#.########.#',
  '#.#......#.#',
  '...##..##...',
];
export function makeEasel() {
  const { c, x, tex } = canvasTex(256, 256);
  let shown = -1;
  function draw(p) {
    const n = Math.round(p * 60);
    if (n === shown) return; shown = n;
    x.fillStyle = '#FBFAF6'; x.fillRect(0, 0, 256, 256);
    const cells = []; MEME.forEach((row, r) => [...row].forEach((ch, k) => ch === '#' && cells.push([k, r])));
    const s = 16, ox = 32, oy = 52;
    cells.slice(0, Math.round(p * cells.length)).forEach(([k, r]) => { x.fillStyle = AMBER; x.fillRect(ox + k * s, oy + r * s, s, s); });
    if (p > 0.85) { x.fillStyle = NAVY; x.fillRect(ox + 4 * s, oy + 3 * s, s, s); x.fillRect(ox + 7 * s, oy + 3 * s, s, s); }
    tex.needsUpdate = true;
  }
  draw(0);
  const wood = std('#C9A66B', { roughness: 0.8 });
  const group = new THREE.Group();
  const leg = (xx, rz, rx = 0) => { const l = box(0.06, 1.9, 0.06, wood, xx, 0.92, 0); l.rotation.z = rz; l.rotation.x = rx; return l; };
  group.add(leg(-0.38, 0.12), leg(0.38, -0.12), leg(0, 0, -0.35));
  const board = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.05), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
  board.position.set(0, 1.4, 0.08); board.rotation.x = -0.08; board.castShadow = true; group.add(board);
  group.add(box(1.1, 0.06, 0.14, wood, 0, 0.86, 0.08));
  return { group, setProgress: draw };
}

// ------------------------------------------------------------------ street lamp
export function makeLamp() {
  const group = new THREE.Group();
  const pole = std('#1B2342', { roughness: 0.35, metalness: 0.6 });
  group.add(cyl(0.07, 0.09, 4.2, pole, 0, 2.1, 0), box(1.0, 0.07, 0.07, pole, -0.45, 4.15, 0));
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: new THREE.Color(AMBER), emissiveIntensity: 0 });
  const head = box(0.5, 0.12, 0.32, pole, -0.9, 4.1, 0);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 10), bulbMat); bulb.position.set(-0.9, 3.98, 0);
  group.add(head, bulb);
  const light = new THREE.SpotLight(0xFFC26B, 0, 16, 0.75, 0.55, 1.4);
  light.position.set(-0.9, 3.9, 0); light.target.position.set(-2.2, 0, 0.6);
  light.castShadow = true; light.shadow.mapSize.set(1024, 1024); light.shadow.bias = -0.0004; light.shadow.radius = 4;
  group.add(light, light.target);
  // visible cone of light
  const coneMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(AMBER), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.3, 3.9, 40, 1, true), coneMat);
  cone.position.set(-1.25, 2.0, 0.15); cone.rotation.z = 0.18;
  group.add(cone);
  return { group, light, bulbMat, cone, set(level) { light.intensity = 38 * level; bulbMat.emissiveIntensity = 7 * level; coneMat.opacity = 0.028 * level; } };
}

// ------------------------------------------------------------------ gate
export function makeGate() {
  const group = new THREE.Group();
  const post = std('#1B2342', { roughness: 0.4, metalness: 0.5 });
  const door = std('#232D52', { roughness: 0.45, metalness: 0.35 });
  group.add(box(0.22, 2.6, 0.22, post, -1.15, 1.3, 0), box(0.22, 2.6, 0.22, post, 1.15, 1.3, 0), box(2.52, 0.22, 0.22, post, 0, 2.6, 0));
  const sign = canvasTex(512, 96);
  sign.x.fillStyle = '#0E1630'; sign.x.fillRect(0, 0, 512, 96); sign.x.fillStyle = AMBER;
  sign.x.font = '600 44px GeistMono, ui-monospace, monospace'; sign.x.textAlign = 'center'; sign.x.textBaseline = 'middle';
  sign.x.fillText('CREW ENTRANCE', 256, 50); sign.tex.needsUpdate = true;
  const s = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.42), new THREE.MeshStandardMaterial({ map: sign.tex, emissiveMap: sign.tex, emissive: 0xffffff, emissiveIntensity: 0.5 }));
  s.position.set(0, 2.98, 0.02); group.add(s, box(2.4, 0.5, 0.06, post, 0, 2.98, -0.04));
  const hinge = (xx, dir) => { const h = new THREE.Group(); h.position.set(xx, 0, 0); const d = box(1.05, 2.2, 0.08, door, dir * 0.53, 1.15, 0); h.add(d);
    for (let k = 0; k < 4; k++) h.add(box(0.04, 2.0, 0.1, std('#2E3A66'), dir * (0.15 + k * 0.25), 1.15, 0)); return h; };
  const left = hinge(-1.05, 1), right = hinge(1.05, -1);
  group.add(left, right);
  return { group, set(open) { left.rotation.y = -open * 1.75; right.rotation.y = open * 1.75; } };
}

// ------------------------------------------------------------------ ⇧ keycap (from the logo)
export function makeKeycap() {
  const group = new THREE.Group();
  const base = shadowed(new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.34, 1.05, 4, 0.16), std(AMBER, { roughness: 0.35 })));
  base.position.set(-0.04, 0.17, 0.06);
  const cap = shadowed(new THREE.Mesh(new RoundedBoxGeometry(1.42, 0.34, 0.98, 4, 0.18), new THREE.MeshPhysicalMaterial({ color: CREAM, roughness: 0.3, clearcoat: 0.8 })));
  cap.position.set(0, 0.4, 0);
  const sh = new THREE.Shape();
  sh.moveTo(0, 0.34); sh.lineTo(0.3, 0.04); sh.lineTo(0.13, 0.04); sh.lineTo(0.13, -0.26); sh.lineTo(-0.13, -0.26); sh.lineTo(-0.13, 0.04); sh.lineTo(-0.3, 0.04); sh.closePath();
  const arrow = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false }), std('#05070d', { roughness: 0.3 }));
  arrow.rotation.x = -Math.PI / 2; arrow.position.set(0, 0.575, 0.04);
  const press = new THREE.Group(); press.add(cap, arrow);
  group.add(base, press);
  group.userData.keycap = true;
  return { group, press, pick: [base, cap, arrow] };
}

// ------------------------------------------------------------------ skyline
export function makeCity() {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x0A1124, roughness: 1 });
  const winMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#FFC66B'), transparent: true, opacity: 0.85 });
  const winGeo = new THREE.PlaneGeometry(0.22, 0.3);
  const wins = [];
  let xx = -34;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  while (xx < 34) {
    const w = 1.6 + rnd() * 3.2, h = 2 + rnd() * 9;
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 2), mat); b.position.set(xx + w / 2, h / 2 - 0.5, -26 - rnd() * 6); group.add(b);
    for (let y = 1; y < h - 1; y += 0.9) for (let k = -w / 2 + 0.4; k < w / 2 - 0.3; k += 0.6) if (rnd() > 0.72) wins.push([b.position.x + k, y - 0.5, b.position.z + 1.01]);
    xx += w + 0.2 + rnd() * 0.8;
  }
  const inst = new THREE.InstancedMesh(winGeo, winMat, wins.length);
  const m4 = new THREE.Matrix4();
  wins.forEach((p, i) => { m4.makeTranslation(p[0], p[1], p[2]); inst.setMatrixAt(i, m4); });
  group.add(inst);
  return { group, set(night) { winMat.opacity = 0.85 * night; mat.color.set(night > 0.5 ? 0x0A1124 : 0xC9D3F0).lerp(new THREE.Color(0xC9D3F0), 1 - night); } };
}

// ------------------------------------------------------------------ moon + sun
function glowTexture(inner, outer = 'rgba(0,0,0,0)') {
  const { x, tex } = canvasTex(256, 256);
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, inner); g.addColorStop(0.35, inner.replace(/[\d.]+\)$/, '0.35)')); g.addColorStop(1, outer);
  x.fillStyle = g; x.fillRect(0, 0, 256, 256); tex.needsUpdate = true; return tex;
}
export function makeSky() {
  const moon = new THREE.Mesh(new THREE.SphereGeometry(1.6, 40, 24), new THREE.MeshStandardMaterial({ color: 0xEEF0FF, emissive: 0xE8ECFF, emissiveIntensity: 1.6, roughness: 1 }));
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(190,205,255,0.9)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.scale.set(14, 14, 1);
  const moonRig = new THREE.Group(); moonRig.add(moon, halo);
  const sun = new THREE.Mesh(new THREE.SphereGeometry(2.1, 32, 20), new THREE.MeshBasicMaterial({ color: 0xFFD27A }));
  const sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,200,110,0.9)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  sunHalo.scale.set(18, 18, 1);
  const sunRig = new THREE.Group(); sunRig.add(sun, sunHalo);
  return { moonRig, halo, sunRig, sunHalo };
}

// ------------------------------------------------------------------ station furniture
export function makeStation(kind) {
  const group = new THREE.Group();
  const mat = std('#2A3458', { roughness: 0.45, metalness: 0.2 });
  const wood = std('#C9A66B', { roughness: 0.8 });
  const rug = new THREE.Mesh(new THREE.CircleGeometry(0.85, 40), new THREE.MeshStandardMaterial({ color: 0x1B2546, roughness: 0.9 }));
  rug.rotation.x = -Math.PI / 2; rug.position.y = 0.012; rug.receiveShadow = true; group.add(rug);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 0.85, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(AMBER), transparent: true, opacity: 0.6 }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.016; group.add(ring);
  const extra = {};
  if (kind === 'builder') {
    group.add(box(1.3, 0.06, 0.7, wood, 0, 0.78, 0.55));
    for (const sx of [-0.58, 0.58]) for (const sz of [0.27, 0.83]) group.add(box(0.06, 0.76, 0.06, wood, sx, 0.38, sz));
    const lap = new THREE.Group(); lap.position.set(0, 0.82, 0.5); lap.rotation.y = Math.PI;
    lap.add(box(0.5, 0.025, 0.34, std('#2A3150', { metalness: 0.6, roughness: 0.3 })));
    const scr = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.33, 0.02), new THREE.MeshStandardMaterial({ color: 0x0b1020, emissive: 0xFFD27A, emissiveIntensity: 0 }));
    scr.position.set(0, 0.17, -0.17); scr.rotation.x = -0.25; lap.add(scr); group.add(lap); extra.screen = scr.material;
  } else if (kind === 'reel') {
    group.add(cyl(0.03, 0.03, 1.7, mat, -0.6, 0.85, 0.2));
    const ringLight = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.05, 12, 40), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0 }));
    ringLight.position.set(-0.6, 1.8, 0.2); ringLight.rotation.y = 0.6; group.add(ringLight); extra.ring = ringLight.material;
  } else if (kind === 'scout') {
    for (let k = 0; k < 3; k++) { const l = cyl(0.025, 0.025, 1.3, mat, 0, 0.62, 0); l.rotation.z = 0.25; l.rotation.y = (k * Math.PI * 2) / 3; l.position.set(Math.sin(k * 2.09) * 0.16, 0.62, Math.cos(k * 2.09) * 0.16 + 0.55); group.add(l); }
    const scope = new THREE.Group(); scope.position.set(0, 1.28, 0.55);
    scope.add(cyl(0.07, 0.1, 0.55, std('#1B2342', { metalness: 0.5 }), 0, 0, 0).rotateX(Math.PI / 2 - 0.2));
    group.add(scope); extra.scope = scope;
  } else if (kind === 'foreman') {
    group.add(shadowed(new THREE.Mesh(new RoundedBoxGeometry(0.8, 0.6, 0.6, 2, 0.05), wood)).translateY(0.3).translateZ(0.6));
  } else if (kind === 'chatter') {
    group.add(shadowed(new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.22, 0.9, 2, 0.06), std('#C9A66B'))).translateY(0.11));
  }
  return { group, ...extra };
}

// ------------------------------------------------------------------ speech bubble
export function makeBubble(text = 'posted ✓') {
  const { x, tex } = canvasTex(320, 140);
  x.fillStyle = AMBER; rr(0, x, 6, 6, 308, 100, 50); x.fill();
  x.beginPath(); x.moveTo(70, 100); x.lineTo(54, 134); x.lineTo(104, 100); x.fill();
  x.fillStyle = '#0A1022'; x.font = '700 44px Geist, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, 160, 58); tex.needsUpdate = true;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  s.scale.set(1.15, 0.5, 1); s.renderOrder = 11; s.material.opacity = 0;
  return s;
}

// ------------------------------------------------------------------ dust puffs
export function makeDust(max = 40) {
  const tex = glowTexture('rgba(200,210,235,0.75)');
  const pool = [];
  const group = new THREE.Group();
  for (let i = 0; i < max; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0 }));
    s.visible = false; group.add(s); pool.push({ s, age: 1 });
  }
  let next = 0;
  return {
    group,
    puff(pos) { const p = pool[next++ % max]; p.age = 0; p.s.visible = true; p.s.position.copy(pos); p.s.position.y = 0.08; },
    update(dt) {
      for (const p of pool) {
        if (!p.s.visible) continue;
        p.age += dt / 0.7;
        if (p.age >= 1) { p.s.visible = false; continue; }
        const k = p.age; p.s.scale.setScalar(0.25 + k * 0.7); p.s.material.opacity = 0.5 * (1 - k); p.s.position.y += dt * 0.25;
      }
    },
  };
}
