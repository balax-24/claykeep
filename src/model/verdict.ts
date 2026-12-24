import type { Hour } from './room.ts';

/** The model must clear the limit by this much before we call it cool enough, °C. */
export const MARGIN = 1;
/** Insulin that has frozen must be thrown away, so warn well before 0 °C. */
export const COLD = 3;

export type Outcome = 'shelf-ok' | 'pot-works' | 'pot-helps' | 'pot-fails' | 'too-cold';

export interface Verdict {
  outcome: Outcome;
  hours: number;
  shelfHours: number;
  potHours: number;
  shelfPeak: number;
  potPeak: number;
  meanCooling: number;
  litresPerDay: number;
}

export const isHot = (t: number, limit: number) => t > limit - MARGIN;

export function judge(hours: Hour[], limit: number): Verdict {
  let shelfHours = 0, potHours = 0, shelfPeak = -99, potPeak = -99, cooling = 0, litres = 0, low = 99;
  for (const h of hours) {
    if (isHot(h.room, limit)) shelfHours++;
    if (isHot(h.pot, limit)) potHours++;
    shelfPeak = Math.max(shelfPeak, h.room);
    potPeak = Math.max(potPeak, h.pot);
    low = Math.min(low, h.room);
    cooling += h.room - h.pot;
    litres += h.litres;
  }
  const n = hours.length;
  const outcome: Outcome =
    shelfHours === 0 ? (low < COLD ? 'too-cold' : 'shelf-ok')
    : potHours === 0 ? 'pot-works'
    : potHours <= shelfHours * 0.6 ? 'pot-helps'
    : 'pot-fails';
  return {
    outcome, hours: n, shelfHours, potHours, shelfPeak, potPeak,
    meanCooling: cooling / n, litresPerDay: (litres / n) * 24,
  };
}

/** Sand in the gap holds roughly this much usable water, litres. */
export const RESERVE = 1;

/** Refill times that keep the sand from drying out, chosen from sociable hours. */
export function refillTimes(litresPerDay: number): string[] {
  const n = Math.max(1, Math.ceil(litresPerDay / RESERVE));
  if (n === 1) return ['07:00'];
  if (n === 2) return ['07:00', '19:00'];
  return ['07:00', '13:00', '20:00'];
}
