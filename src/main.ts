import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/public-sans';
import './style.css';
import { ROOMS, simulate, type Hour, type Setup, type Weather } from './model/room.ts';
import { isHot, judge, MARGIN, refillTimes, type Verdict } from './model/verdict.ts';
import { predict, STUDIES } from './model/studies.ts';
import { forecast, lastYear, search, SPINUP, type Place } from './data/weather.ts';
import { $, asDate, clock, dayMonth, dayName, deg, esc, MONTHS } from './ui/dom.ts';
import { clearPot, mountPot, showPot } from './ui/pot.ts';
import { drawChart } from './ui/chart.ts';
import { drawHeat, setKeep } from './ui/heat.ts';
import { mountMap, setMapLimit } from './ui/map.ts';
import { refillCalendar } from './ui/ics.ts';

const TRIES: Place[] = [
  { name: 'Khartoum', region: 'Sudan', lat: 15.5, lon: 32.56 },
  { name: 'Jacobabad', region: 'Pakistan', lat: 28.28, lon: 68.44 },
  { name: 'Bangkok', region: 'Thailand', lat: 13.76, lon: 100.5 },
  { name: 'Chennai', region: 'India', lat: 13.08, lon: 80.27 },
];

let place: Place = TRIES[0];
let setup: Setup = { room: 'thick', spot: 'still', offset: 0 };
let limit = 30;
let live: { weather: Weather; now: string } | null = null;
let year: Weather | null = null;
let yearHours: Hour[] = [];
/** Day index into the past year when replaying a week, or null for the forecast. */
let replay: number | null = null;
let ticket = 0;

const n = (x: number) => Math.round(x).toLocaleString('en');
const hrs = (x: number) => `${n(x)} ${x === 1 ? 'hour' : 'hours'}`;

function weekHours(): { hours: Hour[]; nowIndex: number } | null {
  if (replay !== null) return yearHours.length ? { hours: yearHours.slice(replay * 24, replay * 24 + 168), nowIndex: 15 } : null;
  if (!live) return null;
  const all = simulate(live.weather, setup);
  const from = Math.max(SPINUP, live.weather.time.indexOf(live.now));
  return { hours: all.slice(from, from + 168), nowIndex: 0 };
}

/** Longest stretch in which even the pot is too warm. */
function worstGap(hours: Hour[]): [Hour, Hour] | null {
  let best: [number, number] | null = null, start = -1;
  for (let i = 0; i <= hours.length; i++) {
    const hot = i < hours.length && isHot(hours[i].pot, limit);
    if (hot && start < 0) start = i;
    if (!hot && start >= 0) { if (!best || i - 1 - start > best[1] - best[0]) best = [start, i - 1]; start = -1; }
  }
  return best && [hours[best[0]], hours[best[1]]];
}

function words(v: Verdict, hours: Hour[]): { head: string; body: string } {
  const was = replay !== null;
  const shelf = `On the shelf, insulin ${was ? 'would have spent' : 'would spend'} ${hrs(v.shelfHours)} of the week too hot, peaking at ${deg(v.shelfPeak)}.`;
  switch (v.outcome) {
    case 'shelf-ok': return { head: was ? 'No pot was needed that week.' : 'No pot needed this week.', body: `An ordinary shelf peaks at ${deg(v.shelfPeak)}, safely under the ${limit}° limit. Keep insulin out of the sun and check again next week.` };
    case 'too-cold': return { head: 'Heat is not the problem here.', body: 'The room may come close to freezing. Insulin that has frozen has to be thrown away, so keep it near you and off the window sill.' };
    case 'pot-works': return { head: was ? 'Yes, all week.' : 'Yes. Use the pot.', body: `${shelf} In the pot, none: it peaks at ${deg(v.potPeak)}. Keep it in a sealed, dry bag.` };
    default: {
      const gap = worstGap(hours);
      const when = gap ? ` The longest stretch the pot can’t cover is ${dayName(gap[0].time)} ${clock(gap[0].time)} to ${dayName(gap[1].time)} ${clock(gap[1].time)}.` : '';
      return v.outcome === 'pot-helps'
        ? { head: 'It helps, but not enough.', body: `${shelf} The pot cuts that to ${hrs(v.potHours)}.${when} Use it with a sealed, dry bag, and plan a fridge for those hours.` }
        : { head: 'No. Find a fridge.', body: `${shelf} The pot only cuts that to ${hrs(v.potHours)}, because the air is too hot and damp for water to evaporate fast.${when} Ask a clinic, pharmacy or neighbour about cold storage.` };
    }
  }
}

