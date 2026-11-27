// DexScreener access for Solana coins (public API, no key). Missing fields stay null.
import { DEX_API, THRESHOLD_USD } from './config.js';
import { fmtUsd } from './format.js';

export class DexError extends Error {
  /** @param {'network'|'rate'|'http'} kind */
  constructor(kind, message) { super(message); this.name = 'DexError'; this.kind = kind; }
}

const B58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

/**
 * Accepts a mint, a pump.fun coin URL or a DexScreener URL (which may hold a pair address,
 * lowercased by DexScreener). Returns { kind: 'address', address } or null.
 */
export function parseMintInput(s) {
  const t = String(s ?? '').trim();
  if (!t) return null;
  const dex = t.match(/dexscreener\.com\/solana\/([0-9a-zA-Z]{32,44})(?:[/?#]|$)/i);
  if (dex) return { kind: 'address', address: dex[1] };
  const pump = t.match(/pump\.fun\/(?:coin\/)?([1-9A-HJ-NP-Za-km-z]{32,44})(?:[/?#]|$)/);
  if (pump) return { kind: 'address', address: pump[1] };
  return B58.test(t) ? { kind: 'address', address: t } : null;
}

async function getJSON(url) {
  let res;
  try { res = await fetch(url, { headers: { accept: 'application/json' } }); }
  catch (e) { throw new DexError('network', e?.message || 'network error'); }
  if (res.status === 429) throw new DexError('rate', 'rate limited');
  if (!res.ok) throw new DexError('http', `HTTP ${res.status}`);
  try { return await res.json(); } catch { throw new DexError('http', 'bad JSON'); }
}

/** Pairs for up to any number of mints, one request per 30 (the API's limit). */
export async function fetchTokens(mints) {
  const out = [];
  for (let i = 0; i < mints.length; i += 30) {
    const d = await getJSON(`${DEX_API}/tokens/v1/solana/${mints.slice(i, i + 30).join(',')}`);
    if (Array.isArray(d)) out.push(...d);
  }
  return out;
}

/** One pair by its pair address, or null. */
export async function fetchPair(address) {
  const d = await getJSON(`${DEX_API}/latest/dex/pairs/solana/${address}`);
  return d?.pairs?.[0] || d?.pair || null;
}

/** All pools of a token (used for coins paired with $SHIFT). */
export async function fetchTokenPairs(mint) {
  const d = await getJSON(`${DEX_API}/token-pairs/v1/solana/${mint}`);
  return Array.isArray(d) ? d : [];
}

const liq = (p) => (typeof p?.liquidity?.usd === 'number' ? p.liquidity.usd : -1);

/** Highest-liquidity pair per base token mint. */
export function bestPairs(pairs) {
  const m = new Map();
  for (const p of pairs || []) {
    const k = p?.baseToken?.address;
    if (!k) continue;
    if (!m.has(k) || liq(p) > liq(m.get(k))) m.set(k, p);
  }
  return m;
}

/** A mint or a pair address → the coin's best pair, or null when DexScreener doesn't know it. */
export async function lookupCoin(address) {
  const pairs = await fetchTokens([address]);
  const best = bestPairs(pairs).get(address) || [...bestPairs(pairs).values()][0];
  if (best) return best;
  return fetchPair(address);
}

const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

/** The fields the UI shows; anything DexScreener omits is null. */
export function pairStats(p) {
  return {
    mint: p?.baseToken?.address ?? null,
    name: p?.baseToken?.name ?? null,
    symbol: p?.baseToken?.symbol ? String(p.baseToken.symbol).replace(/^\$+/, '') : null,
    image: p?.info?.imageUrl ?? null,
    mcap: num(p?.marketCap) ?? num(p?.fdv),
    vol24: num(p?.volume?.h24),
    chg24: num(p?.priceChange?.h24),
    liq: num(p?.liquidity?.usd),
    createdAt: num(p?.pairCreatedAt),
    pairAddress: p?.pairAddress ?? null,
    url: p?.url ?? (p?.pairAddress ? `https://dexscreener.com/solana/${p.pairAddress}` : null),
    axiomUrl: p?.pairAddress ? `https://axiom.trade/meme/${p.pairAddress}` : null,
  };
}

/** Whether the crew would be on shift at this market cap. */
export function shiftStatus(mcap) {
  if (typeof mcap !== 'number' || !Number.isFinite(mcap)) return { on: false, toGo: null, label: '—' };
  if (mcap >= THRESHOLD_USD) return { on: true, toGo: 0, label: 'Crew on shift' };
  const toGo = THRESHOLD_USD - mcap;
  return { on: false, toGo, label: `${fmtUsd(toGo)} to go` };
}
