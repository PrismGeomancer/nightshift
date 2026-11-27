// Shift clock: countdown to the next fee sweep (every quarter hour, local time).
import { fmtCountdown } from './format.js';
import { SWEEP_MINUTES } from './config.js';

/** The next :00/:15/:30/:45 strictly after `now` (local time). */
export function nextSweep(now) {
  const d = new Date(now.getTime());
  d.setSeconds(0, 0);
  d.setMinutes(Math.floor(d.getMinutes() / SWEEP_MINUTES) * SWEEP_MINUTES + SWEEP_MINUTES);
  return d;
}

function toast(text) {
  let t = document.getElementById('ns-toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'ns-toast';
    t.setAttribute('role', 'status');
    t.setAttribute('aria-live', 'polite');
    document.body.appendChild(t);
  }
  t.innerHTML = `<i></i>${text}`;
  t.classList.remove('show');
  void t.offsetWidth;
  t.classList.add('show');
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove('show'), 4000);
}

/** Renders "Next sweep mm:ss" into `root` and keeps it ticking. Returns a stop function. */
export function mountShiftClock(root) {
  root.innerHTML = '<span class="ns-clock" title="Fees are collected every 15 minutes"><i></i>Next sweep <b>--:--</b></span>';
  const el = root.querySelector('.ns-clock');
  const out = el.querySelector('b');
  let target = nextSweep(new Date());
  let timer;
  const tick = () => {
    const now = new Date();
    if (now >= target) {
      target = nextSweep(now);
      el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse');
      toast('Sweep done · fees collected');
    }
    out.textContent = fmtCountdown(target - now);
    timer = setTimeout(tick, 1000 - (now.getTime() % 1000) + 5);
  };
  tick();
  return () => clearTimeout(timer);
}
