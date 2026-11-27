// Entry on the home page only: the 3D hero (intro + live scene). Plus the coin check under it.
import { mountHero } from './hero.js';
import { mountCoinCheck } from './coin-check.js';
import { whenHydrated, isEmbed } from './theme.js';

const run = (name, fn) => { try { Promise.resolve(fn()).catch((e) => console.warn(`[nightshift] ${name} failed`, e)); } catch (e) { console.warn(`[nightshift] ${name} failed`, e); } };

whenHydrated().then(() => {
  if (isEmbed()) return;
  run('hero', mountHero);
  run('coin check', () => { const main = document.querySelector('main.wrap, main'); if (main) mountCoinCheck(main); });
  run('preview link', () => {
    const crew = document.querySelector('.crew')?.closest('section');
    const p = crew?.querySelector('.sh p');
    if (!p || crew.querySelector('.ns-more')) return;
    const a = document.createElement('a'); a.className = 'ns-more'; a.href = '/nightshift/crew#preview'; a.textContent = 'Preview your crew →';
    p.after(a);
  });
});
