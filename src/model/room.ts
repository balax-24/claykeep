import { satVapour, vapour } from './psychro.ts';
import { SPOT, stepPot, waterLoss, WET_SHARE, type Spot } from './pot.ts';

export interface Weather {
  /** Local wall-clock hours, "2027-05-01T14:00". */
  time: string[];
  temp: number[];
  rh: number[];
  pressure: number[];
  sun: number[];
}

/**
 * How a building turns outdoor weather into indoor temperature.
 * These are plain assumptions, not fitted values, which is why the app lets
 * people correct them with one thermometer reading.
 */
export const ROOMS = {
  thick: { lagHours: 10, sunGain: 3 },
  tin: { lagHours: 1.5, sunGain: 8 },
  shade: { lagHours: 0.5, sunGain: 0 },
} as const;
export type RoomKind = keyof typeof ROOMS;

export interface Setup {
  room: RoomKind;
  spot: Spot;
  /** Correction from a real thermometer, °C. */
  offset: number;
  /** Share of the pot surface that is evaporating. Defaults to the fitted value. */
  wet?: number;
  /** Multiplies how slowly the building responds to outdoor heat. */
  slow?: number;
}

export interface Hour {
  time: string;
  outside: number;
  rh: number;
  room: number;
  pot: number;
  litres: number;
}

/** Run room and pot through a weather series, hour by hour. */
export function simulate(w: Weather, s: Setup): Hour[] {
  const { lagHours, sunGain } = ROOMS[s.room];
  const hc = SPOT[s.spot];
  const keep = Math.exp(-1 / (lagHours * (s.slow ?? 1)));
  const wet = s.wet ?? WET_SHARE;
  const firstDay = w.temp.slice(0, 24);
  let air = firstDay.reduce((a, b) => a + b, 0) / firstDay.length;
  let pot = air - 3;
  const out: Hour[] = [];
  for (let i = 0; i < w.time.length; i++) {
    const drive = w.temp[i] + (sunGain * w.sun[i]) / 1000;
    air = drive + (air - drive) * keep;
    const room = air + s.offset;
    // Open windows: indoor air holds the same moisture as outdoor air, up to saturation.
    const ea = Math.min(vapour(w.temp[i], w.rh[i]), satVapour(room));
    pot = stepPot(pot, room, ea, w.pressure[i], hc, wet);
    out.push({
      time: w.time[i], outside: w.temp[i], rh: (100 * ea) / satVapour(room), room, pot,
      litres: waterLoss(pot, ea, w.pressure[i], hc, wet),
    });
  }
  return out;
}
