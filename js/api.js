// The only file that talks to the database
import { CONFIG } from './config.js';
import { dhakaDate } from './util.js';
import * as demo from './demo.js';

export const LIVE = !!(CONFIG.url && CONFIG.key);
const MAIL = '@team-board.local';                       // logins are stored as <user id>@team-board.local
const sb = LIVE && window.supabase.createClient(CONFIG.url, CONFIG.key);
const read = ({ data, error }) => { if (error) throw new Error(plain(error)); return data; };
const plain = e => {
  const m = e.message || '';
  if (/invalid login/i.test(m)) return 'Wrong user ID or password.';
  if (/failed to fetch|network|load failed/i.test(m)) return 'No connection. Check your internet and try again.';
  if (/brands_name_once/.test(m)) return 'There is already a brand with this name.';
  if (/due_date|check1?"$/.test(m) && /check constraint/.test(m)) return 'Check the dates and the link: the deadline must be on or after the start date, and links start with https://';
  if (/check constraint/.test(m)) return 'Something in the form is not allowed. Check the text and the link (it must start with https://).';
  if (/row-level security|permission denied/.test(m)) return 'Your login is not allowed to do this.';
  if (/JWT|session/i.test(m)) return 'Your login has ended. Log in again.';
  return m || 'Something went wrong. Try again.';
};
// The server sends at most 1000 rows at a time, so read page by page until all are here
async function all(table, order, filter = q => q) {
  const rows = [];
  for (;;) {
    const part = read(await filter(sb.from(table).select('*')).order(order.split(',')[0]).order(order.split(',')[1] || order).range(rows.length, rows.length + 999));
    rows.push(...part);
    if (part.length < 1000) return rows;
  }
}

const real = {
  now: () => new Date(),
  today: () => dhakaDate(new Date()),
  async login(id, password) { read(await sb.auth.signInWithPassword({ email: id.trim().toLowerCase().replace(MAIL, '') + MAIL, password })); },
  async logout() { await sb.auth.signOut({ scope: 'local' }); },
  async newPassword(id, old, password) {
    read(await sb.auth.signInWithPassword({ email: id + MAIL, password: old }));
    read(await sb.auth.updateUser({ password }));
  },
  // Who is logged in: null when nobody, or the member number (0 = login without a person)
  async me() {
    const { data } = await sb.auth.getSession();
    return data.session ? read(await sb.rpc('my_member_id')) || 0 : null;
  },
  async load(lead) {
    const none = Promise.resolve([]), ago = n => new Date(Date.now() - n * 864e5).toISOString();
    const [members, brands, types, projects, requests, links, hours, sessions, off, moves] = await Promise.all([all('members', 'member_id'), all('brands', 'brand_id'), all('project_types', 'type_id'), all('projects', 'project_id'),
      lead ? all('project_requests', 'request_id') : none, lead ? all('request_links', 'link_id') : none,
      all('work_hours', 'member_id,weekday'), all('work_sessions', 'session_id', q => q.or(`started_at.gte.${ago(100)},ended_at.is.null`)), all('time_off', 'off_id'), all('status_history', 'history_id', q => q.gte('changed_at', ago(2)))]);
    return { members, brands, types, projects, requests, links, hours, sessions, off, moves };
  },
  covers: ids => ids.length ? all('project_covers', 'project_id', q => q.in('project_id', ids)) : Promise.resolve([]),
  faces: () => all('member_photos', 'member_id'),
  async setFace(member_id, image) { read(await sb.from('member_photos').upsert({ member_id, image, updated_at: new Date().toISOString() })); },
  history: id => all('status_history', 'history_id', q => q.eq('project_id', id)),
  async add(table, row) { return read(await sb.from(table).insert(row).select())[0]; },
  async edit(table, key, id, row) {
    const done = read(await sb.from(table).update(row).eq(key, id).select());
    if (!done.length) throw new Error('Nothing was changed. Your login may not be allowed to do this.');
    return done[0];
  },
  async setCover(project_id, image) { read(await sb.from('project_covers').upsert({ project_id, image, updated_at: new Date().toISOString() })); },
  async call(name, args) { return read(await sb.rpc(name, args)); },
  async backup() {
    const out = { made_at: new Date().toISOString() };
    for (const [t, k] of [['members', 'member_id'], ['brands', 'brand_id'], ['project_types', 'type_id'], ['projects', 'project_id'], ['project_covers', 'project_id'], ['member_photos', 'member_id'], ['status_history', 'history_id'], ['request_links', 'link_id'], ['project_requests', 'request_id'], ['work_hours', 'member_id'], ['work_sessions', 'session_id'], ['time_off', 'off_id'], ['change_history', 'change_id']]) out[t] = await all(t, k);
    return out;
  },
};
export const api = LIVE ? real : demo.api;
