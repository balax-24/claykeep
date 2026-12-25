/**
 * Precompute the world atlas from a year of hourly reanalysis weather.
 * Raw responses are cached in .cache so a rerun costs no network calls.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { CITIES } from './cities.ts';
import { simulate, type Weather } from '../src/model/room.ts';
import { judge } from '../src/model/verdict.ts';

const YEAR = 2025;
const LIMITS = [30, 25];
/** What-if: add this many degrees to every hour and keep relative humidity as it was. */
const WARMING = [0, 1, 2, 3];
const CACHE = '.cache/atlas';
mkdirSync(CACHE, { recursive: true });

async function load(lat: number, lon: number): Promise<Weather> {
  const file = `${CACHE}/${lat}_${lon}.json`;
  if (existsSync(file)) return JSON.parse(readFileSync(file, 'utf8'));
  const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lon}`
    + `&start_date=${YEAR - 1}-12-30&end_date=${YEAR}-12-31&timezone=auto`
    + '&hourly=temperature_2m,relative_humidity_2m,surface_pressure,shortwave_radiation';
  for (let attempt = 1; ; attempt++) {
    const r = await fetch(url);
    if (r.ok) {
      const h = (await r.json()).hourly;
      const w: Weather = { time: h.time, temp: h.temperature_2m, rh: h.relative_humidity_2m, pressure: h.surface_pressure, sun: h.shortwave_radiation };
      writeFileSync(file, JSON.stringify(w));
      return w;
    }
    // Free service: when it asks us to slow down, wait for the next minute.
    if (r.status !== 429 || attempt === 4) throw new Error(`${lat},${lon}: HTTP ${r.status} ${await r.text()}`);
    await new Promise((ok) => setTimeout(ok, 61_000));
  }
}

const rows: unknown[] = [];
const queue = [...CITIES];
const failed: string[] = [];
async function worker() {
  for (let c = queue.shift(); c; c = queue.shift()) {
    const [name, country, lat, lon] = c;
    try {
      const w = await load(lat, lon);
      if (w.temp.some((v) => v == null)) throw new Error('gaps in weather record');
      const runs = WARMING.map((d) => simulate({ ...w, temp: w.temp.map((t) => t + d) }, { room: 'thick', spot: 'still', offset: 0 }).slice(48));
      const byLimit = LIMITS.map((limit) => [`l${limit}`, runs.map((hours) => {
        const y = judge(hours, limit);
        const months = Array.from({ length: 12 }, (_, m) => judge(hours.filter((h) => +h.time.slice(5, 7) === m + 1), limit));
        return [[y.shelfHours, y.potHours], ...months.map((m) => [m.shelfHours, m.potHours])];
      })]);
      rows.push({ name, country, lat, lon, ...Object.fromEntries(byLimit) });
    } catch (e) { failed.push(`${name}: ${(e as Error).message}`); }
  }
}
await Promise.all(Array.from({ length: 4 }, worker));
rows.sort((a: any, b: any) => a.name.localeCompare(b.name));
writeFileSync('src/data/atlas.json', JSON.stringify({ year: YEAR, cities: rows }));
console.log(`${rows.length} cities written, ${failed.length} failed`);
failed.forEach((f) => console.log('  ' + f));
