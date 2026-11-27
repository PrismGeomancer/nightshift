// Crew preview (/crew#preview): type a coin name and ticker (optionally pick an image, which
// never leaves the browser) and see the six example tiles made for it, then download a
// 1200×630 share card drawn on a canvas.
import { avatarSvg, drawAvatar } from './avatar.js';
export { pixelAvatar } from './avatar.js';

const CREW = [['foreman', 'Foreman'], ['scout', 'Scout'], ['doodle', 'Doodle'], ['reel', 'Reel'], ['chatter', 'Chatter'], ['builder', 'Builder']];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cleanTicker = (v) => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
const ICON = {
  x: '<svg class="x" viewBox="0 0 24 24" fill="currentColor"><path d="M17.8 3h3.1l-6.8 7.7 8 10.3h-6.2l-4.9-6.3L5.4 21H2.3l7.3-8.3L2 3h6.4l4.4 5.8L17.8 3Zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5Z"/></svg>',
  reply: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 12a8 8 0 1 1 3.3 6.5L4 20l1.2-3.6A8 8 0 0 1 4 12Z"/></svg>',
  rt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m17 2 3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12"/><path d="m7 22-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/></svg>',
  like: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/></svg>',
  views: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  trend: '<svg class="spark" viewBox="0 0 120 32" fill="none" stroke="currentColor" stroke-width="2"><path d="M0 28 L20 24 L40 26 L60 16 L80 18 L100 8 L120 4"/></svg>',
};

/** Downscales an image to size×size and returns the small canvas (crisp when scaled up). */
export function pixelateImage(img, size = 16) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d');
  const s = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
  const sx = ((img.naturalWidth || img.width) - s) / 2, sy = ((img.naturalHeight || img.height) - s) / 2;
  x.imageSmoothingQuality = 'high';
  x.drawImage(img, sx, sy, s, s, 0, 0, size, size);
  return c;
}

function art(coin) {
  return coin.imageUrl ? `<img class="ns-pix" src="${coin.imageUrl}" alt="">` : avatarSvg(coin.ticker || 'COIN', 10);
}

function by(kind, name, what) {
  return `<footer class="by"><div class="ava"><img alt="" src="/nightshift/assets/ns/portraits/${kind}.png"></div><b>${name}</b><span>${what}</span></footer>`;
}

function tiles(coin) {
  const T = esc(coin.ticker || 'COIN'), N = esc(coin.name || 'Your coin'), slug = esc((coin.ticker || 'coin').toLowerCase());
  const a = art(coin);
  return `
  <article class="tile t-meme"><div class="stage"><div class="swap"><div class="meme" style="--c:#F9A51C"><div class="cap">${N} never logs off</div><div class="art">${a}</div><div class="tag">$${T} · meme #1</div></div></div></div>${by('doodle', 'Doodle', 'meme')}</article>
  <article class="tile t-post"><div class="stage"><div class="swap"><div class="post"><div class="ph"><div class="pa">${a}</div><div><b>${N}</b> <span>@${slug}_coin · now</span></div>${ICON.x}</div>
    <p>gm. the night shift is on for $${T}. you can sleep.</p>
    <div class="pm"><span>${ICON.reply}24</span><span>${ICON.rt}61</span><span>${ICON.like}208</span><span>${ICON.views}6.4K</span></div></div></div></div>${by('chatter', 'Chatter', 'post on X')}</article>
  <article class="tile t-video"><div class="stage"><div class="swap"><div class="video" style="--c:#F9A51C"><div class="frame"><span class="vl">Daily video · $${T}</span><div class="vart">${a}</div><div class="cc" data-sub="${T}">${N} on the night shift</div><span class="dur">0:15</span><div class="prog"><i></i></div></div></div></div></div>${by('reel', 'Reel', 'daily video')}</article>
  <article class="tile t-trend"><div class="stage"><div class="swap"><div class="trend"><small>Trending on X</small><b>#nightshift</b> ${ICON.trend}<div class="tm"><span class="up">+64%</span> in the last hour · angle for $${T}: <em>late-night posters</em></div></div></div></div>${by('scout', 'Scout', 'trend')}</article>
  <article class="tile t-site"><div class="stage"><div class="swap"><div class="site" style="--c:#F9A51C"><div class="browser"><div class="chrome"><i></i><i></i><i></i><span>prismgeomancer.github.io/nightshift/${slug}</span></div>
    <div class="pg"><div class="nv b" style="--d:.1s"><div class="lg">${a}</div>$${T}<u></u><u></u><em>Buy</em></div>
    <div class="hr"><div><h4 class="b" style="--d:.35s">${N}</h4><div class="ln b" style="--d:.55s;width:92%"></div><div class="ln b" style="--d:.65s;width:70%"></div><span class="cta b" style="--d:.85s"></span></div><div class="ha b" style="--d:.45s">${a}</div></div></div></div></div></div></div>${by('builder', 'Builder', 'coin site')}</article>
  <article class="tile t-review"><div class="stage"><div class="swap"><div class="review">
    <div class="ri"><div class="thumb">${a}</div><div><b>Meme #1</b><small>$${T}</small></div><span class="st ok" style="--d:0.3s">Approved</span></div>
    <div class="ri"><div class="thumb">${a}</div><div><b>X post</b><small>$${T}</small></div><span class="st ok" style="--d:0.75s">Approved</span></div>
    <div class="ri"><div class="thumb">${a}</div><div><b>Site banner</b><small>$${T}</small></div><span class="st ok" style="--d:1.2s">Approved</span></div></div></div></div>${by('foreman', 'Foreman', 'sign-offs')}</article>`;
}

