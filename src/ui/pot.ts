import type { Hour } from '../model/room.ts';
import { $, clock, dayName, deg } from './dom.ts';

const dots = Array.from({ length: 110 }, (_, i) => {
  // Low-discrepancy scatter so the sand looks even without a random seed.
  const x = (i * 0.754877) % 1, y = (i * 0.569840) % 1;
  return `<circle cx="${(70 + x * 260).toFixed(1)}" cy="${(112 + y * 232).toFixed(1)}" r="${1 + (i % 3) * 0.4}"/>`;
}).join('');

export function mountPot() {
  $('#pot').innerHTML = `
<svg viewBox="0 0 400 420" role="img" aria-labelledby="pot-t"><title id="pot-t">Cutaway of a clay pot inside a larger clay pot, with wet sand between them and insulin in a sealed bag inside</title>
  <defs>
    <clipPath id="outer"><path d="M52 96H348L322 338Q318 366 290 366H110Q82 366 78 338Z"/></clipPath>
  </defs>
  <g class="vapour" fill="none" stroke="#0b7ba8" stroke-width="3" stroke-linecap="round">
    <path d="M30 210q-9-12 0-24t0-24"/><path d="M370 210q9-12 0-24t0-24"/><path d="M36 290q-9-12 0-24"/><path d="M364 290q9-12 0-24"/>
  </g>
  <path d="M52 96H348L322 338Q318 366 290 366H110Q82 366 78 338Z" fill="#c2571a"/>
  <path d="M68 96H332L307 334Q304 350 288 350H112Q96 350 93 334Z" fill="#a98a5c"/>
  <g clip-path="url(#outer)" fill="#6f5836">${dots}</g>
  <path d="M112 96H288L271 296Q269 312 253 312H147Q131 312 129 296Z" fill="#d9773a"/>
  <path d="M124 96H276L260 292Q259 300 251 300H149Q141 300 140 292Z" fill="#0d2f3d" id="pot-air"/>
  <path d="M42 96q0-20 24-20H334q24 0 24 20-20 9-40 0t-40 0-40 0-40 0-40 0-40 0-40 0-36 0z" fill="#7fb3c8"/>
  <g transform="translate(200 236)">
    <rect x="-34" y="-34" width="68" height="92" rx="7" fill="#ffffff" fill-opacity=".16" stroke="#ffffff" stroke-opacity=".55"/>
    <rect x="-34" y="-34" width="68" height="8" rx="3" fill="#7fc4de"/>
    <rect x="-17" y="-6" width="34" height="50" rx="5" fill="#eef6f8"/><rect x="-11" y="-17" width="22" height="13" rx="2" fill="#f0a35e"/>
    <rect x="-17" y="10" width="34" height="20" fill="#0b7ba8"/>
  </g>
  <text x="200" y="146" class="in-label" text-anchor="middle">In the pot</text>
  <text x="200" y="184" class="in-temp" id="t-pot" text-anchor="middle">–</text>
  <text x="200" y="28" class="out-label" text-anchor="middle">On the shelf</text>
  <text x="200" y="62" class="out-temp" id="t-room" text-anchor="middle">–</text>
  <text x="200" y="398" class="cap" text-anchor="middle" id="t-when"></text>
</svg>`;
}

export function clearPot() {
  for (const id of ['#t-room', '#t-pot']) { $(id).textContent = '–'; $(id).classList.remove('hot'); }
  $('#t-when').textContent = '';
}

export function showPot(h: Hour, limit: number, label: string) {
  $('#t-room').textContent = deg(h.room);
  $('#t-pot').textContent = deg(h.pot);
  $('#t-when').textContent = `${label ? label + ', ' : ''}${dayName(h.time)} ${clock(h.time)}. Air ${Math.round(h.rh)}% humid`;
  $('#t-room').classList.toggle('hot', h.room > limit - 1);
  $('#t-pot').classList.toggle('hot', h.pot > limit - 1);
  $<SVGElement>('.vapour').style.opacity = String(Math.min(1, 0.1 + h.litres * 24 / 1.6));
}
