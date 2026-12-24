import { describe, expect, it } from 'vitest';
import { refillCalendar } from '../src/ui/ics.ts';
import { colour } from '../src/ui/heat.ts';
import { cities, kindOf } from '../src/ui/map.ts';

describe('watering reminders', () => {
  const ics = refillCalendar(['07:00', '19:00'], '2027-05-01', 'Aden, Yemen; coast');
  it('makes one repeating event for each watering time', () => {
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(2);
    expect(ics).toContain('DTSTART:20270501T190000');
    expect(ics).toContain('RRULE:FREQ=DAILY;COUNT=7');
  });
  it('escapes commas and semicolons as calendars require', () => {
    expect(ics).toContain('Aden\\, Yemen\\; coast');
  });
});

describe('colour and categories', () => {
  it('never paints a too-hot hour blue, or a safe hour orange', () => {
    for (let d = 0.02; d < 15; d += 0.5) { const [r, , b] = colour(d); expect(r).toBeGreaterThan(b); }
    for (let d = -15; d <= -2; d += 0.5) { const [r, , b] = colour(d); expect(b).toBeGreaterThan(r); }
  });
  it('sorts places by the share of hot hours rescued', () => {
    expect([kindOf(0, 0), kindOf(100, 10), kindOf(100, 60), kindOf(100, 61)]).toEqual(['none', 'works', 'helps', 'fails']);
  });
});

describe('atlas', () => {
  it('has twelve months that add up to the year for every place and limit', () => {
    for (const c of cities) for (const rows of [c.l30, c.l25]) {
      expect(rows).toHaveLength(13);
      for (const k of [0, 1]) expect(rows.slice(1).reduce((s, m) => s + m[k], 0)).toBe(rows[0][k]);
    }
  });
  it('never finds more hot hours at 30 °C than at 25 °C', () => {
    for (const c of cities) expect(c.l30[0][0]).toBeLessThanOrEqual(c.l25[0][0]);
  });
});
