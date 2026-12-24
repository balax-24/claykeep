import { geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import land from 'world-atlas/land-110m.json';
import atlas from '../data/atlas.json';
import type { Place } from '../data/weather.ts';
import { $, esc, MONTHS, tip } from './dom.ts';

export interface City { name: string; country: string; lat: number; lon: number; l30: number[][]; l25: number[][] }
export const cities = atlas.cities as unknown as City[];

export type Kind = 'none' | 'works' | 'helps' | 'fails';
export const KINDS: Record<Kind, string> = {
  works: 'Pot rescues at least 90% of hot hours', helps: 'Pot rescues some', fails: 'Pot rescues under 40%', none: 'Shelf stays cool enough',
};
export function kindOf(shelf: number, pot: number): Kind {
  if (shelf === 0) return 'none';
  const saved = 1 - pot / shelf;
  return saved >= 0.9 ? 'works' : saved >= 0.4 ? 'helps' : 'fails';
}

let limit: 30 | 25 = 30;
/** Hot hours [on the shelf, in the pot]; month 0 is the whole year. */
const at = (c: City, m: number) => c[`l${limit}`][m];
let paint = () => {};
export function setMapLimit(l: number) { limit = l === 25 ? 25 : 30; paint(); }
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
<div class="legend map-key">${(Object.keys(KINDS) as Kind[]).map((k) => `<span><i class="d ${k}"></i>${KINDS[k]}</span>`).join('')}</div>`;

  const slider = $<HTMLInputElement>('#month'), dots = $('#map').querySelectorAll('circle');
  paint = () => {
    const m = +slider.value;
    const tally: Record<Kind, number> = { none: 0, works: 0, helps: 0, fails: 0 };
    dots.forEach((d, i) => {
      const [s, p] = at(cities[i], m), k = kindOf(s, p);
      tally[k]++;
      d.setAttribute('class', k);
      d.setAttribute('r', k === 'none' ? '3.5' : '6.5');
    });
    const name = m === 0 ? 'Whole year' : MONTHS[m - 1];
    $('#month-name').textContent = name;
    slider.setAttribute('aria-valuetext', name);
    const hot = cities.length - tally.none;
    $('#world-sub').textContent = `${m === 0 ? `In ${atlas.year}` : `In ${MONTHS[m - 1]} ${atlas.year}`}, a shelf got too hot for a ${limit} °C limit in ${hot} of ${cities.length} places. The pot rescued at least 90% of those hours in ${tally.works}, and under 40% in ${tally.fails}.`;
  $('#cities').innerHTML = `<thead><tr><th>Place</th><th class="n">Hot hours on shelf</th><th class="n">Hot hours in pot</th><th>Result</th></tr></thead><tbody>${[...cities].sort((a, b) => at(b, 0)[0] - at(a, 0)[0]).map((c) => `<tr><td>${esc(c.name)}, ${esc(c.country)}</td><td class="n">${at(c, 0)[0].toLocaleString('en')}</td><td class="n">${at(c, 0)[1].toLocaleString('en')}</td><td>${KINDS[kindOf(at(c, 0)[0], at(c, 0)[1])]}</td></tr>`).join('')}</tbody>`;
  };
  slider.addEventListener('input', () => { stop(); paint(); });
  const play = $<HTMLButtonElement>('#play');
  const stop = () => { clearInterval(timer); timer = 0; play.textContent = 'Play the year'; };
  play.addEventListener('click', () => {
    if (timer) return stop();
    play.textContent = 'Pause';
    slider.value = '1'; paint();
    timer = window.setInterval(() => {
      if (+slider.value === 12) { stop(); return; }
      slider.value = String(+slider.value + 1); paint();
    }, 900);
  });
  dots.forEach((d, i) => {
    const c = cities[i];
    d.addEventListener('pointermove', (e) => {
      const [s, p] = at(c, +slider.value);
      tip(`<b>${esc(c.name)}, ${esc(c.country)}</b><span>${s.toLocaleString('en')} hot hours on the shelf</span><span>${p.toLocaleString('en')} hot hours in the pot</span><span class="dim">Click to see its forecast</span>`, e.clientX, e.clientY);
    });
    d.addEventListener('pointerleave', () => tip(null));
    d.addEventListener('click', () => { tip(null); open({ name: c.name, region: c.country, lat: c.lat, lon: c.lon }); });
  });
  paint();
}
