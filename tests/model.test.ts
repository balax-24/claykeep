import { describe, expect, it } from 'vitest';
import { satVapour, vapour, wetBulb } from '../src/model/psychro.ts';
import { calibrate, heatFlow, SPOT, steadyPot, stepPot, waterLoss, WET_SHARE } from '../src/model/pot.ts';
import { simulate, type Weather } from '../src/model/room.ts';
import { judge, refillTimes } from '../src/model/verdict.ts';
import { CASES, runCases, spanOf } from '../src/model/range.ts';
import { predict, STUDIES } from '../src/model/studies.ts';

const flat = (n: number, temp: number, rh: number, sun = 0): Weather => ({
  time: Array.from({ length: n }, (_, i) => `h${i}`), temp: Array(n).fill(temp), rh: Array(n).fill(rh),
  pressure: Array(n).fill(1000), sun: Array(n).fill(sun),
});
const setup = { room: 'shade', spot: 'still', offset: 0 } as const;

describe('moist air', () => {
  it('matches standard saturation pressures', () => {
    expect(satVapour(0)).toBeCloseTo(6.11, 1);
    expect(satVapour(20)).toBeCloseTo(23.4, 0);
    expect(satVapour(35)).toBeCloseTo(56.2, 0);
  });
  it('gives a textbook wet bulb (30 °C, 50% is about 22 °C)', () => {
    expect(wetBulb(30, vapour(30, 50))).toBeGreaterThan(21.6);
    expect(wetBulb(30, vapour(30, 50))).toBeLessThan(22.4);
  });
  it('has no wet-bulb depression in saturated air', () => {
    expect(wetBulb(28, vapour(28, 100))).toBeCloseTo(28, 1);
  });
});

describe('pot', () => {
  it('has a physically possible wetted share', () => {
    expect(WET_SHARE).toBeGreaterThan(0.5);
    expect(WET_SHARE).toBeLessThanOrEqual(1);
  });
  it('recovers a known share when calibrated on its own output', () => {
    const t = steadyPot(32, vapour(32, 40), 1010, SPOT.still, 0.7);
    expect(calibrate(32, 40, t)).toBeCloseTo(0.7, 3);
  });
  it('is at balance at its steady temperature', () => {
    const t = steadyPot(35, 15, 1000);
    expect(heatFlow(t, 35, 15, 1000, SPOT.still, WET_SHARE)).toBeCloseTo(0, 3);
  });
  it('never goes below the wet bulb', () => {
    for (const rh of [10, 30, 60, 90]) for (const t of [20, 30, 42]) {
      expect(steadyPot(t, vapour(t, rh), 1013)).toBeGreaterThanOrEqual(wetBulb(t, vapour(t, rh)) - 0.01);
    }
  });
  it('cools less as humidity rises', () => {
    const drops = [20, 40, 60, 80].map((rh) => 34 - steadyPot(34, vapour(34, rh), 1000));
    expect([...drops].sort((a, b) => b - a)).toEqual(drops);
  });
  it('relaxes to the steady temperature', () => {
    let t = 34;
    for (let i = 0; i < 24; i++) t = stepPot(t, 34, 18, 1000);
    expect(t).toBeCloseTo(steadyPot(34, 18, 1000), 2);
  });
  it('uses litres, not millilitres or buckets, of water a day', () => {
    const t = steadyPot(38, vapour(38, 20), 1000);
    const perDay = waterLoss(t, vapour(38, 20), 1000) * 24;
    expect(perDay).toBeGreaterThan(0.5);
    expect(perDay).toBeLessThan(3);
  });
});

describe('published measurements the model was not fitted to', () => {
  for (const s of STUDIES.filter((x) => x.role === 'test')) {
    it(`${s.place}: within 1 °C of the measured range`, () => {
      expect(predict(s)).toBeGreaterThan(s.measured[0] - 1);
      expect(predict(s)).toBeLessThan(s.measured[1] + 1);
    });
  }
});

describe('room and verdict', () => {
  it('settles at outdoor temperature in steady shade', () => {
    expect(simulate(flat(48, 33, 40), setup).at(-1)!.room).toBeCloseTo(33, 2);
  });
  it('applies the thermometer correction', () => {
    const h = simulate(flat(48, 33, 40), { ...setup, offset: -2 }).at(-1)!;
    expect(h.room).toBeCloseTo(31, 2);
  });
  it('never invents humidity above 100%', () => {
    for (const h of simulate(flat(48, 30, 95), { ...setup, offset: -5 })) expect(h.rh).toBeLessThanOrEqual(100.001);
  });
  it('says the pot works in a hot dry place', () => {
    expect(judge(simulate(flat(72, 38, 15), setup).slice(24), 30).outcome).toBe('pot-works');
  });
  it('says the pot fails in a hot wet place', () => {
    expect(judge(simulate(flat(72, 34, 85), setup).slice(24), 30).outcome).toBe('pot-fails');
  });
  it('says the shelf is fine when it is mild', () => {
    expect(judge(simulate(flat(72, 22, 50), setup).slice(24), 30).outcome).toBe('shelf-ok');
  });
  it('warns when it is close to freezing', () => {
    expect(judge(simulate(flat(72, 1, 50), setup).slice(24), 30).outcome).toBe('too-cold');
  });
  it('keeps a safety margin under the limit', () => {
    expect(judge(simulate(flat(72, 29.5, 90), setup).slice(24), 30).shelfHours).toBe(48);
  });
  it('asks for more refills when more water is lost', () => {
    expect(refillTimes(0.4)).toHaveLength(1);
    expect(refillTimes(1.5)).toHaveLength(2);
    expect(refillTimes(2.6)).toHaveLength(3);
  });
});

describe('range when the pot or room differs', () => {
  const w = flat(96, 34, 40, 300), base = { room: 'thick', spot: 'still', offset: 0 } as const;
  const main = simulate(w, base);
  it('covers a wet share the Mali average implies', () => {
    const mali = STUDIES.find((s) => s.place === 'Samanko, Mali')!;
    const f = calibrate(mali.room, mali.rh, mali.measured[0]);
    expect(f).toBeGreaterThan(CASES.wet[0]); expect(f).toBeLessThan(CASES.wet[1]);
  });
  it('always contains the main estimate', () => {
    spanOf(main, runCases(w, base)).forEach((s, i) => {
      expect(s.roomLo).toBeLessThanOrEqual(main[i].room); expect(s.roomHi).toBeGreaterThanOrEqual(main[i].room);
      expect(s.potLo).toBeLessThanOrEqual(main[i].pot); expect(s.potHi).toBeGreaterThanOrEqual(main[i].pot);
    });
  });
  it('makes every case agree with a thermometer reading, which narrows the room', () => {
    const offset = 1.2, fixed = simulate(w, { ...base, offset }), reading = { index: 60, room: fixed[60].room };
    const cases = runCases(w, { ...base, offset }, reading);
    for (const c of cases) expect(c[60].room).toBeCloseTo(reading.room, 6);
    const width = (s: { roomLo: number; roomHi: number }) => s.roomHi - s.roomLo;
    expect(width(spanOf(fixed, cases)[80])).toBeLessThan(width(spanOf(main, runCases(w, base))[80]));
  });
});
