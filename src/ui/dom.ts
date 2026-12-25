import { t as words } from '../i18n.ts';

export const $ = <T extends Element = HTMLElement>(sel: string) => document.querySelector(sel) as T;

const ENT: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ENT[c]);

export const deg = (t: number) => `${t.toFixed(1)}°`;

/** Month name, 0 for January. */
export const monthName = (m: number) => words.month(new Date(Date.UTC(2026, m, 15)));

/** Times from the weather service are local wall-clock strings, so read them as UTC and never convert. */
export const asDate = (t: string) => new Date(t + ':00Z');
export const dayName = (t: string) => words.day(asDate(t));
export const dayMonth = (t: string) => `${asDate(t).getUTCDate()} ${words.month(asDate(t))}`;
export const clock = (t: string) => words.hour(+t.slice(11, 13));

export function tip(html: string | null, x = 0, y = 0) {
  const box = $('#tip');
  if (html === null) { box.hidden = true; return; }
  box.innerHTML = html;
  box.hidden = false;
  const r = box.getBoundingClientRect();
  box.style.left = `${Math.max(8, Math.min(innerWidth - r.width - 8, x + 14))}px`;
  box.style.top = `${y - r.height - 12 < 8 ? y + 18 : y - r.height - 12}px`;
}