function renderWeek() {
  const wk = weekHours();
  if (!wk || !wk.hours.length) return;
  const { hours, nowIndex } = wk;
  const v = judge(hours, limit), w = words(v, hours), was = replay !== null;
  $('#verdict').className = v.outcome;
  $('#verdict').innerHTML = `<h1>${w.head}</h1><p>${w.body}</p>`;
  const range = `${dayMonth(hours[0].time)} to ${dayMonth(hours[hours.length - 1].time)}`;
  $('#week-title').textContent = was ? `Replay: ${range} ${hours[0].time.slice(0, 4)}` : 'The next 7 days';
  $('#week-sub').textContent = `${was ? 'Recorded' : 'Forecast'} weather for ${place.name}, run through the model.`;
  $('#live').hidden = !was;
  $('#thermo-wrap').classList.toggle('off', was);
  $<HTMLInputElement>('#thermo').disabled = was;
  const idle = () => {
    const i = was ? hours.reduce((b, h, j) => (h.room > hours[b].room ? j : b), 0) : nowIndex;
    showPot(hours[i], limit, was ? 'Hottest hour' : 'Now');
  };
  idle();
  drawChart(hours, limit, (h) => (h ? showPot(h, limit, '') : idle()));
  renderTodo(v, hours, was);
}

