import { simulate, type Hour, type Setup, type Weather } from './room.ts';

/**
 * How far the answer moves if the pot or the room is not what we assumed.
 * This is a spread of plausible cases, not a statistical confidence interval.
 */
export const CASES = {
  /** Share of the surface that is wet: a patchy pot, and a perfect one. */
  wet: [0.75, 1],
  /** Rooms that run warmer and react fast, or cooler and react slowly. */
  rooms: [{ bias: 1.5, slow: 0.6 }, { bias: -1.5, slow: 1.5 }],
} as const;

export interface Span { roomLo: number; roomHi: number; potLo: number; potHi: number }

/**
 * Run every case. With a thermometer reading, each case is shifted to pass through
 * that reading, so the spread shrinks to what one reading cannot settle.
 */
export function runCases(w: Weather, s: Setup, reading?: { index: number; room: number }): Hour[][] {
  return CASES.rooms.flatMap(({ bias, slow }) => CASES.wet.map((wet) => {
    const offset = reading ? reading.room - simulate(w, { ...s, slow, wet, offset: 0 })[reading.index].room : s.offset + bias;
    return simulate(w, { ...s, slow, wet, offset });
  }));
}

export function spanOf(main: Hour[], cases: Hour[][]): Span[] {
  return main.map((h, i) => {
    const rooms = [h.room, ...cases.map((c) => c[i].room)], pots = [h.pot, ...cases.map((c) => c[i].pot)];
    return { roomLo: Math.min(...rooms), roomHi: Math.max(...rooms), potLo: Math.min(...pots), potHi: Math.max(...pots) };
  });
}