const loadImg = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

/** Draws the 1200×630 share card. assets = { logo: Image, portraits: Image[6], pixel?: canvas }. */
export function drawShareCard(ctx, coin, assets) {
  const W = 1200, H = 630;
  ctx.fillStyle = '#070B18'; ctx.fillRect(0, 0, W, H);
  let g = ctx.createRadialGradient(930, 300, 0, 930, 300, 520);
  g.addColorStop(0, 'rgba(249,165,28,0.22)'); g.addColorStop(1, 'rgba(249,165,28,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(245,247,255,0.08)';
  for (let x = 14; x < W; x += 28) for (let y = 14; y < H; y += 28) ctx.fillRect(x, y, 1.6, 1.6);
  // brand
  if (assets.logo) ctx.drawImage(assets.logo, 64, 52, 56, 53);
  ctx.fillStyle = '#F5F7FF'; ctx.font = '600 30px Geist, system-ui, sans-serif'; ctx.textBaseline = 'middle';
  ctx.fillText('NIGHTSHIFT', 136, 80);
  ctx.fillStyle = '#8D97B5'; ctx.font = '400 20px GeistMono, ui-monospace, monospace'; ctx.textAlign = 'right';
  ctx.fillText('prismgeomancer.github.io/nightshift', W - 64, 80); ctx.textAlign = 'left';
  // coin
  const ax = 64, ay = 150, as = 200;
  ctx.save(); ctx.beginPath(); ctx.roundRect(ax, ay, as, as, 36); ctx.clip();
  if (assets.pixel) { ctx.imageSmoothingEnabled = false; ctx.drawImage(assets.pixel, ax, ay, as, as); }
  else drawAvatar(ctx, coin.ticker || 'COIN', ax, ay, as / 10, 10);
  ctx.restore();
  ctx.strokeStyle = '#F9A51C'; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(ax, ay, as, as, 36); ctx.stroke();
  const fit = (text, size, max) => { let s = size; ctx.font = `600 ${s}px Geist, system-ui, sans-serif`; while (ctx.measureText(text).width > max && s > 28) { s -= 2; ctx.font = `600 ${s}px Geist, system-ui, sans-serif`; } };
  ctx.fillStyle = '#F5F7FF'; fit(coin.name, 76, W - 360 - 64); ctx.textBaseline = 'alphabetic';
  ctx.fillText(coin.name, 300, 232);
  ctx.fillStyle = '#F9A51C'; ctx.font = '500 34px GeistMono, ui-monospace, monospace';
  ctx.fillText('$' + coin.ticker, 302, 284);
  ctx.fillStyle = '#F5F7FF'; ctx.font = '500 34px Geist, system-ui, sans-serif';
  ctx.fillText('On the night shift', 302, 340);
  // crew
  const size = 118, gap = 28, total = 6 * size + 5 * gap, x0 = (W - total) / 2, y0 = 404;
  CREW.forEach(([, name], i) => {
    const x = x0 + i * (size + gap);
    ctx.fillStyle = '#0E1630'; ctx.beginPath(); ctx.roundRect(x, y0, size, size, 24); ctx.fill();
    const img = assets.portraits?.[i];
    if (img) ctx.drawImage(img, x + 4, y0 + 4, size - 8, size - 8);
    ctx.fillStyle = '#8D97B5'; ctx.font = '500 15px GeistMono, ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(name.toUpperCase(), x + size / 2, y0 + size + 28); ctx.textAlign = 'left';
  });
}

/** Mounts section#preview into `container` (before `before`). */
export function mountCrewPreview(container, { before = null } = {}) {
  const sec = document.createElement('section');
  sec.id = 'preview'; sec.className = 'ns-preview';
  sec.innerHTML = `<div class="sh"><div><div class="label">Preview your crew</div><h2>Put your coin<br>on the board.</h2></div>
      <p>Type a name and a ticker and see what the six would hand in tonight. Your image stays in your browser.</p></div>
    <form class="ns-pv-form panel" novalidate>
      <label><span>Coin name</span><input id="ns-pv-name" maxlength="40" autocomplete="off" placeholder="Mochi Cat"></label>
      <label><span>Ticker</span><input id="ns-pv-ticker" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="MOCHI"></label>
      <label class="ns-pv-file"><span>Image (optional)</span><input id="ns-pv-image" type="file" accept="image/*"></label>
      <button type="button" class="btn solid ns-pv-dl" disabled>Download share card</button>
    </form>
    <div class="bento ns-pv-bento"></div>`;
  container.insertBefore(sec, before || container.firstChild);

  const name = sec.querySelector('#ns-pv-name'), tick = sec.querySelector('#ns-pv-ticker'), file = sec.querySelector('#ns-pv-image');
  const bento = sec.querySelector('.ns-pv-bento'), dl = sec.querySelector('.ns-pv-dl');
  const coin = { name: '', ticker: '', imageUrl: null, pixel: null };
  const render = () => {
    coin.name = name.value.trim(); coin.ticker = cleanTicker(tick.value);
    bento.innerHTML = tiles(coin);
    dl.disabled = !coin.name;
  };
  name.addEventListener('input', render);
  tick.addEventListener('input', () => { const v = cleanTicker(tick.value); if (v !== tick.value) tick.value = v; render(); });
  file.addEventListener('change', async () => {
    const f = file.files?.[0];
    if (!f || !f.type.startsWith('image/')) return;
    const url = URL.createObjectURL(f);            // local only: nothing is uploaded
    try {
      const img = await loadImg(url);
      coin.pixel = pixelateImage(img, 16);
      const blob = await new Promise((ok) => coin.pixel.toBlob(ok, 'image/png'));
      if (coin.imageUrl) URL.revokeObjectURL(coin.imageUrl);
      coin.imageUrl = URL.createObjectURL(blob);
    } finally { URL.revokeObjectURL(url); }
    render();
  });
  dl.addEventListener('click', async () => {
    if (!coin.name) return;
    dl.disabled = true;
    try {
      await Promise.all(['600 76px Geist', '500 34px Geist', '500 34px GeistMono'].map((f) => document.fonts?.load(f).catch(() => {})));
      const [logo, ...portraits] = await Promise.all(['/nightshift/logo-white.svg', ...CREW.map(([k]) => `/nightshift/assets/ns/portraits/${k}.png`)].map((s) => loadImg(s).catch(() => null)));
      const c = document.createElement('canvas'); c.width = 1200; c.height = 630;
      drawShareCard(c.getContext('2d'), { name: coin.name, ticker: coin.ticker || 'COIN' }, { logo, portraits, pixel: coin.pixel });
      const blob = await new Promise((ok) => c.toBlob(ok, 'image/png'));
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = `nightshift-${(coin.ticker || 'coin').toLowerCase()}.png`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    } finally { dl.disabled = !coin.name; }
  });
  render();
  if (location.hash === '#preview') requestAnimationFrame(() => sec.scrollIntoView({ block: 'start' }));
  return sec;
}
