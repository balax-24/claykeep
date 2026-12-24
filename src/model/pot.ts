import { bisect, psychroConstant, satVapour } from './psychro.ts';

/**
 * Heat balance of a clay pot-in-pot cooler with wet sand in the gap.
 *
 * Heat arrives from the room by air movement and by radiation.
 * Heat leaves as water evaporates from the damp clay.
 *
 *   C dT/dt = A (hc + hr)(Troom - T)  -  A f (hc / g)(es(T) - ea)
 *
 * f, the share of the surface that is really evaporating, is the only fitted number.
 */
export const POT = {
  /** Evaporating and heat-gaining surface, m²: side and top of a 33.5 x 28 cm outer pot. */
  area: 0.383,
  /** Heat capacity, J/K: about 12 litres of wet sand and clay. */
  heatCapacity: 30000,
  /** Radiative exchange with the room, W/m²K, emissivity 0.95 near 27 °C. */
  hr: 5.8,
} as const;

/** Convective coefficient, W/m²K. */
export const SPOT = { still: 3.5, breezy: 7 } as const;
export type Spot = keyof typeof SPOT;

const LATENT = 2.43e6; // J per kg of water near 30 °C

/** Net heat flow into the pot, W. */
export function heatFlow(pot: number, room: number, ea: number, pressure: number, hc: number, f: number): number {
  const gain = (hc + POT.hr) * (room - pot);
  // A damp surface cannot gain water faster than it can condense, so the sign is left free.
  const loss = f * (hc / psychroConstant(pressure)) * (satVapour(pot) - ea);
  return POT.area * (gain - loss);
}

/** Temperature the pot settles at if the room stays constant, °C. */
export function steadyPot(room: number, ea: number, pressure: number, hc: number = SPOT.still, f = WET_SHARE): number {
  return bisect((t) => -heatFlow(t, room, ea, pressure, hc, f), room - 45, room + 5);
}

/** Water leaving the pot, litres per hour. */
export function waterLoss(pot: number, ea: number, pressure: number, hc: number = SPOT.still, f = WET_SHARE): number {
  const watts = POT.area * f * (hc / psychroConstant(pressure)) * (satVapour(pot) - ea);
  return Math.max(0, (watts / LATENT) * 3600);
}

/** Advance the pot by one hour in short stable steps. */
export function stepPot(pot: number, room: number, ea: number, pressure: number, hc: number = SPOT.still, f = WET_SHARE): number {
  const n = 12;
  const dt = 3600 / n;
  let t = pot;
  for (let i = 0; i < n; i++) t += (heatFlow(t, room, ea, pressure, hc, f) * dt) / POT.heatCapacity;
  return t;
}

/** Conditions reported by Taerahkun & Sriphrapradang 2022 for their best clay pot. */
export const CALIBRATION = { room: 27.3, rh: 78.2, pot: 25.3 } as const;

/** Find f so the model reproduces one published measurement. */
export function calibrate(room: number, rh: number, pot: number, hc: number = SPOT.still, pressure = 1010): number {
  const ea = (satVapour(room) * rh) / 100;
  return ((hc + POT.hr) * (room - pot)) / ((hc / psychroConstant(pressure)) * (satVapour(pot) - ea));
}

export const WET_SHARE = calibrate(CALIBRATION.room, CALIBRATION.rh, CALIBRATION.pot);
