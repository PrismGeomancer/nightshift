// Live leaderboard (/leaderboard), two tabs:
//  - "Tonight on Solana": real Solana memecoins with live DexScreener data. Never presented as
//    nightshift coins: no crew hours, only whether a crew *would* be on shift at their cap.
//  - "NIGHTSHIFT coins": coins trading against $SHIFT (SHIFT_MINT), empty until launch.
// Refreshes every REFRESH_MS while the tab is visible; failures keep the last good rows.
import { fetchTokens, fetchTokenPairs, bestPairs, pairStats, shiftStatus } from './dex.js';
import { fmtUsd, fmtPct, fmtAge } from './format.js';
import { SHIFT_MINT, REFRESH_MS, LEADERBOARD_MINTS, THRESHOLD_USD } from './config.js';
import { avatarSvg } from './avatar.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const https = (u) => (/^https:\/\//.test(u || '') ? u : null);

const COLS = {
  tonight: [['mcap', 'Market cap'], ['chg', '24h'], ['vol', 'Volume'], ['liq', 'Liquidity']],
  shift: [['mcap', 'Market cap'], ['chg', '24h'], ['vol', 'Volume'], ['liq', 'Liquidity'], ['age', 'Live for']],
};

function toRow(pair, now) {
  const s = pairStats(pair);
  return { ...s, ageMs: s.createdAt ? now - s.createdAt : null, status: shiftStatus(s.mcap) };
}

