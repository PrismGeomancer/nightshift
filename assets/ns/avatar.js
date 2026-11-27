// Deterministic pixel creature for a ticker (same ticker → same art). Pure: no DOM.
// cells: 0 = empty, 1 = body, 2 = eye. palette: [background, body, eye].
const COLORS = ['#F9A51C', '#2F6BFF', '#FF6B5C', '#C04BD6', '#14A3B8', '#7A5CFF', '#E8A317', '#4ADE80', '#E2465F'];

function fnv1a(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}
function mulberry32(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** @returns {{palette: string[], cells: number[]}} */
export function pixelAvatar(ticker, size = 8) {
  const key = String(ticker || '').trim().toUpperCase() || 'NIGHTSHIFT';
  const h = fnv1a(key);
  const rnd = mulberry32(h);
  const body = COLORS[h % COLORS.length];
  const half = Math.ceil(size / 2);
  const cells = new Array(size * size).fill(0);
  const set = (r, c, v) => { cells[r * size + c] = v; cells[r * size + (size - 1 - c)] = v; };
  for (let r = 1; r < size - 1; r++) {
    for (let c = 0; c < half; c++) {
      const centre = c >= half - 2;                         // the two middle columns always form a body
      const rowBias = r >= 2 && r <= size - 3 ? 0.62 : 0.3;  // fuller torso, sparse ears/feet
      if (centre ? r >= 2 : rnd() < rowBias * (c / half + 0.35)) set(r, c, 1);
    }
  }
  const eyeRow = Math.max(2, Math.floor(size * 0.4));
  const eyeCol = Math.max(0, half - 2 - (size >= 10 ? 1 : 0));
  set(eyeRow - 1, eyeCol, 1); set(eyeRow, eyeCol, 2); set(eyeRow + 1, eyeCol, 1);
  set(eyeRow, Math.max(0, eyeCol - 1), 1);
  return { palette: [`${body}24`, body, '#0A1022'], cells };
}

/** The avatar as an inline SVG string (same look as the site's pixel art). */
export function avatarSvg(ticker, size = 10) {
  const { palette, cells } = pixelAvatar(ticker, size);
  let rects = `<rect width="${size}" height="${size}" fill="${palette[0]}"/>`;
  cells.forEach((v, i) => { if (v) rects += `<rect x="${i % size}" y="${Math.floor(i / size)}" width="1" height="1" fill="${palette[v]}"/>`; });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges">${rects}</svg>`;
}

/** Draws the avatar into a canvas context at (x, y) with pixel size `px`. */
export function drawAvatar(ctx, ticker, x, y, px, size = 10) {
  const { palette, cells } = pixelAvatar(ticker, size);
  ctx.fillStyle = palette[0]; ctx.fillRect(x, y, px * size, px * size);
  cells.forEach((v, i) => { if (v) { ctx.fillStyle = palette[v]; ctx.fillRect(x + (i % size) * px, y + Math.floor(i / size) * px, px, px); } });
}
