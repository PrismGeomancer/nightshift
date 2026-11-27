// "Check my coin": paste a Solana mint (or a pump.fun / DexScreener link) and see whether its
// crew would be on shift. Live data from DexScreener; states: idle, invalid, loading, notfound,
// error, result (exposed as data-state on #ns-check).
import { parseMintInput, lookupCoin, pairStats, shiftStatus } from './dex.js';
import { fmtUsd, fmtPct, fmtAge } from './format.js';
import { THRESHOLD_USD } from './config.js';
import { countUp } from './motion.js';
import { prefersReducedMotion } from './theme.js';
import { avatarSvg } from './avatar.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = (u) => (/^https:\/\//.test(u || '') ? u : null);

const MSG = {
  idle: '',
  invalid: "That isn't a Solana mint address. Paste the mint, or a pump.fun or DexScreener link.",
  loading: 'Checking DexScreener…',
  notfound: 'DexScreener has no trading pair for that address yet.',
  error: "Couldn't reach DexScreener.",
};

function avatar(s) {
  const img = safeUrl(s.image);
  if (img) return `<img class="ns-coin-img" src="${esc(img)}" alt="" width="56" height="56" loading="lazy" referrerpolicy="no-referrer">`;
  return `<span class="ns-coin-img ns-coin-fallback" aria-hidden="true">${avatarSvg(s.symbol || s.mint || '?', 10)}</span>`;
}

function card(pair) {
  const s = pairStats(pair);
  const st = shiftStatus(s.mcap);
  const pct = s.mcap == null ? 0 : Math.max(0, Math.min(100, (s.mcap / THRESHOLD_USD) * 100));
  const age = s.createdAt ? fmtAge(Date.now() - s.createdAt) : '—';
  const chgClass = s.chg24 == null ? '' : s.chg24 >= 0 ? 'up' : 'down';
  const links = [
    safeUrl(s.url) && `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">DexScreener <span aria-hidden="true">↗</span></a>`,
    safeUrl(s.axiomUrl) && `<a href="${esc(s.axiomUrl)}" target="_blank" rel="noopener noreferrer">Axiom <span aria-hidden="true">↗</span></a>`,
  ].filter(Boolean).join('');
  return `<article class="ns-coin panel">
    <header>${avatar(s)}
      <div class="ns-coin-id"><b class="ns-coin-name" title="${esc(s.name)}">${esc(s.name || 'Unnamed coin')}</b><span>$${esc(s.symbol || '—')}</span></div>
      <span class="ns-badge ${st.on ? 'on' : 'off'}"><i></i>${st.on ? 'Crew on shift' : `Waiting for ${fmtUsd(THRESHOLD_USD)}`}</span>
    </header>
    <div class="ns-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}" aria-label="Progress to ${fmtUsd(THRESHOLD_USD)}"><i style="width:${+pct.toFixed(1)}%"></i></div>
    <div class="ns-bar-label"><span>${st.on ? `Over ${fmtUsd(THRESHOLD_USD)}` : esc(st.label)}</span><span>${fmtUsd(THRESHOLD_USD)} starts the shift</span></div>
    <dl class="ns-stats">
      <div><dt>Market cap</dt><dd data-cu>${fmtUsd(s.mcap)}</dd></div>
      <div><dt>24h volume</dt><dd data-cu>${fmtUsd(s.vol24)}</dd></div>
      <div><dt>24h change</dt><dd class="${chgClass}">${fmtPct(s.chg24)}</dd></div>
      <div><dt>Liquidity</dt><dd data-cu>${fmtUsd(s.liq)}</dd></div>
      <div><dt>Pair age</dt><dd>${age}</dd></div>
    </dl>
    <footer>${links}</footer>
  </article>`;
}

const SKELETON = `<article class="ns-coin panel ns-skel" aria-hidden="true"><header><span class="ns-coin-img"></span><div class="ns-coin-id"><b></b><span></span></div></header>
  <div class="ns-bar"><i></i></div><dl class="ns-stats">${'<div><dt></dt><dd></dd></div>'.repeat(5)}</dl></article>`;

/** Renders the coin check into `container` (prepended) and wires it up. */
export function mountCoinCheck(container, { before = null } = {}) {
  const el = document.createElement('section');
  el.id = 'ns-check';
  el.className = 'ns-check';
  el.dataset.state = 'idle';
  el.innerHTML = `<div class="sh"><div><div class="label">Check my coin</div><h2>Is your crew<br>on shift yet?</h2></div>
      <p>Paste a Solana mint, a pump.fun link or a DexScreener link. We read it live from DexScreener.</p></div>
    <form class="ns-check-form" novalidate>
      <label class="sr" for="ns-mint">Mint address or link</label>
      <input id="ns-mint" name="mint" type="text" inputmode="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Mint address, pump.fun or DexScreener link">
      <button class="btn solid" type="submit">Check</button>
    </form>
    <p class="ns-msg" role="status" aria-live="polite"></p>
    <div class="ns-out"></div>`;
  container.insertBefore(el, before || container.firstChild);

  const input = el.querySelector('#ns-mint'), msg = el.querySelector('.ns-msg'), out = el.querySelector('.ns-out');
  let seq = 0, lastAddress = null;
  const set = (state, html = '') => {
    el.dataset.state = state;
    msg.innerHTML = MSG[state] ? esc(MSG[state]) + (state === 'error' ? ' <button type="button" class="ns-retry">Retry</button>' : '') : '';
    if (state !== 'result') out.innerHTML = html;
  };

  input.addEventListener('input', () => {
    const v = input.value.trim();
    if (!v) return set('idle');
    if (!parseMintInput(v)) return set('invalid');
    if (el.dataset.state === 'invalid') set('idle');
  });

  async function check(address) {
    const my = ++seq; lastAddress = address;
    set('loading', SKELETON);
    try {
      const pair = await lookupCoin(address);
      if (my !== seq) return;
      if (!pair) return set('notfound');
      set('result');
      out.innerHTML = card(pair);
      const reduced = prefersReducedMotion();
      out.querySelectorAll('[data-cu]').forEach((d) => countUp(d, { reduced, immediate: true }));
    } catch (e) {
      if (my !== seq) return;
      console.warn('[nightshift] coin check failed', e);
      set('error');
    }
  }

  el.querySelector('form').addEventListener('submit', (e) => {
    e.preventDefault();
    const parsed = parseMintInput(input.value);
    if (!parsed) return set('invalid');
    check(parsed.address);
  });
  msg.addEventListener('click', (e) => { if (e.target.closest('.ns-retry') && lastAddress) check(lastAddress); });
  return el;
}
