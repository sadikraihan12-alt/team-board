// Runs the board: logging in, moving between pages, and what every button and form does
import { api, LIVE } from './api.js';
import { addDays, moveMonth, lastDay, satColumn, dhakaDate, smallPicture, STATUS, short, monthName, at, ticking, hm } from './util.js';
import { layout, login, publicForm, sent, WINDOWS, reportWork, live, isLate, personOf, timeLine } from './pages.js';
import { TIME_WINDOWS, running, canCheckIn } from './today.js';
import './fresh.js';

const app = document.getElementById('app'), dlg = document.getElementById('dlg');
const VIEW = { ...WINDOWS, ...TIME_WINDOWS };
const PAGES = ['today', 'overview', 'board', 'calendar', 'tasks', 'requests', 'reports', 'team'];
const today = () => api.today();
const S = { me: null, page: 'today', now: () => api.now(), today: today(), month: today().slice(0, 7), who: 'all', brand: 'all', open: new Set(), covers: new Map(), faces: new Map(), asked: new Set(), base: location.href.split('#')[0], rep: { kind: 'week' } };
let win = null, form = null, typing = false, shown = '';

// Drawing ---------------------------------------------------------------
function draw(enter) {
  if (!S.me) return;
  const keep = Object.fromEntries([...app.querySelectorAll('[data-keep]')].map(e => [e.dataset.keep, e.scrollLeft]));
  app.className = enter ? 'enter' : '';
  app.innerHTML = layout(S, !LIVE);
  if (enter) void app.offsetWidth;
  app.querySelectorAll('[data-keep]').forEach(e => { e.scrollLeft = keep[e.dataset.keep] || 0; });
  if (enter) app.querySelectorAll('.menu .on').forEach(e => { const m = e.parentNode; if (e.offsetLeft + e.offsetWidth > m.scrollLeft + m.clientWidth || e.offsetLeft < m.scrollLeft) m.scrollLeft = e.offsetLeft - 30; });
  S.dealt = null;
  typing = false;
  getCovers();
  getFaces();
}
async function getFaces() {
  if (S.facesAsked) return;
  S.facesAsked = true;
  try {
    (await api.faces()).forEach(r => S.faces.set(r.member_id, r.image));
    if (S.faces.size && !typing) { draw(); redrawWindow(); }
  } catch { S.facesAsked = false; }
}
async function getCovers() {
  const ids = live(S).filter(p => p.start_date.startsWith(S.month) || p.status !== 'completed').map(p => p.project_id).filter(i => !S.asked.has(i));
  if (!ids.length) return;
  ids.forEach(i => S.asked.add(i));
  try {
    const rows = await api.covers(ids);
    rows.forEach(r => S.covers.set(r.project_id, r.image));
    if (rows.length && !typing) { draw(); redrawWindow(); }
  } catch { ids.forEach(i => S.asked.delete(i)); }
}
async function load() {
  S.data = await api.load(S.me.is_lead);
  S.me = S.data.members.find(m => m.member_id === S.me.member_id) || S.me;
  S.today = today();
  shown = JSON.stringify(S.data);
}
async function getReport() {
  const r = S.rep, day = r.day || S.today;
  if (r.kind === 'week') { r.from = addDays(day, -satColumn(day)); r.to = addDays(r.from, 6); } else { const m = day.slice(0, 7); r.from = m + '-01'; r.to = m + '-' + lastDay(m); }
  const key = [r.from, r.to, S.brand].join();
  if (r.key !== key) r.rows = null;
  r.key = key;
  const [rows, time] = await Promise.all([api.call('team_report', { p_from: r.from, p_to: r.to, p_brand: S.brand === 'all' ? null : S.brand }), api.call('time_report', { p_from: r.from, p_to: r.to })]);
  if (r.key === key) r.time = time;
  if (r.key === key) r.rows = S.who === 'all' ? rows : rows.filter(x => x.member_id === S.who);
}
async function showPage(enter = true) {
  if (S.page === 'reports') { S.who = 'all'; const wait = getReport(); draw(enter); await wait; }
  draw(enter);
}
// After any change: read the board again and draw it
async function refresh() { await load(); if (S.page === 'reports') await getReport(); draw(); redrawWindow(); }

