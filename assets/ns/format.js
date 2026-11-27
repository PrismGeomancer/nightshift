// Display formatting shared by every NIGHTSHIFT feature. Missing data always renders "—".
const DASH = '—';
const ok = (n) => typeof n === 'number' && Number.isFinite(n);
const trim = (s) => s.replace(/\.?0+$/, '');

/** 950 → "$950", 3210 → "$3.2K", 1250000 → "$1.25M", 2.1e9 → "$2.1B". */
export function fmtUsd(n) {
  if (!ok(n)) return DASH;
  const a = Math.abs(n), sign = n < 0 ? '−' : '';
  const units = [[1e9, 'B', 2], [1e6, 'M', 2], [1e3, 'K', 1]];
  for (let i = 0; i < units.length; i++) {
    const [v, u, d] = units[i];
    if (a >= v * 0.9995 || (i === units.length - 1 && a >= 999.5)) {
      // a value that rounds up to the next unit is shown in that unit ($999.99K → $1M)
      const r = Number((a / v).toFixed(d));
      if (r >= 1000 && i > 0) {
        const [pv, pu, pd] = units[i - 1];
        return `${sign}$${trim((a / pv).toFixed(pd))}${pu}`;
      }
      return `${sign}$${trim(r.toFixed(d))}${u}`;
    }
  }
  return `${sign}$${Math.round(a)}`;
}

/** 12.44 → "+12.4%", -3 → "−3.0%", 0 → "0.0%". */
export function fmtPct(n) {
  if (!ok(n)) return DASH;
  const s = Math.abs(n).toFixed(1);
  if (Number(s) === 0) return '0.0%';
  return (n > 0 ? '+' : '−') + s + '%';
}

/** Age of a pair: "45m", "3h 12m", "4d 2h". */
export function fmtAge(ms) {
  if (!ok(ms) || ms < 0) return DASH;
  const m = Math.floor(ms / 60e3), h = Math.floor(m / 60), d = Math.floor(h / 24);
  if (d > 0) return `${d}d ${h % 24}h`;
  if (h > 0) return `${h}h ${m % 60}m`;
  return `${m}m`;
}

/** Countdown "mm:ss", rounding up so it only reads 00:00 at zero. */
export function fmtCountdown(ms) {
  const t = ok(ms) && ms > 0 ? Math.ceil(ms / 1000) : 0;
  const mm = Math.floor(t / 60), ss = t % 60;
  return String(mm).padStart(2, '0') + ':' + String(ss).padStart(2, '0');
}