/** Mounts section#ns-board into `slot`. */
export function mountLeaderboard(slot) {
  const el = document.createElement('section');
  el.id = 'ns-board';
  el.innerHTML = `<div class="ns-board-bar">
      <div class="ns-tabs" role="tablist" aria-label="Leaderboard">
        <button type="button" role="tab" data-tab="tonight" aria-selected="true">Tonight on Solana</button>
        <button type="button" role="tab" data-tab="shift" aria-selected="false">NIGHTSHIFT coins</button>
      </div>
      <input type="search" placeholder="Search name or ticker" aria-label="Search coins" autocomplete="off" spellcheck="false">
    </div>
    <p class="ns-board-sub"></p>
    <p class="ns-board-note" role="status" hidden>Couldn't refresh, retrying</p>
    <div class="panel ns-table-wrap"><table><thead class="ns-head"></thead><tbody></tbody></table><div class="ns-board-empty" hidden></div></div>`;
  slot.replaceWith(el);

  const thead = el.querySelector('thead'), tbody = el.querySelector('tbody');
  const empty = el.querySelector('.ns-board-empty'), note = el.querySelector('.ns-board-note');
  const sub = el.querySelector('.ns-board-sub'), search = el.querySelector('input[type=search]');
  const state = {
    tab: 'tonight', userPicked: false, sort: { key: 'mcap', dir: -1 }, q: '',
    data: { tonight: null, shift: null }, prev: new Map(), flash: new Map(), failed: false, last: 0,
  };

  const SUB = {
    tonight: `Live market data for Solana memecoins. Shift status shows whether a crew would be on shift at that market cap (${fmtUsd(THRESHOLD_USD)}); these are not nightshift launches.`,
    shift: 'Coins trading against $SHIFT, live from DexScreener.',
  };

  function cmp(a, b) {
    const k = state.sort.key === 'age' ? 'ageMs' : state.sort.key === 'chg' ? 'chg24' : state.sort.key === 'vol' ? 'vol24' : state.sort.key;
    const x = a[k], y = b[k];
    if (x == null && y == null) return 0;
    if (x == null) return 1;
    if (y == null) return -1;
    return (x - y) * state.sort.dir;
  }

  function render() {
    const cols = COLS[state.tab];
    el.querySelectorAll('[role=tab]').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.tab === state.tab)));
    sub.textContent = SUB[state.tab];
    thead.innerHTML = `<tr><th>#</th><th>Coin</th>${cols.map(([k, label]) => {
      const on = state.sort.key === k;
      return `<th class="num"><button type="button" data-sort="${k}" aria-sort="${on ? (state.sort.dir < 0 ? 'descending' : 'ascending') : 'none'}">${label}${on ? (state.sort.dir < 0 ? ' ↓' : ' ↑') : ''}</button></th>`;
    }).join('')}<th>Shift status</th><th class="num">Trade</th></tr>`;
    const data = state.data[state.tab];
    empty.hidden = true;
    if (state.tab === 'shift' && !SHIFT_MINT) { tbody.innerHTML = ''; empty.hidden = false; empty.textContent = 'First shift starts at launch.'; return; }
    if (!data) { tbody.innerHTML = ''; empty.hidden = false; empty.textContent = state.failed ? "Couldn't load the board. Retrying shortly." : 'Loading live data…'; return; }
    const q = state.q.trim().toLowerCase();
    const list = data.filter((r) => !q || (r.name || '').toLowerCase().includes(q) || (r.symbol || '').toLowerCase().includes(q)).sort(cmp);
    if (!list.length) { tbody.innerHTML = ''; empty.hidden = false; empty.textContent = state.tab === 'shift' && !data.length ? 'First shift starts at launch.' : 'No coin matches that search.'; return; }
    tbody.innerHTML = list.map((r, i) => {
      const f = state.flash.get(r.mint) || {};
      const img = https(r.image) ? `<img src="${esc(r.image)}" alt="" width="36" height="36" loading="lazy" referrerpolicy="no-referrer">` : `<span class="ns-av">${avatarSvg(r.symbol || r.mint, 10)}</span>`;
      const status = r.status.on ? '<span class="ns-badge on"><i></i>Crew would be on shift</span>'
        : `<span class="ns-badge off">${r.status.toGo == null ? '—' : `${fmtUsd(r.status.toGo)} to ${fmtUsd(THRESHOLD_USD)}`}</span>`;
      const links = [https(r.url) && `<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">DEX ↗</a>`,
        https(r.axiomUrl) && `<a href="${esc(r.axiomUrl)}" target="_blank" rel="noopener noreferrer">AXIOM ↗</a>`].filter(Boolean).join('');
      return `<tr class="ns-row" data-mint="${esc(r.mint)}" data-mcap="${r.mcap ?? ''}" data-chg="${r.chg24 ?? ''}">
        <td class="rk">${String(i + 1).padStart(2, '0')}</td>
        <td><div class="coin">${img}<span><span class="ns-tk" title="$${esc(r.symbol || '—')}">$${esc(r.symbol || '—')}</span><small title="${esc(r.name)}">${esc(r.name || '')}</small></span></div></td>
        <td class="num ${f.mcap || ''}">${fmtUsd(r.mcap)}</td>
        <td class="num ${r.chg24 == null ? '' : r.chg24 >= 0 ? 'up' : 'down'} ${f.chg || ''}">${fmtPct(r.chg24)}</td>
        <td class="num">${fmtUsd(r.vol24)}</td>
        <td class="num">${fmtUsd(r.liq)}</td>
        ${state.tab === 'shift' ? `<td class="num">${r.ageMs == null ? '—' : fmtAge(r.ageMs)}</td>` : ''}
        <td>${status}</td>
        <td class="num lk">${links}</td></tr>`;
    }).join('');
  }

  function stats() {
    const d = state.data.tonight;
    if (!d) return;
    const set = (id, v) => { const b = document.getElementById(id); if (b && b.firstChild) b.firstChild.nodeValue = v; };
    set('ns-s-count', String(d.length));
    set('ns-s-over', String(d.filter((r) => r.status.on).length));
    const vols = d.map((r) => r.vol24).filter((v) => v != null);
    set('ns-s-vol', fmtUsd(vols.length ? vols.reduce((a, v) => a + v, 0) : null));
  }

  function remember(tab, rows) {
    state.flash = new Map();
    for (const r of rows) {
      const p = state.prev.get(tab + r.mint);
      if (p) {
        const f = {};
        if (r.mcap != null && p.mcap != null && r.mcap !== p.mcap) f.mcap = r.mcap > p.mcap ? 'flash-up' : 'flash-down';
        if (r.chg24 != null && p.chg24 != null && r.chg24 !== p.chg24) f.chg = r.chg24 > p.chg24 ? 'flash-up' : 'flash-down';
        if (f.mcap || f.chg) state.flash.set(r.mint, f);
      }
      state.prev.set(tab + r.mint, { mcap: r.mcap, chg24: r.chg24 });
    }
  }

  async function load() {
    const now = Date.now();
    try {
      const tonight = [...bestPairs(await fetchTokens(LEADERBOARD_MINTS)).values()].map((p) => toRow(p, now));
      let shift = state.data.shift;
      if (SHIFT_MINT) {
        const pairs = (await fetchTokenPairs(SHIFT_MINT)).filter((p) => p?.baseToken?.address && p.baseToken.address !== SHIFT_MINT);
        shift = [...bestPairs(pairs).values()].map((p) => toRow(p, now));
      }
      remember('tonight', tonight);
      if (shift) { const keep = state.flash; remember('shift', shift); for (const [k, v] of keep) if (!state.flash.has(k)) state.flash.set(k, v); }
      state.data = { tonight, shift };
      state.failed = false; state.last = Date.now();
      note.hidden = true;
      if (!state.userPicked) state.tab = SHIFT_MINT && shift && shift.length >= 5 ? 'shift' : 'tonight';
    } catch (e) {
      console.warn('[nightshift] leaderboard refresh failed', e);
      state.failed = true;
      if (state.data.tonight) note.hidden = false;   // keep the rows, say so
    }
    render(); stats();
  }

  el.addEventListener('click', (e) => {
    const tab = e.target.closest('[role=tab]');
    if (tab) { state.tab = tab.dataset.tab; state.userPicked = true; state.flash = new Map(); return render(); }
    const s = e.target.closest('button[data-sort]');
    if (s) {
      const k = s.dataset.sort;
      state.sort = state.sort.key === k ? { key: k, dir: -state.sort.dir } : { key: k, dir: -1 };
      state.flash = new Map();
      render();
    }
  });
  search.addEventListener('input', () => { state.q = search.value; state.flash = new Map(); render(); });

  setInterval(() => { if (!document.hidden) load(); }, REFRESH_MS);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - state.last > REFRESH_MS) load(); });
  render();
  load();
  return el;
}
