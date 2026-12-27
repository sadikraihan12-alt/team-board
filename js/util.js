// Small helpers used on every page

// html`...` escapes every value, so text typed by people can never run as code
class Safe { constructor(s) { this.s = s; } toString() { return this.s; } }
const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const put = v => v == null || v === false ? '' : v instanceof Safe ? v.s : Array.isArray(v) ? v.map(put).join('') : esc(v);
export const html = (parts, ...values) => new Safe(parts.reduce((out, p, i) => out + put(values[i - 1]) + p));

export const STATUS = { planned: 'Planned', ongoing: 'Ongoing', review: 'Posted for review', revision: 'Revision ongoing', completed: 'Completed' };
export const PRIORITY = { highest: 'Highest', high: 'High', mid: 'Mid', low: 'Low' };
const RANK = Object.keys(PRIORITY);
export const urgentFirst = (a, b) => RANK.indexOf(a.priority) - RANK.indexOf(b.priority) || (a.due_date || '9').localeCompare(b.due_date || '9') || a.project_id - b.project_id;

// Dates are plain text like 2027-01-14, so no time zone can move them by a day
const D = iso => new Date(iso + 'T00:00:00Z');
const show = (iso, o) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...o }).format(D(iso));
export const addDays = (iso, n) => new Date(D(iso).getTime() + n * 864e5).toISOString().slice(0, 10);
export const daysBetween = (a, b) => Math.round((D(b) - D(a)) / 864e5);
export const short = iso => iso ? show(iso, { day: 'numeric', month: 'short' }) : 'Not set';
export const long = iso => show(iso, { day: 'numeric', month: 'long' });
export const weekday = (iso, w = 'short') => show(iso, { weekday: w });
export const monthName = m => show(m + '-01', { month: 'long' });
export const lastDay = m => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5), 0)).getUTCDate();
export const moveMonth = (m, n) => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5) - 1 + n, 1)).toISOString().slice(0, 7);
export const monthDays = m => Array.from({ length: lastDay(m) }, (_, i) => m + '-' + String(i + 1).padStart(2, '0'));
export const satColumn = iso => (D(iso).getUTCDay() + 1) % 7;               // the week starts on Saturday
export const dhakaDate = t => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(t);
export const count = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');

// Clock times, always shown in Dhaka time
export const clock = t => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', hour: '2-digit', minute: '2-digit' }).format(new Date(t));
export const at = (day, time) => new Date(`${day}T${time.slice(0, 5)}:00+06:00`);
export const hm = min => { const m = Math.max(0, Math.floor(min)); return m < 60 ? m + 'm' : Math.floor(m / 60) + 'h ' + String(m % 60).padStart(2, '0') + 'm'; };
export const ticking = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return [s / 3600, s / 60 % 60, s % 60].map(n => String(Math.floor(n)).padStart(2, '0')).join(':'); };

// Makes a small 640 x 400 JPEG from any picture, so the database stays light
export async function smallPicture(file, W = 640, H = 400, most = 110000) {
  const img = new Image(), url = URL.createObjectURL(file);
  try {
    img.src = url;
    await img.decode();
  } catch { throw new Error('This file is not a picture I can read. Try a JPG or PNG.'); } finally { URL.revokeObjectURL(url); }
  const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d');
  const W0 = img.naturalWidth, H0 = img.naturalHeight, place = k => g.drawImage(img, (W - W0 * k) / 2, (H - H0 * k) / 2, W0 * k, H0 * k);
  const fill = Math.max(W / W0, H / H0), fit = Math.min(W / W0, H / H0);
  g.fillStyle = '#fff';
  g.fillRect(0, 0, W, H);
  // Close to the right shape: fill the frame. Otherwise show the whole picture on a soft blur of itself, so nothing is cut off
  if (fit / fill > .86 || W === H) place(fill); else { g.filter = 'blur(26px)'; place(fill * 1.15); g.filter = 'none'; place(fit); }
  for (let q = .78; q > .2; q -= .12) { const s = c.toDataURL('image/jpeg', q); if (s.length <= most) return s; }
  throw new Error('This picture is too detailed. Try another one.');
}
