import { describe, expect, it } from 'vitest';
import { refillCalendar } from '../src/ui/ics.ts';
import { colour } from '../src/ui/heat.ts';
import { cities, kindOf } from '../src/ui/map.ts';
import { firstLang, PAGE, packs, type Facts, type Lang } from '../src/i18n.ts';
import type { Outcome } from '../src/model/verdict.ts';
import { readFileSync } from 'node:fs';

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
  it('has twelve months that add up to the year for every place, limit and warming step', () => {
    for (const c of cities) for (const runs of [c.l30, c.l25]) {
      expect(runs).toHaveLength(4);
      for (const rows of runs) {
        expect(rows).toHaveLength(13);
        for (const k of [0, 1]) expect(rows.slice(1).reduce((s, m) => s + m[k], 0)).toBe(rows[0][k]);
      }
    }
  });
  it('never finds more hot hours at 30 °C than at 25 °C', () => {
    for (const c of cities) c.l30.forEach((run, d) => expect(run[0][0]).toBeLessThanOrEqual(c.l25[d][0][0]));
  });
  it('never loses hot hours, on the shelf or in the pot, as the world warms', () => {
    for (const c of cities) for (const runs of [c.l30, c.l25]) for (const d of [1, 2, 3]) for (const k of [0, 1]) {
      expect(runs[d][0][k]).toBeGreaterThanOrEqual(runs[d - 1][0][k]);
    }
  });
  it('matches the figures quoted in the README', () => {
    const works = [0, 1, 2, 3].map((d) => cities.filter((c) => kindOf(c.l30[d][0][0], c.l30[d][0][1]) === 'works').length);
    expect(works).toEqual([119, 110, 94, 61]);
  });
});

describe('languages', () => {
  const html = readFileSync('index.html', 'utf8');
  const keys = [...html.matchAll(/data-t="(\w+)"/g)].map((m) => m[1]);
  const facts: Facts = { was: false, shelf: 53, pot: 17, shelfPeak: '32.1°', potPeak: '23.3°', limit: 30, gap: ['Mon 3 pm', 'Tue 4 am'] };
  for (const l of ['ta', 'hi'] as const) {
    it(`${l}: translates every piece of page text and nothing extra`, () => {
      expect(Object.keys(PAGE[l]).sort()).toEqual([...new Set(keys)].sort());
      for (const v of Object.values(PAGE[l])) expect(v.trim()).not.toBe('');
    });
    it(`${l}: marks the translation as unchecked`, () => { expect(PAGE[l].note).toContain('AI'); });
  }
  for (const l of Object.keys(packs) as Lang[]) {
    it(`${l}: keeps every number in the verdict`, () => {
      const say = (o: Outcome) => packs[l].verdict(o, facts).body;
      expect(say('shelf-ok')).toContain('32.1°'); expect(say('shelf-ok')).toContain('30°');
      expect(say('pot-works')).toContain('53'); expect(say('pot-works')).toContain('23.3°');
      for (const o of ['pot-helps', 'pot-fails'] as const) for (const x of ['53', '17', '32.1°', 'Mon 3 pm', 'Tue 4 am']) expect(say(o)).toContain(x);
      expect(new Set((['shelf-ok', 'too-cold', 'pot-works', 'pot-helps', 'pot-fails'] as const).map((o) => packs[l].verdict(o, facts).head)).size).toBe(5);
    });
    it(`${l}: keeps every number in the range and world lines`, () => {
      const sure = packs[l].sure({ outcome: 'pot-helps', best: 12, worst: 88, shelfWorst: 90, measured: false });
      expect(sure).toContain('12'); expect(sure).toContain('88');
      const world = packs[l].world({ month: null, year: 2025, limit: 30, hot: 131, all: 134, works: 94, fails: 7, warm: 2 });
      for (const x of ['2025', '30', '131', '134', '94', '7', '2 °C']) expect(world).toContain(x);
    });
  }
  it('picks the language from the link, then the last choice, then the browser', () => {
    expect(firstLang('?lang=hi', 'ta', ['en'])).toBe('hi');
    expect(firstLang('', 'ta', ['hi-IN'])).toBe('ta');
    expect(firstLang('', null, ['fr-FR', 'ta-IN', 'en'])).toBe('ta');
    expect(firstLang('?lang=toString', null, ['fr'])).toBe('en');
  });
});