// Windows ---------------------------------------------------------------
function openWindow(name, id, from, extra) {
  const was = dlg.open && !dlg.classList.contains('out');
  dlg.classList.remove('out');
  win = { name, id, extra };
  dlg.innerHTML = VIEW[name](S, id, extra);
  dlg.setAttribute('aria-labelledby', 'dt');
  if (!was) {
    const r = from?.getBoundingClientRect();
    dlg.style.setProperty('--fx', r ? r.left + r.width / 2 - innerWidth / 2 + 'px' : '0px');
    dlg.style.setProperty('--fy', r ? r.top + r.height / 2 - innerHeight / 2 + 'px' : '30px');
    if (!dlg.open) dlg.showModal();
  }
  dlg.scrollTop = 0;
}
function redrawWindow() { if (win && ['project', 'day', 'times'].includes(win.name)) { const y = dlg.scrollTop, l = dlg.querySelector('#wl'), typed = l && l.value !== l.defaultValue && l.value; dlg.innerHTML = VIEW[win.name](S, win.id); if (typed && dlg.querySelector('#wl')) dlg.querySelector('#wl').value = typed; dlg.scrollTop = y; } }
function closeWindow() {
  if (!dlg.open || dlg.classList.contains('out')) return;
  win = null;
  dlg.classList.add('out');
  setTimeout(() => { if (dlg.classList.contains('out')) { dlg.classList.remove('out'); dlg.close(); } }, matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 300);
}
dlg.addEventListener('cancel', e => { e.preventDefault(); closeWindow(); });
dlg.addEventListener('click', e => { if (e.target === dlg && !dlg.querySelector('form:not([data-form=workLink])') && [...dlg.querySelectorAll('input')].every(i => i.value === i.defaultValue)) closeWindow(); });
function toast(text) {
  document.querySelector('.toast')?.remove();
  const t = Object.assign(document.createElement('div'), { className: 'toast', textContent: text });
  t.setAttribute('role', 'status');
  (dlg.open && !dlg.classList.contains('out') ? dlg : document.body).append(t);
  setTimeout(() => t.remove(), 3200);
}
async function openProject(id, from) {
  openWindow('project', id, from);
  const rows = await api.history(+id);
  S.hist = { id: +id, rows };
  if (win?.name === 'project' && +win.id === +id) redrawWindow();
}
const project = id => S.data.projects.find(p => p.project_id === +id);
async function move(id, to) {
  if (project(id).status === to) return;
  await api.call('set_status', { p_project: +id, p_status: to });
  await refresh();
  if (win?.name === 'project') { S.hist = { id: +id, rows: await api.history(+id) }; redrawWindow(); }
  toast(`Moved to ${STATUS[to]}`);
}
async function copy(text, done) {
  try { await navigator.clipboard.writeText(text); toast(done); } catch { toast('Copying is blocked here. Select the text and copy it yourself.'); }
}
function download(name, text, type) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([text], { type })), download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