function renderTodo(v: Verdict, hours: Hour[], was: boolean) {
  const box = $('#todo');
  if (v.outcome === 'shelf-ok' || v.outcome === 'too-cold') { box.innerHTML = ''; return; }
  const times = refillTimes(v.litresPerDay);
  const nice = times.map((t) => clock(`2000-01-01T${t}`)).join(', ').replace(/, ([^,]*)$/, ' and $1');
  box.innerHTML = `<div><strong>Water it at ${nice}.</strong><p>The pot loses about ${v.litresPerDay.toFixed(1)} litres a day in this air. Dry sand stops cooling. Never use a glazed jar with a closed lid: in the Thai study it gave no cooling at all.</p></div>
<div class="acts">${was ? '' : '<button type="button" id="ics">Add watering reminders</button>'}<button type="button" id="print">Print the pot card</button></div>`;
  box.querySelector('#ics')?.addEventListener('click', () => {
    const next = asDate(hours[0].time); next.setUTCDate(next.getUTCDate() + 1);
    const url = URL.createObjectURL(new Blob([refillCalendar(times, next.toISOString().slice(0, 10), place.name)], { type: 'text/calendar' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: 'claykeep-watering.ics' });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  box.querySelector('#print')!.addEventListener('click', () => { renderCard(times); window.print(); });
}

function renderCard(times: string[]) {
  const step = (d: string, t: string) => `<li><svg viewBox="0 0 80 80" aria-hidden="true">${d}</svg><p>${t}</p></li>`;
  const pot = '<path d="M14 26h52l-6 40H20z" fill="none" stroke="#000" stroke-width="3"/><path d="M26 26h28l-4 30H30z" fill="none" stroke="#000" stroke-width="3"/>';
  $('#card').innerHTML = `<h1>Clay pot for insulin</h1><p class="where">${esc(place.name)}. Limit on the leaflet: ${limit} °C</p><ol>
${step(pot + '<path d="M18 40h9M19 50h10M53 40h9M51 50h10" stroke="#000" stroke-width="3" stroke-dasharray="2 4"/>', 'Put a small unglazed pot inside a large one. Fill the gap with sand.')}
${step(pot + '<path d="M40 4c6 8 8 11 8 14a8 8 0 0 1-16 0c0-3 2-6 8-14z"/>', `Wet the sand at ${times.join(', ')}.`)}
${step(pot + '<rect x="33" y="32" width="14" height="18" rx="2"/>', 'Seal the insulin in a clean, dry plastic bag. Put it in the small pot.')}
${step(pot + '<path d="M8 26q8-9 16 0t16 0 16 0 16 0" fill="none" stroke="#000" stroke-width="4"/>', 'Cover with a damp cloth. Do not use a closed lid.')}
${step('<circle cx="40" cy="40" r="13"/><path d="M40 8v12M40 60v12M8 40h12M60 40h12M17 17l9 9M54 54l9 9M63 17l-9 9M26 54l-9 9" stroke="#000" stroke-width="4"/><path d="M10 70L70 10" stroke="#000" stroke-width="6"/>', 'Keep the pot in the shade where air moves.')}
</ol><p>Throw away insulin that has frozen, changed colour or has lumps. If blood sugar is unexpectedly high, ask a nurse or pharmacist.</p>`;
}

function renderYear() {
  if (!year) return;
  yearHours = simulate(year, setup.offset ? { ...setup, offset: 0 } : setup).slice(24);
  const whole = Math.floor(yearHours.length / 24) * 24;
  yearHours = yearHours.slice(0, whole);
  const v = judge(yearHours, limit);
  $('#year-sub').textContent = v.shelfHours === 0
    ? `A shelf in ${place.name} never got too hot for a ${limit}° leaflet.`
    : `A shelf in ${place.name} was too hot for ${n(v.shelfHours)} hours. In a clay pot, ${v.potHours === 0 ? 'none' : n(v.potHours)}.`;
  drawHeat(yearHours, limit - MARGIN, (day) => {
    replay = Math.min(day, whole / 24 - 7);
    renderWeek();
    $('#answer').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
  const by = new Map<string, Hour[]>();
  for (const h of yearHours) { const k = h.time.slice(0, 7); by.set(k, [...(by.get(k) ?? []), h]); }
  const rows = [...by].map(([k, hs]) => ({ k, part: hs.length < 27 * 24, v: judge(hs, limit) }));
  const head = rows.map((r) => `<th class="n" scope="col">${MONTHS[+r.k.slice(5) - 1]}${r.part ? '*' : ''}</th>`).join('');
  const cells = (f: (v: Verdict) => string) => rows.map((r) => `<td class="n">${f(r.v)}</td>`).join('');
  $('#months').innerHTML = `<caption>Hours too hot, by month${rows.some((r) => r.part) ? ' (* part of a month)' : ''}</caption><thead><tr><td></td>${head}</tr></thead><tbody><tr><th scope="row">On a shelf</th>${cells((x) => n(x.shelfHours))}</tr><tr><th scope="row">In the clay pot</th>${cells((x) => n(x.potHours))}</tr></tbody>`;
}

function fail(where: string, e: unknown) {
  const offline = !navigator.onLine;
  const msg = offline ? 'You are offline and this place has not been saved yet.' : e instanceof TypeError ? 'Could not reach the weather service.' : (e as Error).message;
  $(where).innerHTML = where === '#verdict'
    ? `<h1>No forecast yet.</h1><p>${esc(msg)}</p><button type="button" class="again">Try again</button>` : esc(msg);
  $(where).querySelector('.again')?.addEventListener('click', () => open(place));
}

async function open(p: Place) {
  const mine = ++ticket;
  place = p; replay = null; live = null; year = null; yearHours = [];
  setup.offset = 0; $<HTMLInputElement>('#thermo').value = '';
  $<HTMLInputElement>('#place').value = p.region ? `${p.name}, ${p.region}` : p.name;
  history.replaceState(null, '', `#at=${p.lat.toFixed(3)},${p.lon.toFixed(3)},${encodeURIComponent(p.name)},${encodeURIComponent(p.region)}`);
  document.body.classList.add('busy');
  $('#heat').innerHTML = ''; $('#months').innerHTML = '';
  $('#year-sub').textContent = 'Loading a year of recorded weather…';
  const a = forecast(p).then((r) => { if (mine === ticket) { live = r; if (replay === null) renderWeek(); } })
    .catch((e) => {
      if (mine !== ticket) return;
      fail('#verdict', e);
      // Never leave another place's numbers on screen.
      $('#chart').innerHTML = ''; $('#todo').innerHTML = ''; $('#week-sub').textContent = '';
      $('#verdict').className = ''; clearPot();
    })
    .finally(() => { if (mine === ticket) document.body.classList.remove('busy'); });
  const b = lastYear(p).then((r) => { if (mine === ticket) { year = r; renderYear(); } })
    .catch((e) => { if (mine === ticket) { fail('#year-sub', e); $('#heat').innerHTML = ''; $('#months').innerHTML = ''; } });
  await Promise.all([a, b]);
}

function redraw() { renderYear(); renderWeek(); }

function setLimit(l: number) {
  limit = l;
  $<HTMLSelectElement>('#limit').value = String(l);
  $<HTMLInputElement>(`input[name=wl][value="${l}"]`).checked = true;
  setMapLimit(l);
  redraw();
}

function wireSearch() {
  const box = $<HTMLInputElement>('#place'), list = $('#matches');
  let found: Place[] = [], sel = -1, timer = 0, ctl: AbortController | null = null;
  const close = () => { list.hidden = true; box.setAttribute('aria-expanded', 'false'); box.removeAttribute('aria-activedescendant'); sel = -1; };
  const paint = () => {
    list.innerHTML = found.length
      ? found.map((p, i) => `<li role="option" id="m${i}" aria-selected="${i === sel}"><b>${esc(p.name)}</b> ${esc(p.region)}</li>`).join('')
      : '<li class="none">No place by that name. Try the nearest town.</li>';
    list.hidden = false; box.setAttribute('aria-expanded', 'true');
    if (sel >= 0) box.setAttribute('aria-activedescendant', `m${sel}`);
  };
  const choose = (i: number) => { if (found[i]) { close(); box.blur(); open(found[i]); } };
  const look = async (pickFirst = false) => {
    ctl?.abort(); ctl = new AbortController();
    const q = box.value.split(',')[0].trim();
    if (q.length < 2) return close();
    try { found = await search(q, ctl.signal); sel = -1; if (pickFirst && found.length) choose(0); else paint(); }
    catch (e) { if ((e as Error).name !== 'AbortError') { list.innerHTML = '<li class="none">Place search is not answering. Check your connection.</li>'; list.hidden = false; } }
  };
  box.addEventListener('focus', () => box.select());
  box.addEventListener('input', () => { clearTimeout(timer); timer = window.setTimeout(() => look(), 250); });
  box.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') return close();
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && found.length && !list.hidden) {
      e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + found.length) % found.length; paint();
    }
  });
  $('#find').addEventListener('submit', (e) => { e.preventDefault(); clearTimeout(timer); if (!list.hidden && found.length) choose(Math.max(0, sel)); else look(true); });
  list.addEventListener('pointerdown', (e) => { const li = (e.target as Element).closest('li[role=option]'); if (li) { e.preventDefault(); choose(+li.id.slice(1)); } });
  box.addEventListener('blur', () => setTimeout(close, 100));
  $('#here').addEventListener('click', () => {
    const b = $<HTMLButtonElement>('#here');
    if (!navigator.geolocation) { b.textContent = 'Not available here'; return; }
    b.textContent = 'Finding you…';
    navigator.geolocation.getCurrentPosition(
      (g) => { b.textContent = 'Use my location'; open({ name: 'My location', region: '', lat: +g.coords.latitude.toFixed(2), lon: +g.coords.longitude.toFixed(2) }); },
      () => { b.textContent = 'Location blocked. Type a town'; }, { timeout: 10000, maximumAge: 6e5 });
  });
}

function fromHash(): Place | null {
  const m = location.hash.match(/^#at=(-?[\d.]+),(-?[\d.]+),([^,]*),?(.*)$/);
  if (!m) return null;
  const lat = +m[1], lon = +m[2];
  if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) return null;
  try { return { lat, lon, name: decodeURIComponent(m[3]) || 'This place', region: decodeURIComponent(m[4]) }; } catch { return null; }
}

mountPot();
$('#room').innerHTML = Object.entries(ROOMS).map(([k, r]) => `<option value="${k}">${r.label}</option>`).join('');
$('#tries').innerHTML = TRIES.map((p, i) => `<button type="button" data-i="${i}">${p.name}</button>`).join('');
$('#tries').addEventListener('click', (e) => { const i = (e.target as HTMLElement).dataset.i; if (i) open(TRIES[+i]); });
$('#studies').innerHTML = `<thead><tr><th>Where</th><th class="n">Room</th><th class="n">Humidity</th><th class="n">Measured in pot</th><th class="n">Model says</th><th>Notes</th></tr></thead><tbody>${STUDIES.map((s) => `<tr class="${s.role}"><td>${s.place}<br><a href="${s.url}">${s.source}</a></td><td class="n">${s.room.toFixed(1)}°</td><td class="n">${s.rh}%</td><td class="n">${s.measured[0] === s.measured[1] ? deg(s.measured[0]) : `${deg(s.measured[0])} to ${deg(s.measured[1])}`}</td><td class="n"><b>${deg(predict(s))}</b></td><td>${s.role === 'calibration' ? '<b>Fitted.</b> ' : '<b>Blind test.</b> '}${s.note}</td></tr>`).join('')}</tbody>`;
wireSearch();
mountMap((p) => { open(p); scrollTo({ top: 0, behavior: 'smooth' }); });
$('#setup').addEventListener('submit', (e) => e.preventDefault());
$('#limit').addEventListener('change', (e) => setLimit(+(e.target as HTMLSelectElement).value));
document.querySelectorAll<HTMLInputElement>('input[name=wl]').forEach((r) => r.addEventListener('change', () => setLimit(+r.value)));
$('#room').addEventListener('change', (e) => { setup.room = (e.target as HTMLSelectElement).value as Setup['room']; applyThermo(); });
$('#spot').addEventListener('change', (e) => { setup.spot = (e.target as HTMLSelectElement).value as Setup['spot']; redraw(); });
function applyThermo() {
  const raw = $<HTMLInputElement>('#thermo').value;
  setup.offset = 0;
  if (raw !== '' && live && Number.isFinite(+raw)) {
    const i = live.weather.time.indexOf(live.now);
    if (i >= 0) setup.offset = +raw - simulate(live.weather, setup)[i].room;
  }
  redraw();
}
$('#thermo').addEventListener('change', applyThermo);
$('#live').addEventListener('click', () => { replay = null; renderWeek(); });
document.querySelectorAll<HTMLInputElement>('input[name=keep]').forEach((r) => r.addEventListener('change', () => setKeep(r.value as 'room' | 'pot')));
let rs = 0;
addEventListener('resize', () => { clearTimeout(rs); rs = window.setTimeout(renderWeek, 150); });
addEventListener('hashchange', () => { const p = fromHash(); if (p && (p.lat.toFixed(3) !== place.lat.toFixed(3) || p.lon.toFixed(3) !== place.lon.toFixed(3))) open(p); });
if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js');
open(fromHash() ?? TRIES[0]);
