import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/public-sans';
import './style.css';
import { ROOMS, simulate, type Hour, type Setup, type Weather } from './model/room.ts';
import { isHot, judge, MARGIN, refillTimes, type Verdict } from './model/verdict.ts';
import { predict, STUDIES } from './model/studies.ts';
import { forecast, lastYear, search, SPINUP, type Place } from './data/weather.ts';
import { runCases, spanOf } from './model/range.ts';
import { firstLang, LANGS, packs, PAGE, setLang, t, type Facts, type Lang } from './i18n.ts';
import { $, asDate, clock, dayMonth, dayName, deg, esc, monthName } from './ui/dom.ts';
import { clearPot, mountPot, showPot } from './ui/pot.ts';
import { drawChart } from './ui/chart.ts';
import { drawHeat, setKeep } from './ui/heat.ts';
import { mountMap, relabelMap, setMapLimit } from './ui/map.ts';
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

function weekHours(): { hours: Hour[]; cases: Hour[][] } | null {
  if (replay !== null) {
    if (!year || !yearHours.length) return null;
    // yearHours starts a day into the record. Give each case up to two days to settle.
    const start = (replay + 1) * 24, from = Math.max(0, start - SPINUP), cut = (a: number[]) => a.slice(from, start + 168);
    const w: Weather = { time: year.time.slice(from, start + 168), temp: cut(year.temp), rh: cut(year.rh), pressure: cut(year.pressure), sun: cut(year.sun) };
    return { hours: yearHours.slice(replay * 24, replay * 24 + 168), cases: runCases(w, { ...setup, offset: 0 }).map((c) => c.slice(start - from)) };
  }
  if (!live) return null;
  const now = live.weather.time.indexOf(live.now), from = Math.max(SPINUP, now);
  const all = simulate(live.weather, setup), week = (h: Hour[]) => h.slice(from, from + 168);
  const reading = setup.offset && now >= 0 ? { index: now, room: all[now].room } : undefined;
  return { hours: week(all), cases: runCases(live.weather, setup, reading).map(week) };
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

function facts(v: Verdict, hours: Hour[]): Facts {
  const gap = worstGap(hours), when = (h: Hour) => `${dayName(h.time)} ${clock(h.time)}`;
  return { was: replay !== null, shelf: v.shelfHours, pot: v.potHours, shelfPeak: deg(v.shelfPeak), potPeak: deg(v.potPeak), limit, gap: gap && [when(gap[0]), when(gap[1])] };
}

function renderWeek() {
  const wk = weekHours();
  if (!wk || !wk.hours.length) return;
  const { hours, cases } = wk;
  const v = judge(hours, limit), w = t.verdict(v.outcome, facts(v, hours)), was = replay !== null;
  const others = cases.map((c) => judge(c, limit)), pots = [v, ...others].map((x) => x.potHours);
  $('#verdict').className = v.outcome;
  $('#verdict').innerHTML = `<h1>${w.head}</h1><p>${w.body}</p>`;
  $('#sure').textContent = t.sure({ outcome: v.outcome, best: Math.min(...pots), worst: Math.max(...pots), shelfWorst: Math.max(...others.map((x) => x.shelfHours)), measured: !was && setup.offset !== 0 });
  $('#week-title').textContent = was ? t.replay(dayMonth(hours[0].time), dayMonth(hours[hours.length - 1].time), hours[0].time.slice(0, 4)) : t.weekTitle;
  $('#week-sub').textContent = t.weekSub(was, place.name);
  $('#live').hidden = !was;
  $('#thermo-wrap').classList.toggle('off', was);
  $<HTMLInputElement>('#thermo').disabled = was;
  const idle = () => {
    const i = was ? hours.reduce((b, h, j) => (h.room > hours[b].room ? j : b), 0) : 0;
    showPot(hours[i], limit, was ? t.hottest : t.now);
  };
  idle();
  drawChart(hours, spanOf(hours, cases), limit, (h) => (h ? showPot(h, limit, '') : idle()));
  renderTodo(v, hours, was);
}

function renderTodo(v: Verdict, hours: Hour[], was: boolean) {
  const box = $('#todo');
  if (v.outcome === 'shelf-ok' || v.outcome === 'too-cold') { box.innerHTML = ''; return; }
  const times = refillTimes(v.litresPerDay);
  const nice = t.list(times.map((x) => clock(`2000-01-01T${x}`)));
  box.innerHTML = `<div><strong>${t.waterAt(nice)}</strong><p>${t.waterWhy(v.litresPerDay.toFixed(1))}</p></div>
<div class="acts">${was ? '' : `<button type="button" id="ics">${t.remind}</button>`}<button type="button" id="print">${t.print}</button></div>`;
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
  const steps = t.cardSteps(times.join(', '));
  const step = (d: string, i: number) => `<li><svg viewBox="0 0 80 80" aria-hidden="true">${d}</svg><p>${steps[i]}</p></li>`;
  const pot = '<path d="M14 26h52l-6 40H20z" fill="none" stroke="#000" stroke-width="3"/><path d="M26 26h28l-4 30H30z" fill="none" stroke="#000" stroke-width="3"/>';
  $('#card').innerHTML = `<h1>${t.cardTitle}</h1><p class="where">${esc(t.cardWhere(place.name, limit))}</p><ol>
${step(pot + '<path d="M18 40h9M19 50h10M53 40h9M51 50h10" stroke="#000" stroke-width="3" stroke-dasharray="2 4"/>', 0)}
${step(pot + '<path d="M40 4c6 8 8 11 8 14a8 8 0 0 1-16 0c0-3 2-6 8-14z"/>', 1)}
${step(pot + '<rect x="33" y="32" width="14" height="18" rx="2"/>', 2)}
${step(pot + '<path d="M8 26q8-9 16 0t16 0 16 0 16 0" fill="none" stroke="#000" stroke-width="4"/>', 3)}
${step('<circle cx="40" cy="40" r="13"/><path d="M40 8v12M40 60v12M8 40h12M60 40h12M17 17l9 9M54 54l9 9M63 17l-9 9M26 54l-9 9" stroke="#000" stroke-width="4"/><path d="M10 70L70 10" stroke="#000" stroke-width="6"/>', 4)}
</ol><p>${t.cardFoot}</p>${t === packs.en ? '' : `<p>${$('.note').textContent}</p>`}`;
}

function renderYear() {
  if (!year) return;
  yearHours = simulate(year, setup.offset ? { ...setup, offset: 0 } : setup).slice(24);
  const whole = Math.floor(yearHours.length / 24) * 24;
  yearHours = yearHours.slice(0, whole);
  const v = judge(yearHours, limit);
  $('#year-sub').textContent = t.yearSub(place.name, limit, v.shelfHours, v.potHours);
  drawHeat(yearHours, limit - MARGIN, (day) => {
    replay = Math.min(day, whole / 24 - 7);
    renderWeek();
    $('#answer').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
  const by = new Map<string, Hour[]>();
  for (const h of yearHours) { const k = h.time.slice(0, 7); by.set(k, [...(by.get(k) ?? []), h]); }
  const rows = [...by].map(([k, hs]) => ({ k, part: hs.length < 27 * 24, v: judge(hs, limit) }));
  const head = rows.map((r) => `<th class="n" scope="col">${monthName(+r.k.slice(5) - 1)}${r.part ? '*' : ''}</th>`).join('');
  const cells = (f: (v: Verdict) => string) => rows.map((r) => `<td class="n">${f(r.v)}</td>`).join('');
  $('#months').innerHTML = `<caption>${t.monthsCaption(rows.some((r) => r.part))}</caption><thead><tr><td></td>${head}</tr></thead><tbody><tr><th scope="row">${t.onShelf}</th>${cells((x) => n(x.shelfHours))}</tr><tr><th scope="row">${t.inClayPot}</th>${cells((x) => n(x.potHours))}</tr></tbody>`;
}

function fail(where: string, e: unknown) {
  const offline = !navigator.onLine;
  const msg = offline ? t.errOffline : e instanceof TypeError ? t.errReach : (e as Error).message;
  $(where).innerHTML = where === '#verdict'
    ? `<h1>${t.noForecast}</h1><p>${esc(msg)}</p><button type="button" class="again">${t.again}</button>` : esc(msg);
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
  $('#year-sub').textContent = t.yearLoading;
  const a = forecast(p).then((r) => { if (mine === ticket) { live = r; if (replay === null) renderWeek(); } })
    .catch((e) => {
      if (mine !== ticket) return;
      fail('#verdict', e);
      // Never leave another place's numbers on screen.
      $('#chart').innerHTML = ''; $('#todo').innerHTML = ''; $('#sure').textContent = ''; $('#week-sub').textContent = '';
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
      : `<li class="none">${t.noPlace}</li>`;
    list.hidden = false; box.setAttribute('aria-expanded', 'true');
    if (sel >= 0) box.setAttribute('aria-activedescendant', `m${sel}`);
  };
  const choose = (i: number) => { if (found[i]) { close(); box.blur(); open(found[i]); } };
  const look = async (pickFirst = false) => {
    ctl?.abort(); ctl = new AbortController();
    const q = box.value.split(',')[0].trim();
    if (q.length < 2) return close();
    try { found = await search(q, ctl.signal); sel = -1; if (pickFirst && found.length) choose(0); else paint(); }
    catch (e) { if ((e as Error).name !== 'AbortError') { list.innerHTML = `<li class="none">${t.searchDown}</li>`; list.hidden = false; } }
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
    if (!navigator.geolocation) { b.textContent = t.noGeo; return; }
    b.textContent = t.finding;
    navigator.geolocation.getCurrentPosition(
      (g) => { b.textContent = t.here; open({ name: t.myPlace, region: '', lat: +g.coords.latitude.toFixed(2), lon: +g.coords.longitude.toFixed(2) }); },
      () => { b.textContent = t.blocked; }, { timeout: 10000, maximumAge: 6e5 });
  });
}

function fromHash(): Place | null {
  const m = location.hash.match(/^#at=(-?[\d.]+),(-?[\d.]+),([^,]*),?(.*)$/);
  if (!m) return null;
  const lat = +m[1], lon = +m[2];
  if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) return null;
  try { return { lat, lon, name: decodeURIComponent(m[3]) || t.thisPlace, region: decodeURIComponent(m[4]) }; } catch { return null; }
}

$('#tries').innerHTML = TRIES.map((p, i) => `<button type="button" data-i="${i}">${p.name}</button>`).join('');
$('#tries').addEventListener('click', (e) => { const i = (e.target as HTMLElement).dataset.i; if (i) open(TRIES[+i]); });

const english = new Map([...document.querySelectorAll<HTMLElement>('[data-t]')].map((e) => [e, e.innerHTML]));
/** Put every visible word into one language, keeping the place, limit and room as they are. */
function applyLang(l: Lang) {
  setLang(l);
  document.documentElement.lang = l;
  $<HTMLSelectElement>('#lang').value = l;
  for (const [e, was] of english) e.innerHTML = l === 'en' ? was : PAGE[l][e.dataset.t!];
  $('.note').hidden = l === 'en';
  mountPot();
  $('#here').textContent = t.here;
  $('#room').innerHTML = (Object.keys(ROOMS) as Setup['room'][]).map((k) => `<option value="${k}">${t.rooms[k]}</option>`).join('');
  $<HTMLSelectElement>('#room').value = setup.room;
  $('#studies').innerHTML = `<thead><tr>${t.studyHead.map((h, i) => `<th${i > 0 && i < 5 ? ' class="n"' : ''}>${h}</th>`).join('')}</tr></thead><tbody>${STUDIES.map((s) => `<tr class="${s.role}"><td>${s.place}<br><a href="${s.url}">${s.source}</a></td><td class="n">${s.room.toFixed(1)}°</td><td class="n">${s.rh}%</td><td class="n">${s.measured[0] === s.measured[1] ? deg(s.measured[0]) : t.to(deg(s.measured[0]), deg(s.measured[1]))}</td><td class="n"><b>${deg(predict(s))}</b></td><td>${s.role === 'calibration' ? `<b>${t.fitted}</b> ` : `<b>${t.blind}</b> `}${s.note}</td></tr>`).join('')}</tbody>`;
}
$('#lang').innerHTML = (Object.keys(LANGS) as Lang[]).map((l) => `<option value="${l}" lang="${l}">${LANGS[l]}</option>`).join('');
let kept: string | null = null;
try { kept = localStorage.getItem('claykeep-lang'); } catch { /* storage may be blocked */ }
applyLang(firstLang(location.search, kept, navigator.languages));
$('#lang').addEventListener('change', (e) => {
  const l = (e.target as HTMLSelectElement).value as Lang;
  try { localStorage.setItem('claykeep-lang', l); } catch { /* storage may be blocked */ }
  // A language in the link was a starting point. The choice made here replaces it.
  history.replaceState(null, '', location.pathname + location.hash);
  applyLang(l); relabelMap(); redraw();
});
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
