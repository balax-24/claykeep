import { geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import land from 'world-atlas/land-110m.json';
import atlas from '../data/atlas.json';
import type { Place } from '../data/weather.ts';
import { t } from '../i18n.ts';
import { $, esc, monthName, tip } from './dom.ts';

export interface City { name: string; country: string; lat: number; lon: number; l30: number[][][]; l25: number[][][] }
export const cities = atlas.cities as unknown as City[];

export type Kind = 'none' | 'works' | 'helps' | 'fails';
const KINDS: Kind[] = ['works', 'helps', 'fails', 'none'];
export function kindOf(shelf: number, pot: number): Kind {
  if (shelf === 0) return 'none';
  const saved = 1 - pot / shelf;
  return saved >= 0.9 ? 'works' : saved >= 0.4 ? 'helps' : 'fails';
}

let limit: 30 | 25 = 30;
/** Degrees added to every hour of the recorded year. */
let warm = 0;
/** Hot hours [on the shelf, in the pot]; month 0 is the whole year. */
const at = (c: City, m: number, d = warm) => c[`l${limit}`][d][m];
let paint = () => {};
export function setMapLimit(l: number) { limit = l === 25 ? 25 : 30; paint(); }
export function relabelMap() { paint(); }
const W = 1000, H = 440;
let timer = 0;

export function mountMap(open: (p: Place) => void) {
  const world = feature(land as any, (land as any).objects.land) as any;
  const proj = geoNaturalEarth1().fitExtent([[6, 6], [W - 6, H + 62]], { type: 'MultiPoint', coordinates: [[-168, 0], [178, 0], [0, 62], [0, -52]] } as any);
  const path = geoPath(proj);
  $('#map').innerHTML = `<svg viewBox="0 0 ${W} ${H}"><path class="land" d="${path(world)}"/><g>${cities.map((c, i) => {
    const [x, y] = proj([c.lon, c.lat])!;
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" data-i="${i}"/>`;
  }).join('')}</g></svg>
<div class="legend map-key"></div>`;
  $('#warm').innerHTML = [0, 1, 2, 3].map((d) => `<label><input type="radio" name="warm" value="${d}"${d ? '' : ' checked'}><span><b></b><small></small></span></label>`).join('');
  $('#warm').addEventListener('change', (e) => { warm = +(e.target as HTMLInputElement).value; paint(); });

  const play = $<HTMLButtonElement>('#play'), slider = $<HTMLInputElement>('#month'), dots = $('#map').querySelectorAll('circle');
  paint = () => {
    const m = +slider.value;
    const tally: Record<Kind, number> = { none: 0, works: 0, helps: 0, fails: 0 };
    dots.forEach((d, i) => {
      const [s, p] = at(cities[i], m), k = kindOf(s, p);
      tally[k]++;
      d.setAttribute('class', k);
      d.setAttribute('r', k === 'none' ? '3.5' : '6.5');
    });
    const name = m === 0 ? t.wholeYear : monthName(m - 1);
    $('.map-key').innerHTML = KINDS.map((k) => `<span><i class="d ${k}"></i>${t.kinds[k]}</span>`).join('');
    play.textContent = timer ? t.pause : t.play;
    // Always the whole year: in a single month, a warmer world has more places with any hot hours to rescue.
    document.querySelectorAll('#warm label').forEach((l, d) => {
      l.querySelector('b')!.textContent = t.warm(d);
      l.querySelector('small')!.textContent = t.warmWorks(cities.filter((c) => { const [s, p] = at(c, 0, d); return kindOf(s, p) === 'works'; }).length);
    });
    $('#month-name').textContent = name;
    slider.setAttribute('aria-valuetext', name);
    const hot = cities.length - tally.none;
    $('#world-sub').textContent = t.world({ month: m === 0 ? null : name, year: atlas.year, limit, hot, all: cities.length, works: tally.works, fails: tally.fails, warm });
    $('#cities').innerHTML = `<thead><tr>${t.cityHead.map((h, i) => `<th${i === 1 || i === 2 ? ' class="n"' : ''}>${h}</th>`).join('')}</tr></thead><tbody>${[...cities].sort((a, b) => at(b, 0)[0] - at(a, 0)[0]).map((c) => `<tr><td>${esc(c.name)}, ${esc(c.country)}</td><td class="n">${at(c, 0)[0].toLocaleString('en')}</td><td class="n">${at(c, 0)[1].toLocaleString('en')}</td><td>${t.kinds[kindOf(at(c, 0)[0], at(c, 0)[1])]}</td></tr>`).join('')}</tbody>`;
  };
  slider.addEventListener('input', () => { stop(); paint(); });
  const stop = () => { clearInterval(timer); timer = 0; play.textContent = t.play; };
  play.addEventListener('click', () => {
    if (timer) return stop();
    slider.value = '1';
    timer = window.setInterval(() => {
      if (+slider.value === 12) { stop(); return; }
      slider.value = String(+slider.value + 1); paint();
    }, 900);
    paint();
  });
  dots.forEach((d, i) => {
    const c = cities[i];
    d.addEventListener('pointermove', (e) => {
      const [s, p] = at(c, +slider.value);
      tip(`<b>${esc(c.name)}, ${esc(c.country)}</b><span>${t.tipHotShelf(s)}</span><span>${t.tipHotPot(p)}</span><span class="dim">${t.tipOpen}</span>`, e.clientX, e.clientY);
    });
    d.addEventListener('pointerleave', () => tip(null));
    d.addEventListener('click', () => { tip(null); open({ name: c.name, region: c.country, lat: c.lat, lon: c.lon }); });
  });
  paint();
}