// Buttons: data-do="name" runs the action with that name -------------------
// Opens the phone's or computer's file picker, then saves the picture
const pickPicture = save => new Promise(done => {
  const input = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*' });
  input.oncancel = () => done();
  input.onchange = async () => { try { if (input.files[0]) { await save(input.files[0]); draw(); redrawWindow(); toast('Picture saved'); } } catch (e) { problem(e); } done(); };
  input.click();
  setTimeout(done, 1000);
});
const ACTIONS = {
  close: closeWindow,
  project: (id, b) => openProject(id, b),
  day: (id, b) => openWindow('day', id, b),
  new: (id, b) => openWindow('edit', null, b, id || (S.month === S.today.slice(0, 7) ? S.today : S.month + '-01')),
  edit: id => openWindow('edit', id),
  who: id => { S.who = id === 'all' ? id : +id; draw(true); },
  brand: id => { S.brand = id === 'all' ? id : +id; return showPage(); },
  person: id => { S.who = +id; location.hash = 'board'; },
  month: id => { S.month = moveMonth(S.month, +id); S.open.clear(); draw(true); },
  stack: id => { if (S.open.has(id)) S.open.delete(id); else { S.open.add(id); S.dealt = id; } draw(); app.querySelectorAll('.dealt .pj').forEach((x, i) => x.style.setProperty('--i', i)); app.querySelector(`.more[data-id="${id}"]`)?.focus({ preventScroll: true }); },
  status: (id, b) => move(id, b.dataset.to),
  remove: id => openWindow('sure', id),
  reallyRemove: async id => { await api.edit('projects', 'project_id', +id, { is_archived: true }); closeWindow(); await refresh(); toast('Removed. You can bring it back from the Team page.'); },
  restore: async id => { await api.edit('projects', 'project_id', +id, { is_archived: false }); await refresh(); toast('The project is back on the board'); },
  picture: id => pickPicture(async f => { const image = await smallPicture(f); await api.setCover(+id, image); S.covers.set(+id, image); S.asked.add(+id); }),
  face: id => pickPicture(async f => { const image = await smallPicture(f, 240, 240, 55000); await api.setFace(+id, image); S.faces.set(+id, image); }),
  editBrand: (id, b) => openWindow('brand', id, b),
  hideBrand: async id => { const b = S.data.brands.find(x => x.brand_id === +id); await api.edit('brands', 'brand_id', +id, { is_active: !b.is_active }); if (S.brand === +id) S.brand = 'all'; closeWindow(); await refresh(); },
  addPerson: (id, b) => openWindow('person', null, b),
  editPerson: (id, b) => openWindow('person', id, b),
  stopPerson: async id => { const m = S.data.members.find(x => x.member_id === +id); await api.edit('members', 'member_id', +id, { is_active: !m.is_active }); if (S.who === +id) S.who = 'all'; closeWindow(); await refresh(); },
  request: (id, b) => { S.req = +id; const r = S.data.requests.find(x => x.request_id === +id); if (r.status === 'pending' && matchMedia('(min-width:901px)').matches) draw(); else openWindow('request', id, b); },
  decline: (id, b) => openWindow('decline', id, b),
  newLink: (id, b) => openWindow('link', null, b),
  closeLink: async id => { await api.edit('request_links', 'link_id', +id, { is_active: false }); await refresh(); toast('This link no longer works'); },
  copyLink: token => copy(`${S.base}#r-${token}`, 'Link copied'),
  // Today: the timer, the week and time off
  startWork: async () => { await api.call('start_work', {}); closeWindow(); await refresh(); toast('You are checked in. Have a good day!'); },
  pauseWork: async () => { await api.call('stop_work', { p_done: null, p_end: null }); await refresh(); toast('Break started. Press Start again when you are back.'); },
  attDay: (d, b) => canCheckIn(S, d) ? ACTIONS.startWork() : openWindow('attDay', d, b),
  attMove: n => { S.attMove = Math.min(0, Math.max(-2, (S.attMove || 0) + +n)); draw(); },
  stopWork: (id, b) => openWindow('stopWork', null, b),
  askOff: (id, b) => openWindow('askOff', null, b),
  off: (id, b) => openWindow('off', id, b),
  noOff: async id => { await api.call('answer_time_off', { p_off: +id, p_yes: false, p_reply: dlg.querySelector('[name=reply]').value.trim() || null }); closeWindow(); await refresh(); toast('Ticket declined'); },
  cancelOff: async id => { await api.call('cancel_time_off', { p_off: +id }); closeWindow(); await refresh(); toast('Ticket cancelled'); },
  col: id => { S.col = id; draw(); },
  allDone: () => { S.allDone = !S.allDone; draw(); },
  wkMove: id => { S.wkMove = Math.max(-4, (S.wkMove || 0) + +id); draw(); },
  wkWho: id => { S.wk = +id; draw(); },
  times: (id, b) => openWindow('times', id, b),
  fixTime: id => openWindow('fixTime', id),
  setHours: (id, b) => openWindow('setHours', id, b),
  rep: async id => { const r = S.rep, day = r.day || S.today; r.day = r.kind === 'week' ? addDays(day, 7 * id) : moveMonth(day.slice(0, 7), +id) + '-01'; await showPage(); },
  repKind: async id => { S.rep.kind = id; S.rep.day = null; await showPage(); },
  copyReport: () => copy(reportText(), 'Report copied'),
  csv: () => {
    const safe = v => `"${String(v ?? '').replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"`, r = S.rep;
    download(`report-${r.from}-to-${r.to}.csv`, '\ufeff' + [['Name', 'New', 'Completed', 'Sent for review', 'Revisions', 'Late now', 'On time %', 'Hours worked', 'Days worked', 'Leave days', 'Sick days', 'Hours out'], ...r.rows.map(x => { const t = r.time.find(y => y.member_id === x.member_id) || {}; return [x.full_name, x.new_projects, x.completed, x.sent_for_review, x.revisions, x.late_now, x.on_time, t.minutes == null ? '' : (t.minutes / 60).toFixed(1), t.days_worked, t.leave_days, t.sick_days, t.hours_out]; })].map(l => l.map(safe).join(',')).join('\r\n'), 'text/csv');
  },
  backup: async () => { download(`team-board-backup-${S.today}.json`, JSON.stringify(await api.backup(), null, 1), 'application/json'); toast('Backup downloaded. Keep it in your Google Drive.'); },
  password: () => {
    if (S.page !== 'team') location.hash = 'team';
    let tries = 60; const go = () => { const old = app.querySelector('[name=old]'); if (old) { old.scrollIntoView({ block: 'center' }); old.focus({ preventScroll: true }); } else if (tries--) requestAnimationFrame(go); }; go();
  },
  logout: async () => { await api.logout(); S.me = null; S.data = null; S.covers.clear(); S.faces.clear(); S.facesAsked = false; S.asked.clear(); closeWindow(); app.innerHTML = login(!LIVE); },
  again: () => start(),
};
function reportText() {
  const r = S.rep, brand = S.brand === 'all' ? '' : ', ' + S.data.brands.find(b => b.brand_id === S.brand).brand_name;
  return [`${r.kind === 'week' ? 'Weekly report, ' + short(r.from) + ' to ' + short(r.to) : 'Monthly report, ' + monthName(r.from.slice(0, 7)) + ' ' + r.from.slice(0, 4)}${brand}`,
    ...r.rows.map(x => [`\n${x.full_name}: ${x.new_projects} new, ${x.completed} completed, ${x.sent_for_review} for review, ${x.revisions} revisions, ${x.late_now} late${x.on_time == null ? '' : `, ${x.on_time}% on time`}`, ...(timeLine(S, x.member_id) ? [timeLine(S, x.member_id)] : []), ...reportWork(S, x.member_id).map(p => `- ${p.title}: ${STATUS[p.status]}${isLate(S, p) ? ', late' : ''}`)].join('\n'))].join('\n');
}
// Forms: data-form="name" ------------------------------------------------
const FORMS = {
  // People often copy a link without the https:// in front
  workLink: async (v, id, f) => {
    const t = v.link.trim(), link = t && !/^[a-z]+:/i.test(t) ? 'https://' + t : t.replace(/^http:/i, 'https:');
    if (link && !/^https:\/\/[^\s/]+\.[^\s]+$/i.test(link)) throw new Error('This does not look like a link. Copy it again from Google Drive.');
    await api.call('set_link', { p_project: +id, p_link: link || null }); f.link.defaultValue = f.link.value; await refresh(); toast(link ? 'Link saved' : 'Link removed');
  },
  login: async v => { await api.login(v.id, v.password); await enter(); },
  password: async (v, id, f) => { await api.newPassword(S.me.user_id, v.old, v.new); f.reset(); toast('Password changed'); },
  project: async (v, id) => {
    const p = { ...v, brand_id: +v.brand_id, type_id: +v.type_id, assigned_to: +v.assigned_to || null, due_date: v.due_date || null, file_link: v.file_link || null, notes: v.notes || null };
    if (p.due_date && p.due_date < p.start_date) throw new Error('The deadline must be on or after the start date.');
    const saved = id ? await api.edit('projects', 'project_id', +id, p) : await api.add('projects', p);
    if (!id) S.month = p.start_date.slice(0, 7);
    closeWindow();
    await refresh();
    toast(id ? 'Saved' : `Added to ${personOf(S, saved.assigned_to) === 'Nobody yet' ? 'the board' : personOf(S, saved.assigned_to)}`);
  },
  brand: async (v, id) => { const b = id ? await api.edit('brands', 'brand_id', +id, v) : await api.add('brands', v); if (!id) S.brand = b.brand_id; closeWindow(); await refresh(); toast(id ? 'Saved' : `${v.brand_name} has its own tab now`); },
  stopWork: async v => { await api.call('stop_work', { p_done: v.done || null, p_end: v.end ? at(...v.end.split('T')).toISOString() : null }); closeWindow(); await refresh(); toast('You are checked out. Well done!'); },
  askOff: async v => {
    const part = v.kind === 'hours';
    if (part && (!v.from || !v.to)) throw new Error('Set the time you go out and the time you are back.');
    if (part && v.to <= v.from) throw new Error('The time you are back must be after the time you go out.');
    if (!part && v.end < v.start) throw new Error('The last day must be on or after the first day.');
    await api.call('ask_time_off', { p_kind: v.kind, p_start: v.start, p_end: part ? v.start : v.end, p_from: part ? v.from : null, p_to: part ? v.to : null, p_reason: v.reason });
    closeWindow(); await refresh(); toast(S.me.is_lead ? 'Saved' : 'Ticket sent to your lead');
  },
  answerOff: async (v, id) => { await api.call('answer_time_off', { p_off: +id, p_yes: true, p_reply: v.reply || null }); closeWindow(); await refresh(); toast('Time off approved'); },
  fixTime: async (v, id) => { await api.call('fix_work', { p_session: +id, p_start: at(...v.start.split('T')).toISOString(), p_end: at(...v.end.split('T')).toISOString() }); closeWindow(); await refresh(); toast('Time corrected'); },
  setHours: async (v, id) => { for (let d = 0; d < 7; d++) await api.call('set_hours', { p_member: +id, p_weekday: d, p_off: !v['on' + d], p_start: v['from' + d], p_end: v['to' + d] }); closeWindow(); await refresh(); toast('Weekly hours saved'); },
  person: async (v, id) => { if (id) await api.edit('members', 'member_id', +id, { full_name: v.full_name, job_title: v.job_title || null }); else await api.call('add_member', { p_user_id: v.user_id, p_name: v.full_name, p_job_title: v.job_title || null }); closeWindow(); await refresh(); toast(id ? 'Saved' : `${v.full_name} can log in now`); },
  link: async v => { await api.add('request_links', { department: v.department, created_by: S.me.member_id }); closeWindow(); await refresh(); toast('Link ready. Copy it and send it to them.'); },
  approve: async (v, id) => {
    if (v.due < v.start) throw new Error('The deadline must be on or after the start date.');
    await api.call('approve_request', { p_request: +id, p_assigned_to: +v.person, p_start: v.start, p_due: v.due, p_priority: v.priority });
    closeWindow();
    await refresh();
    toast(`Approved. It is on ${personOf(S, +v.person)}'s board now.`);
  },
  decline: async (v, id) => { await api.call('decline_request', { p_request: +id, p_reply: v.reply || null }); closeWindow(); await refresh(); toast('Request declined'); },
  send: async v => {
    if (v.due < v.start) throw new Error('The end date must be on or after the start date.');
    await api.call('send_request', { p_token: form.token, p_requested_by: v.by, p_title: v.title, p_details: v.details, p_brand: +v.brand, p_type: +v.type, p_start: v.start, p_due: v.due, p_priority: v.priority, p_link: v.link || null });
    app.innerHTML = sent(v.title, !!S.me);
    if (S.me) await load();
    scrollTo(0, 0);
  },
};
function problem(e, near) {
  const text = e.message || 'Something went wrong. Try again.', box = near?.querySelector('.err') || (dlg.open && dlg.querySelector('.err'));
  if (box) { box.textContent = text; box.scrollIntoView({ block: 'nearest' }); } else toast(text);
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-do]');
  if (!b || b.disabled) return;
  b.disabled = true;                                    // no double clicks while it works
  try { await ACTIONS[b.dataset.do](b.dataset.id, b); } catch (x) { problem(x); }
  b.disabled = false;
});
// Choosing something in your own menu closes it
document.addEventListener('click', e => { if (e.target.closest('#me a, #me button')) app.querySelector('#me')?.hidePopover(); });
document.addEventListener('submit', async e => {
  const f = e.target, button = f.querySelector('button:not([type=button])');
  e.preventDefault();
  if (button.disabled) return;
  const values = Object.fromEntries([...new FormData(f)].map(([k, v]) => [k, /password|old|new/.test(k) ? v : v.trim()]));
  button.disabled = true;
  f.querySelector('.err').textContent = '';
  try { await FORMS[f.dataset.form](values, f.dataset.id, f); } catch (x) { problem(x, f); }
  button.disabled = false;
});
app.addEventListener('input', () => { typing = true; });
app.addEventListener('change', e => { if (e.target.name === 'person') e.target.form.querySelector('.or').textContent = 'Approve for ' + personOf(S, +e.target.value); });
dlg.addEventListener('change', e => { if (e.target.name === 'person') e.target.form.querySelector('.or').textContent = 'Approve for ' + personOf(S, +e.target.value); });

