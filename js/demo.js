// Sample data for the demo. It lives in this browser tab only and is gone after a reload.
const T = '2027-01-', day = n => T + String(n).padStart(2, '0');
const members = ['Lead', 'Rafi', 'Nabila', 'Tanvir', 'Mitu', 'Sadia'].map((n, i) => ({ member_id: i + 1, user_id: n.toLowerCase(), full_name: n, job_title: ['Department lead', 'Motion designer', 'Video editor', 'Video editor', 'Motion designer', 'Reel editor'][i], is_lead: !i, is_active: true }));
const brands = [['Roam Travel', '#1d86c8'], ['Nodi Health', '#1b9e83'], ['Stay House', '#c98a2b'], ['Clear Lab', '#6b5bd2']].map(([brand_name, color], i) => ({ brand_id: i + 1, brand_name, color, is_active: true }));
const types = ['Reel edit', 'Short-form promo', 'Video editing', 'Motion design', 'Talking head', 'AI video', 'Other'].map((type_name, i) => ({ type_id: i + 1, type_name, is_active: true }));
// title, brand, type, person, asked by, start, deadline, priority, status, finished on
const projects = [['Temple route film', 1, 4, 2, 'Lead', 2, 7, 'high', 'completed', 7], ['Waiting room tour', 2, 3, 3, 'Marketing', 4, 8, 'mid', 'completed', 8], ['Water test film', 4, 3, 5, 'Lead', 4, 10, 'mid', 'completed', 9], ['Green hills reel', 1, 1, 6, 'Sales', 6, 11, 'low', 'completed', 12], ['Long weekend reel', 1, 1, 2, 'Sales', 8, 13, 'highest', 'review'], ['Mountain season film', 1, 4, 3, 'Sales', 11, 16, 'high', 'ongoing'], ['Heart check explainer', 2, 4, 2, 'Marketing', 12, 17, 'high', 'review'], ['Night stay, 15 seconds', 3, 2, 4, 'Lead', 12, 18, 'high', 'revision'], ['Lab in 30 seconds', 4, 2, 5, 'Lead', 12, 19, 'mid', 'ongoing'], ['Island stay promo', 1, 2, 6, 'Sales', 14, 20, 'mid', 'ongoing'], ['Eid flight deals reel', 1, 1, 2, 'Sales', 20, 24, 'high', 'planned'], ['Rooms in one take', 3, 3, 3, 'Lead', 20, 25, 'mid', 'planned'], ['Clinic opening teaser', 2, 2, 4, 'Operations', 20, 27, 'high', 'planned'], ['Eye care tips', 2, 1, 6, 'Marketing', 20, 28, 'low', 'planned'], ['Poolside menu reel', 3, 1, 3, 'Lead', 26, 30, 'low', 'planned']]
  .map(([title, brand_id, type_id, assigned_to, assigned_by, s, d, priority, status, f], i) => ({ project_id: i + 1, title, brand_id, type_id, assigned_to, assigned_by, start_date: day(s), due_date: day(d), priority, status, completed_on: f ? day(f) : null, file_link: null, notes: null, is_archived: false }));
