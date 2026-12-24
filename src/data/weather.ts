import type { Weather } from '../model/room.ts';

export interface Place { name: string; region: string; lat: number; lon: number }

const FIELDS = 'temperature_2m,relative_humidity_2m,surface_pressure,shortwave_radiation';
export const SPINUP = 48;

async function getJson(url: string): Promise<any> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(r.status === 429 ? 'The free weather service is busy. Wait a minute, then try again.' : `The weather service answered with an error (${r.status}).`);
  return r.json();
}

function toWeather(json: any): Weather {
  const h = json.hourly;
  const keep = h.time.map((_: string, i: number) => i).filter((i: number) =>
    h.temperature_2m[i] != null && h.relative_humidity_2m[i] != null && h.surface_pressure[i] != null);
  const pick = (a: number[]) => keep.map((i: number) => a[i] ?? 0);
  return { time: keep.map((i: number) => h.time[i]), temp: pick(h.temperature_2m), rh: pick(h.relative_humidity_2m), pressure: pick(h.surface_pressure), sun: pick(h.shortwave_radiation) };
}

const at = (p: Place) => `latitude=${p.lat.toFixed(3)}&longitude=${p.lon.toFixed(3)}&hourly=${FIELDS}&timezone=auto`;

/** Two past days let the building and the pot settle before the forecast starts. */
export async function forecast(p: Place): Promise<{ weather: Weather; now: string }> {
  const j = await getJson(`https://api.open-meteo.com/v1/forecast?${at(p)}&past_days=2&forecast_days=8`);
  const local = new Date(Date.now() + j.utc_offset_seconds * 1000).toISOString().slice(0, 13) + ':00';
  return { weather: toWeather(j), now: local };
}

const iso = (d: Date) => d.toISOString().slice(0, 10);

/** The latest full year of recorded weather. The archive runs a few days behind. */
export async function lastYear(p: Place, today = new Date()): Promise<Weather> {
  const end = new Date(today.getTime() - 7 * 864e5);
  const start = new Date(end.getTime() - 366 * 864e5);
  return toWeather(await getJson(`https://archive-api.open-meteo.com/v1/archive?${at(p)}&start_date=${iso(start)}&end_date=${iso(end)}`));
}

export async function search(q: string, signal?: AbortSignal): Promise<Place[]> {
  const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=6&language=en&name=${encodeURIComponent(q)}`, { signal });
  if (!r.ok) throw new Error('Place search is not answering.');
  const j = await r.json();
  return (j.results ?? []).map((x: any) => ({ name: x.name, region: [x.admin1, x.country].filter(Boolean).join(', '), lat: x.latitude, lon: x.longitude }));
}
