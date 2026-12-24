import type { Hour } from '../model/room.ts';
import { $, asDate, clock, dayMonth, deg, MONTHS, tip } from './dom.ts';

type Keep = 'room' | 'pot';
/** Degrees relative to the hot threshold -> colour. Blue is safely below, grey is close, orange is too hot. */
const STOPS: [number, [number, number, number]][] = [
  [-12, [11, 90, 130]], [-6, [86, 158, 190]], [-2, [190, 212, 220]], [0, [228, 226, 220]],
  [0.01, [244, 190, 140]], [3, [222, 116, 48]], [8, [140, 45, 10]],
];
export function colour(d: number): [number, number, number] {
  if (d <= STOPS[0][0]) return STOPS[0][1];
  for (let i = 1; i < STOPS.length; i++) if (d <= STOPS[i][0]) {
    const [a, ca] = STOPS[i - 1], [b, cb] = STOPS[i], k = (d - a) / (b - a);
    return [0, 1, 2].map((j) => Math.round(ca[j] + (cb[j] - ca[j]) * k)) as [number, number, number];
  }
  return STOPS[STOPS.length - 1][1];
}

let cells: Hour[][] = [];
let hotFrom = 29;
let shown: Keep = 'room';
let wipe = 0;
let frame = 0;
let sel = 0;
let pickWeek: (day: number) => void = () => {};

function paint() {
  const c = $<HTMLCanvasElement>('#heat canvas');
  if (!c) return;
  const g = c.getContext('2d')!;
  const img = g.createImageData(cells.length, 24);
  const edge = wipe * cells.length;
  cells.forEach((day, x) => {
    const k: Keep = x < edge ? 'pot' : 'room';
    for (const h of day) {
      const o = (+h.time.slice(11, 13) * cells.length + x) * 4;
      const [r, gr, b] = colour(h[k] - hotFrom);
      img.data[o] = r; img.data[o + 1] = gr; img.data[o + 2] = b; img.data[o + 3] = 255;
    }
  });
  g.putImageData(img, 0, 0);
}

export function setKeep(k: Keep) {
  shown = k;
  cancelAnimationFrame(frame);
  const from = wipe, to = k === 'pot' ? 1 : 0;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { wipe = to; paint(); return; }
  const t0 = performance.now();
  const tick = (t: number) => {
    const p = Math.max(0, Math.min(1, (t - t0) / 1100));
    wipe = from + (to - from) * (p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) ** 2);
    paint();
    if (p < 1) frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
}

export function drawHeat(hours: Hour[], hot: number, onPick: (day: number) => void) {
  hotFrom = hot;
  pickWeek = onPick;
  const byDay = new Map<string, Hour[]>();
  for (const h of hours) {
    const d = h.time.slice(0, 10);
    if (!byDay.has(d)) byDay.set(d, []);
    byDay.get(d)!.push(h);
  }
  cells = [...byDay.values()];
  wipe = shown === 'pot' ? 1 : 0;
  const starts = cells.map((d, i) => ({ i, t: d[0].time })).filter(({ t }) => t.slice(8, 10) === '01');
  $('#heat').innerHTML = `
<div class="heat-grid"><div class="heat-y"><span>Midnight</span><span>Noon</span><span>Midnight</span></div>
<div class="heat-main"><canvas width="${cells.length}" height="24" tabindex="0" role="img" aria-label="Temperature for every hour of the past year. Left and right arrows choose a day, Enter replays that week."></canvas><div class="heat-sel" hidden></div>
<div class="heat-x">${starts.map(({ i, t }) => `<span style="left:${((i / cells.length) * 100).toFixed(2)}%">${MONTHS[asDate(t).getUTCMonth()]}</span>`).join('')}</div></div></div>
<div class="heat-key"><span>12° under</span><i></i><span>Too hot from ${hot}°</span><i class="hot"></i><span>8° over</span><em>Click any day to replay that week above.</em></div>`;
  paint();
  const c = $<HTMLCanvasElement>('#heat canvas'), mark = $('#heat .heat-sel');
  const show = (day: number, hour: number, cx: number, cy: number) => {
    sel = Math.max(0, Math.min(cells.length - 1, day));
    const h = cells[sel].find((q) => +q.time.slice(11, 13) === hour) ?? cells[sel][0];
    mark.hidden = false;
    mark.style.left = `${(sel / cells.length) * 100}%`;
    mark.style.width = `${(Math.min(7, cells.length - sel) / cells.length) * 100}%`;
    tip(`<b>${dayMonth(h.time)}, ${clock(h.time)}</b><span><i class="k room"></i>${deg(h.room)} on the shelf</span><span><i class="k pot"></i>${deg(h.pot)} in the pot</span>`, cx, cy);
  };
  const hide = () => { mark.hidden = true; tip(null); };
  c.addEventListener('pointermove', (e) => {
    const r = c.getBoundingClientRect();
    show(Math.floor(((e.clientX - r.left) / r.width) * cells.length), Math.min(23, Math.floor(((e.clientY - r.top) / r.height) * 24)), e.clientX, e.clientY);
  });
  c.addEventListener('pointerleave', hide);
  c.addEventListener('blur', hide);
  // A tap can arrive without any pointer movement, so read the day from the click itself.
  c.addEventListener('click', (e) => {
    const r = c.getBoundingClientRect();
    tip(null);
    pickWeek(Math.max(0, Math.min(cells.length - 1, Math.floor(((e.clientX - r.left) / r.width) * cells.length))));
  });
  c.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1, PageDown: 30, PageUp: -30 }[e.key];
    if (e.key === 'Enter') return pickWeek(sel);
    if (!step) return;
    e.preventDefault();
    const r = c.getBoundingClientRect(), d = Math.max(0, Math.min(cells.length - 1, sel + step));
    show(d, 15, r.left + (d / cells.length) * r.width, r.top + r.height / 2);
  });
}