const links = [{ link_id: 1, department: 'Sales', token: 'de30', is_active: true }];
const ask = (request_id, requested_by, title, details, brand_id, type_id, s, d, priority) => ({ request_id, link_id: 1, requested_by, title, details, brand_id, type_id, start_date: day(s), due_date: day(d), priority, file_link: null, status: 'pending', project_id: null, sent_at: day(14) + 'T05:00:00Z' });
const requests = [ask(1, 'Karim, Sales', 'Eid island escape reel', 'A 20 second reel for the Eid family package. Show the villas first, then the price. The offer goes live on 23 January.', 1, 1, 16, 22, 'high'), ask(2, 'Lina, Sales', 'New branch walk-through', 'A short walk through the new branch, from the front door to the desk.', 2, 3, 20, 27, 'mid')];
// Work times and time off, so the Today page has something to show
const clockAt = (d, t) => new Date(`${day(d)}T${t}:00+06:00`).toISOString(), opened = Date.now(), nowIs = () => new Date(+new Date(clockAt(14, '11:24')) + Date.now() - opened);
const sessions = [[1, 9, '09:02', '13:04'], [1, 9, '14:01', '18:10'], [1, 11, '09:10', '17:58'], [1, 13, '08:58', '18:05'], [2, 13, '09:05', '18:00'], [3, 13, '09:20', '17:40'], [1, 14, '09:03', '11:05'], [2, 14, '09:01'], [3, 14, '09:17'], [5, 14, '08:55']].map(([member_id, d, a, b], i) => ({ session_id: i + 1, member_id, started_at: clockAt(d, a), ended_at: b ? clockAt(d, b) : null, done: b === '11:05' ? 'Reviewed the island reel' : null, by_hand: false }));
const hours = [0, 4].map(weekday => ({ member_id: 6, weekday, is_off: true, start_time: '09:00', end_time: '18:00' }));
const off = [[4, 'sick', 14, 14, null, null, 'Fever since last night', 'approved'], [3, 'hours', 17, 17, '14:00', '16:30', 'Bank work, back before the review', 'pending'], [2, 'leave', 24, 25, null, null, 'Family wedding in Sylhet', 'pending']].map(([member_id, kind, s, e, from_time, to_time, reason, status], i) => ({ off_id: i + 1, member_id, kind, start_date: day(s), end_date: day(e), from_time, to_time, reason, status, reply: null }));
const mineOn = () => sessions.find(s => s.member_id === 1 && !s.ended_at);
const history = [], covers = new Map(), faces = new Map(), DB = { members, brands, project_types: types, projects, request_links: links, project_requests: requests, work_hours: hours, work_sessions: sessions, time_off: off };
const log = (p, old_status, n) => history.push({ project_id: p.project_id, member_id: p.assigned_to, changed_by: 1, old_status, new_status: p.status, changed_at: (n ? day(n) : api.today()) + 'T06:00:00Z' });
const copy = x => structuredClone(x), fail = m => { throw new Error(m); };
const next = (list, key) => Math.max(0, ...list.map(x => x[key])) + 1;
const check = p => p.due_date && p.due_date < p.start_date && fail('The deadline must be on or after the start date.');
function status(p, to) { const old = p.status; p.status = to; p.completed_on = to === 'completed' ? p.completed_on || api.today() : null; if (old !== to) log(p, old); }
function newProject(row) { check(row); const p = { priority: 'mid', status: 'planned', completed_on: null, file_link: null, notes: null, is_archived: false, ...row, project_id: next(projects, 'project_id') }; if (p.status === 'completed') p.completed_on = api.today(); projects.push(p); log(p, null); return p; }
const calls = {
  set_status: a => status(projects.find(p => p.project_id === a.p_project), a.p_status),
  set_link: a => { projects.find(p => p.project_id === a.p_project).work_link = a.p_link; },
  request_form: a => { const l = links.find(x => x.token === a.p_token && x.is_active); return l ? { department: l.department, brands: brands.filter(b => b.is_active).map(b => ({ id: b.brand_id, name: b.brand_name })), types: types.map(t => ({ id: t.type_id, name: t.type_name })) } : null; },
  send_request: a => { check({ start_date: a.p_start, due_date: a.p_due }); requests.push({ request_id: next(requests, 'request_id'), link_id: links.find(l => l.token === a.p_token).link_id, requested_by: a.p_requested_by, title: a.p_title, details: a.p_details, brand_id: a.p_brand, type_id: a.p_type, start_date: a.p_start, due_date: a.p_due, priority: a.p_priority, file_link: a.p_link || null, status: 'pending', project_id: null, sent_at: api.today() + 'T06:00:00Z' }); },
  approve_request: a => { const r = requests.find(x => x.request_id === a.p_request); const p = newProject({ title: r.title, brand_id: r.brand_id, type_id: r.type_id, assigned_to: a.p_assigned_to, assigned_by: r.requested_by, start_date: a.p_start || r.start_date, due_date: a.p_due || r.due_date, priority: a.p_priority || r.priority, file_link: r.file_link, notes: r.details }); Object.assign(r, { status: 'approved', project_id: p.project_id }); return p.project_id; },
  decline_request: a => Object.assign(requests.find(x => x.request_id === a.p_request), { status: 'declined', reply: a.p_reply }),
  start_work: () => { mineOn() && fail('Your timer is already running.'); sessions.push({ session_id: next(sessions, 'session_id'), member_id: 1, started_at: api.now().toISOString(), ended_at: null, done: null, by_hand: false }); },
  stop_work: a => { Object.assign(mineOn() || fail('Your timer is not running.'), { ended_at: api.now().toISOString(), done: a.p_done }); },
  fix_work: a => { Object.assign(sessions.find(s => s.session_id === a.p_session), { started_at: a.p_start, ended_at: a.p_end, by_hand: true }); },
  set_hours: a => { const h = { member_id: a.p_member, weekday: a.p_weekday, is_off: a.p_off, start_time: a.p_start, end_time: a.p_end }, i = hours.findIndex(x => x.member_id === h.member_id && x.weekday === h.weekday); if (i < 0) hours.push(h); else hours[i] = h; },
  ask_time_off: a => { off.push({ off_id: next(off, 'off_id'), member_id: 1, kind: a.p_kind, start_date: a.p_start, end_date: a.p_end, from_time: a.p_from, to_time: a.p_to, reason: a.p_reason, status: 'approved', reply: null }); },
  cancel_time_off: a => { off.find(o => o.off_id === a.p_off).status = 'cancelled'; },
  answer_time_off: a => { Object.assign(off.find(o => o.off_id === a.p_off), { status: a.p_yes ? 'approved' : 'declined', reply: a.p_reply }); },
  time_report: a => members.map(m => {
    const l = sessions.filter(s => s.member_id === m.member_id && s.started_at.slice(0, 10) >= a.p_from && s.started_at.slice(0, 10) <= a.p_to), days = k => off.filter(o => o.member_id === m.member_id && o.kind === k && o.status === 'approved' && o.start_date >= a.p_from && o.start_date <= a.p_to).length;
    return { member_id: m.member_id, minutes: Math.round(l.reduce((n, s) => n + (new Date(s.ended_at || api.now()) - new Date(s.started_at)) / 6e4, 0)), days_worked: new Set(l.map(s => s.started_at.slice(0, 10))).size, leave_days: days('leave'), sick_days: days('sick'), hours_out: 0 };
  }),
  add_member: a => { members.push({ member_id: next(members, 'member_id'), user_id: a.p_user_id, full_name: a.p_name, job_title: a.p_job_title, is_lead: false, is_active: true }); },
  team_report: a => members.filter(m => m.is_active).map(m => {
    const mine = projects.filter(p => p.assigned_to === m.member_id && !p.is_archived && (!a.p_brand || p.brand_id === a.p_brand)), inside = d => d && d >= a.p_from && d <= a.p_to;
    const done = mine.filter(p => inside(p.completed_on)), dated = done.filter(p => p.due_date), moved = s => history.filter(h => h.member_id === m.member_id && h.new_status === s && inside(h.changed_at.slice(0, 10)) && mine.some(p => p.project_id === h.project_id)).length;
    return { member_id: m.member_id, full_name: m.full_name, new_projects: mine.filter(p => inside(p.start_date)).length, completed: done.length, sent_for_review: moved('review'), revisions: moved('revision'), late_now: mine.filter(p => p.status !== 'completed' && p.due_date < api.today()).length, on_time: dated.length ? Math.round(100 * dated.filter(p => p.completed_on <= p.due_date).length / dated.length) : null };
  }),
};
export const api = {
  now: nowIs, today: () => day(14),
  login: async () => {}, logout: async () => {}, newPassword: async () => fail('This works once the real board is set up.'), me: async () => 1,
  load: async () => copy({ members, brands, types, projects, requests, links, hours, sessions, off, moves: history.filter(h => h.changed_at.startsWith(day(14))) }),
  covers: async ids => ids.filter(i => covers.has(i)).map(i => ({ project_id: i, image: covers.get(i) })),
  faces: async () => [...faces].map(([member_id, image]) => ({ member_id, image })),
  setFace: async (id, image) => { faces.set(id, image); },
  history: async id => copy(history.filter(h => h.project_id === id)),
  add: async (t, row) => { if (t === 'projects') return copy(newProject(row)); const key = { brands: 'brand_id', request_links: 'link_id' }[t], r = { is_active: true, ...row, [key]: next(DB[t], key) }; if (t === 'request_links') r.token = 'de3' + r.link_id; DB[t].push(r); return copy(r); },
  edit: async (t, key, id, row) => { const r = DB[t].find(x => x[key] === id); if (t === 'projects') check({ ...r, ...row }); return copy(Object.assign(r, row)); },
  setCover: async (id, image) => { covers.set(id, image); },
  call: async (name, args) => copy(calls[name](args) ?? null),
  backup: async () => copy({ demo: true, ...DB }),
};
projects.forEach(p => log(p, null, p.status === 'planned' ? 1 : p.status === 'completed' ? +p.completed_on.slice(8) : 13));
projects.filter(p => p.status === 'revision').forEach(p => history.push({ ...history.find(h => h.project_id === p.project_id), new_status: 'review', changed_at: day(13) + 'T04:00:00Z' }));
Object.entries(globalThis.DEMO_COVERS || {}).forEach(([i, image]) => covers.set(+i, image));
