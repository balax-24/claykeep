/** Saturation vapour pressure over water, hPa (Magnus form, WMO coefficients). */
export function satVapour(tC: number): number {
  return 6.112 * Math.exp((17.62 * tC) / (243.12 + tC));
}

/** Actual vapour pressure, hPa, from temperature and relative humidity in percent. */
export function vapour(tC: number, rh: number): number {
  return satVapour(tC) * Math.min(100, Math.max(0, rh)) / 100;
}

/** Psychrometric constant, hPa/K, for a freely ventilated surface at the given pressure. */
export function psychroConstant(pressureHpa: number): number {
  return 0.000665 * pressureHpa;
}

/** Solve f(x) = 0 for a function that rises with x. */
export function bisect(f: (x: number) => number, lo: number, hi: number): number {
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (f(mid) > 0) hi = mid;
    else lo = mid;
  }
  return (lo + hi) / 2;
}

/** Wet-bulb temperature, °C: the coldest that evaporation alone could make anything. */
export function wetBulb(tC: number, ea: number, pressureHpa = 1013): number {
  const g = psychroConstant(pressureHpa);
  return bisect((t) => satVapour(t) - ea - g * (tC - t), tC - 45, tC);
}
