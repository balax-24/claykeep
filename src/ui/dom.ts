export const $ = <T extends Element = HTMLElement>(sel: string) => document.querySelector(sel) as T;

const ENT: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ENT[c]);

export const deg = (t: number) => `${t.toFixed(1)}°`;

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Times from the weather service are local wall-clock strings, so read them as UTC and never convert. */
export const asDate = (t: string) => new Date(t + ':00Z');
export const dayName = (t: string) => DAYS[asDate(t).getUTCDay()];
export const dayMonth = (t: string) => `${asDate(t).getUTCDate()} ${MONTHS[asDate(t).getUTCMonth()]}`;
export const clock = (t: string) => {
  const h = +t.slice(11, 13);
  return `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`;
};

export function tip(html: string | null, x = 0, y = 0) {
  const box = $('#tip');
  if (html === null) { box.hidden = true; return; }
  box.innerHTML = html;
  box.hidden = false;
  const r = box.getBoundingClientRect();
  box.style.left = `${Math.max(8, Math.min(innerWidth - r.width - 8, x + 14))}px`;
  box.style.top = `${y - r.height - 12 < 8 ? y + 18 : y - r.height - 12}px`;
}
