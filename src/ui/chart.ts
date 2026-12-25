import type { Hour } from '../model/room.ts';
import type { Span } from '../model/range.ts';
import { t as words } from '../i18n.ts';
import { $, clock, dayMonth, dayName, deg, tip } from './dom.ts';

export function drawChart(hours: Hour[], spans: Span[], limit: number, onHover: (h: Hour | null) => void) {
  const box = $('#chart');
  const W = Math.max(320, box.clientWidth), H = W < 600 ? 260 : 320;
  const m = { l: 40, r: W < 600 ? 14 : document.documentElement.lang === 'ta' ? 116 : 92, t: 18, b: 40 };
  const all = spans.flatMap((s) => [s.roomLo, s.roomHi, s.potLo, s.potHi]).concat(limit);
  const lo = Math.floor((Math.min(...all) - 1) / 5) * 5, hi = Math.ceil((Math.max(...all) + 1) / 5) * 5;
  const x = (i: number) => m.l + (i / (hours.length - 1)) * (W - m.l - m.r);
  const y = (t: number) => m.t + ((hi - t) / (hi - lo)) * (H - m.t - m.b);
  const line = (k: 'room' | 'pot') => hours.map((h, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(h[k]).toFixed(1)}`).join('');
  const area = (hi: 'roomHi' | 'potHi', lo: 'roomLo' | 'potLo') => 'M' + spans.map((s, i) => `${x(i).toFixed(1)} ${y(s[hi]).toFixed(1)}`)
    .concat(spans.map((s, i) => `${x(i).toFixed(1)} ${y(s[lo]).toFixed(1)}`).reverse()).join('L') + 'Z';
  const ticks: number[] = [];
  for (let t = lo; t <= hi; t += 5) ticks.push(t);
  const last = hours[hours.length - 1];
  // Keep the end labels from landing on each other or on the limit label.
  const apart = Math.max(0, 17 - Math.abs(y(last.pot) - y(last.room))) / 2;
  const days = hours.map((h, i) => ({ h, i })).filter(({ h }) => h.time.endsWith('T00:00'));

  box.innerHTML = `
<div class="legend"><span><i class="k room"></i>${words.onShelf}</span><span><i class="k pot"></i>${words.inClayPot}</span><span><i class="k lim"></i>${words.limitOf(limit)}</span><span><i class="k band"></i>${words.shading}</span></div>
<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" tabindex="0" role="img" aria-label="${words.chartAria}">
  ${ticks.map((t) => `<line x1="${m.l}" x2="${W - m.r}" y1="${y(t)}" y2="${y(t)}" class="grid"/><text x="${m.l - 8}" y="${y(t) + 4}" class="tick" text-anchor="end">${t}°</text>`).join('')}
  ${days.map(({ h, i }) => `<line x1="${x(i)}" x2="${x(i)}" y1="${m.t}" y2="${H - m.b}" class="grid"/>${i + 12 < hours.length ? `<text x="${x(i + 12)}" y="${H - 20}" class="tick day" text-anchor="middle">${dayName(h.time)}</text>${W > 600 ? `<text x="${x(i + 12)}" y="${H - 5}" class="tick" text-anchor="middle">${dayMonth(h.time)}</text>` : ''}` : ''}`).join('')}
  <line x1="${m.l}" x2="${W - m.r}" y1="${y(limit)}" y2="${y(limit)}" class="limit"/>
  <path d="${area('roomHi', 'roomLo')}" class="area room"/><path d="${area('potHi', 'potLo')}" class="area pot"/>
  <path d="${line('room')}" class="line room"/><path d="${line('pot')}" class="line pot"/>
  ${W < 600 ? '' : `<text x="${W - m.r + 8}" y="${y(last.room) + 4 - apart}" class="end">${words.onShelf}</text><text x="${W - m.r + 8}" y="${y(last.pot) + 4 + apart}" class="end">${words.inPot}</text>`}
  <g class="cross" visibility="hidden"><line y1="${m.t}" y2="${H - m.b}"/><circle r="5" class="room"/><circle r="5" class="pot"/></g>
</svg>`;

  const svg = box.querySelector('svg')!;
  const cross = svg.querySelector<SVGGElement>('.cross')!;
  const [cl, cr, cp] = Array.from(cross.children) as SVGElement[];
  let at = 0;
  const show = (i: number) => {
    at = Math.max(0, Math.min(hours.length - 1, i));
    const h = hours[at], s = spans[at], r = svg.getBoundingClientRect(), k = r.width / W;
    cross.setAttribute('visibility', 'visible');
    cl.setAttribute('x1', String(x(at))); cl.setAttribute('x2', String(x(at)));
    cr.setAttribute('cx', String(x(at))); cr.setAttribute('cy', String(y(h.room)));
    cp.setAttribute('cx', String(x(at))); cp.setAttribute('cy', String(y(h.pot)));
    tip(`<b>${dayName(h.time)} ${dayMonth(h.time)}, ${clock(h.time)}</b><span><i class="k room"></i>${words.tipShelf(deg(h.room))}, ${words.span(deg(s.roomLo), deg(s.roomHi))}</span><span><i class="k pot"></i>${words.tipPot(deg(h.pot))}, ${words.span(deg(s.potLo), deg(s.potHi))}</span><span class="dim">${words.indoorHumid(Math.round(h.rh))}</span>`, r.left + x(at) * k, r.top + y(Math.max(h.room, h.pot)) * k);
    onHover(h);
  };
  const hide = () => { cross.setAttribute('visibility', 'hidden'); tip(null); onHover(null); };
  svg.addEventListener('pointermove', (e) => {
    const r = svg.getBoundingClientRect();
    show(Math.round((((e.clientX - r.left) / r.width) * W - m.l) / (W - m.l - m.r) * (hours.length - 1)));
  });
  svg.addEventListener('pointerleave', hide);
  svg.addEventListener('blur', hide);
  svg.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1, PageDown: 24, PageUp: -24 }[e.key];
    if (step) { e.preventDefault(); show(at + step); }
  });
}