// Drag a card to another status (computer). On a phone, open the card and tap the status.
let held = null;
app.addEventListener('dragstart', e => { const c = e.target.closest?.('.card'); if (!c) return; held = c.dataset.id; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', held); setTimeout(() => c.classList.add('drag')); });
app.addEventListener('dragover', e => { const c = held && e.target.closest('.col'); app.querySelectorAll('.over').forEach(x => x !== c && x.classList.remove('over')); if (c) { e.preventDefault(); c.classList.add('over'); } });
app.addEventListener('drop', async e => { const c = e.target.closest('.col'), id = held; held = null; if (!c || !id) return; e.preventDefault(); c.classList.remove('over'); try { await move(id, c.dataset.status); } catch (x) { problem(x); } });
app.addEventListener('dragend', () => { held = null; app.querySelectorAll('.drag,.over').forEach(x => x.classList.remove('drag', 'over')); });

// Other people's changes: look again every 45 seconds and when you come back to the page
async function check() {
  if (!S.me || !S.data || form || document.hidden || held || typing) return;
  try {
    const before = shown, day = S.today, data = await api.load(S.me.is_lead);
    if (typing || form || !S.me || (JSON.stringify(data) === before && day === today())) return;
    await refresh();
  } catch { /* no connection right now: keep what is on screen */ }
}
setInterval(check, 45000);
// The running clock: only the numbers change, the page is not drawn again
setInterval(() => {
  const c = app.querySelector('[data-since]');
  if (!c) return;
  const ms = S.now() - new Date(c.dataset.since);
  c.textContent = ticking(ms);
  const t = app.querySelector('[data-total]');
  if (t && running(S, S.me.member_id)) t.textContent = hm(+t.dataset.total + ms / 6e4);
}, 1000);
document.addEventListener('visibilitychange', check);

// Starting ---------------------------------------------------------------
async function enter() {
  const id = await api.me();
  if (id === null) { app.className = 'enter'; app.innerHTML = login(!LIVE); return; }
  if (!id) { await api.logout(); throw new Error('This login is not on the team yet. Ask your lead to add you.'); }
  S.me = { member_id: id };
  const first = await api.load(false);
  S.me = first.members.find(m => m.member_id === id);
  await load();
  await go();
}
async function go() {
  const want = location.hash.slice(1), page = PAGES.includes(want) && (want !== 'requests' || S.me.is_lead) ? want : 'today';
  S.page = page;
  closeWindow();
  await showPage();
}
async function start() {
  const token = /^#r-([0-9a-f]+)$/.exec(location.hash)?.[1];
  form = token ? { token } : null;
  scrollTo(0, 0);
  try {
    if (form) { closeWindow(); const f = await api.call('request_form', { p_token: token }); app.className = 'enter'; app.innerHTML = publicForm(f, today(), !!S.me); } else if (S.me) await go(); else await enter();
  } catch (e) { app.className = 'enter'; app.innerHTML = form ? `<p class="wait">No connection. Check your internet and open the link again.</p>` : login(!LIVE, e.message); }
}
addEventListener('hashchange', start);
start();
