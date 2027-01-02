// What every page looks like. These functions only read the state S and return HTML; they change nothing.
import { CREW } from './crew.js';
import { html, STATUS, PRIORITY, urgentFirst, addDays, daysBetween, short, long, weekday, monthName, monthDays, satColumn, dhakaDate, count, hm } from './util.js';
import { todayPage, waiting } from './today.js';

const WEEK = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
export const by = (list, key, id) => list.find(x => x[key] === id);
export const brandOf = (S, p) => by(S.data.brands, 'brand_id', p.brand_id)?.brand_name || 'Unknown brand';
export const typeOf = (S, p) => by(S.data.types, 'type_id', p.type_id)?.type_name || 'Other';
export const personOf = (S, id) => by(S.data.members, 'member_id', id)?.full_name || 'Nobody yet';
// The one name people use: the word of the full name that matches the user ID, or the first word
export const nick = (S, id) => {
  const m = by(S.data.members, 'member_id', id); if (!m) return 'Nobody yet';
  const words = m.full_name.split(/\s+/).filter(w => !/^md\.?$/i.test(w));
  return words.find(w => w.toLowerCase() === m.user_id.toLowerCase()) || words[0] || m.full_name;
};
// A person's round picture, or the first letter of the name
export const face = (S, id, c = '') => {
  const m = by(S.data.members, 'member_id', id), image = m && S.faces.get(m.member_id);
  return m ? html`<i class="face ${c}" aria-hidden="true" ${image ? html`style="background-image:url(${image})"` : ''}>${image ? '' : m.full_name.replace(/^md\.?\s+/i, '')[0]}</i>` : '';
};
export const isLate = (S, p) => p.status !== 'completed' && !!p.due_date && p.due_date < S.today;
export const canMove = (S, p) => S.me.is_lead || p.assigned_to === S.me.member_id;
export const live = S => S.data.projects.filter(p => !p.is_archived);
const chosen = S => live(S).filter(p => (S.who === 'all' || p.assigned_to === S.who) && (S.brand === 'all' || p.brand_id === S.brand));
export const inMonth = S => chosen(S).filter(p => p.start_date.startsWith(S.month));
// This month's board also keeps unfinished work from earlier months, so nothing is forgotten
const onBoard = S => chosen(S).filter(p => p.start_date.startsWith(S.month) || (S.month === S.today.slice(0, 7) && p.start_date < S.month && p.status !== 'completed'));
export const active = list => list.filter(x => x.is_active);

// A project's picture, or its brand colour and first letters when there is none
const pic = (S, p, c = '') => {
  const image = S.covers.get(p.project_id);
  if (image) return html`<div class="bw ${c}" style="background-image:url(${image})"></div>`;
  return tile(by(S.data.brands, 'brand_id', p.brand_id), c);
};
// SMMGen is SG, Shohoj Fly is SF, Standard is St
const initials = name => { const caps = name.match(/[A-Z]/g) || []; return caps.length > 1 ? caps[0] + caps.at(-1) : name.slice(0, 2); };
const tile = (b, c = '') => {
  const color = b?.color || '#777777', [r, g, l] = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));
  return html`<div class="bw ${c}" style="background-color:${color};color:${r * .3 + g * .59 + l * .11 > 145 ? '#0c0c0c' : '#fff'}">${initials(b?.brand_name || '?')}</div>`;
};
const tag = s => html`<span class="stt ${s}">${STATUS[s]}</span>`;
const when = (S, p) => {
  if (!p.due_date) return 'No deadline';
  if (p.status === 'completed') return short(p.due_date);
  const n = daysBetween(S.today, p.due_date);
  if (n < 0) return html`<span class="late">${count(-n, 'day')} late</span>`;
  return n === 0 ? html`<span class="late">Due today</span>` : n <= 3 ? `${count(n, 'day')} left` : short(p.due_date);
};
// The picture is shown whole, with the words under it
const card = (S, p, drag) => html`<button class="card" data-do="project" data-id="${p.project_id}" ${drag && canMove(S, p) ? html`draggable="true"` : ''}>${pic(S, p)}<span class="lab"><b>${p.title}</b><small>${brandOf(S, p)}</small><span class="ft"><span class="by">${face(S, p.assigned_to)}<span>${nick(S, p.assigned_to)}</span></span><span class="du">${when(S, p)}</span></span></span></button>`;

// One project as a row (its window has the rest), and one day's projects as a stack
export const row = (S, p) => html`<button class="lines pj" data-do="project" data-id="${p.project_id}">${pic(S, p)}<b>${p.title}<small>${brandOf(S, p)}<span class="ty">, ${typeOf(S, p)}</span></small></b><span class="by">${face(S, p.assigned_to)}<span>${nick(S, p.assigned_to)}</span></span><span class="dl">${when(S, p)}</span><span class="pri ${/high/.test(p.priority) ? 'hi' : ''}">${PRIORITY[p.priority]}</span><span class="sl">${tag(p.status)}</span></button>`;
export const rowHead = () => html`<div class="lines"><span></span>${['Project', 'Assigned to', 'Deadline', 'Priority', 'Status'].map(x => html`<span>${x}</span>`)}</div>`;
const stack = (S, list, date) => {
  const open = S.open.has(date);
  return html`<div class="stk ${open ? 'open' : ''} ${S.dealt === date ? 'dealt' : ''}">${(open ? list : list.slice(0, 1)).map(p => row(S, p))}${list.length > 1 && html`${!open && html`<div class="edge"></div>${list.length > 2 && html`<div class="edge"></div>`}`}<button class="more" data-do="stack" data-id="${date}" aria-expanded="${open}"><i>${open ? 'Show less' : list.length - 1 + ' more'}</i></button>`}</div>`;
};
const dayList = (S, every) => {
  const list = inMonth(S).sort(urgentFirst);
  const days = monthDays(S.month).map(d => [d, list.filter(p => p.start_date === d)]).filter(([, l]) => every || l.length);
  if (!days.length) return html`<p class="g box">No projects here this month.</p>`;
  return html`<div class="days"><div class="colh"><span>Date</span>${rowHead()}</div>
  ${days.map(([d, l], i) => html`<div class="day ${d === S.today ? 'now' : ''}" style="--i:${Math.min(i, 9)}"><div class="dn">${+d.slice(8)}<small>${weekday(d)}</small></div>${l.length ? stack(S, l, d) : S.me.is_lead ? html`<div><button class="addp" data-do="new" data-id="${d}">+ Add project</button></div>` : html`<div class="addp">No projects</div>`}</div>`)}</div>`;
};

// Parts shared by the pages
const people = S => html`<div class="g pill menu" data-keep="who"><button class="${S.who === 'all' ? 'on' : ''}" aria-pressed="${S.who === 'all'}" data-do="who" data-id="all">Everyone</button>${active(S.data.members).map(m => html`<button class="${S.who === m.member_id ? 'on' : ''}" aria-pressed="${S.who === m.member_id}" data-do="who" data-id="${m.member_id}">${face(S, m.member_id)}${nick(S, m.member_id)}</button>`)}</div>`;
const month = (S, sub, right) => html`<div class="hd ${right ? 'low' : ''}"><div><div class="mon"><h1 class="${monthName(S.month).length > 7 ? 'lg' : ''}">${monthName(S.month)}</h1><div><button class="arr" data-do="month" data-id="-1" aria-label="Month before">←</button><button class="arr" data-do="month" data-id="1" aria-label="Next month">→</button></div></div><p>${sub}</p></div>${right}</div>`;
const bar = list => html`<div class="bar">${['completed', 'review', 'revision', 'ongoing', 'planned'].map(s => { const n = list.filter(p => p.status === s).length; return n > 0 && html`<i class="${s}" style="flex:${n}" title="${STATUS[s]}: ${n}"></i>`; })}</div>`;
const brandName = S => S.brand === 'all' ? 'All brands' : by(S.data.brands, 'brand_id', S.brand)?.brand_name;

export const layout = (S, demo) => {
  const wait = S.data.requests.filter(r => r.status === 'pending').length;
  const pages = ['today', 'overview', 'board', 'calendar', 'tasks', ...(S.me.is_lead ? ['requests'] : []), 'reports'];
  return html`${demo && html`<div class="demo">Demo with sample projects. Nothing here is saved.</div>`}
  <header class="top"><span class="w">FoxMerit Creatives<br>Cohort-space</span><nav class="g pill menu" data-keep="nav">${pages.map(p => html`<a href="#${p}" class="${S.page === p ? 'on' : ''}" ${S.page === p ? html`aria-current="page"` : ''}>${p[0].toUpperCase() + p.slice(1)}${p === 'requests' && wait > 0 && html`<b>${wait}</b>`}${p === 'today' && waiting(S).length > 0 && html`<b>${waiting(S).length}</b>`}</a>`)}</nav>
  <div>${S.me.is_lead && html`<button class="btn sm or" data-do="new">New project</button>`}<button class="mebtn" popovertarget="me" aria-label="Your menu, ${nick(S, S.me.member_id)}">${face(S, S.me.member_id, 'md')}<span>${nick(S, S.me.member_id)}</span></button></div></header>
  <div id="me" class="mine" popover><p><b>${S.me.full_name}</b><span>User ID ${S.me.user_id}</span></p><a href="#team">${S.me.is_lead ? 'Team and brands' : 'Account'}</a><button data-do="face" data-id="${S.me.member_id}">Change picture</button><button data-do="password">Change password</button><button class="out" data-do="logout">Log out</button></div>
  ${PAGES[S.page](S)}
  ${!['today', 'requests', 'team'].includes(S.page) && html`<div class="dockb"><div class="g pill menu dock" data-keep="dock"><button class="${S.brand === 'all' ? 'on' : ''}" aria-pressed="${S.brand === 'all'}" data-do="brand" data-id="all">All brands</button>${active(S.data.brands).map(b => html`<button class="${S.brand === b.brand_id ? 'on' : ''}" aria-pressed="${S.brand === b.brand_id}" data-do="brand" data-id="${b.brand_id}">${b.brand_name}</button>`)}${S.me.is_lead && html`<button class="add" data-do="editBrand" aria-label="Add a brand">+</button>`}</div></div>`}`;
};

const PAGES = {
  today: todayPage,
  overview(S) {
    const list = inMonth(S), now = onBoard(S), open = now.filter(p => p.status !== 'completed' && p.due_date).sort((a, b) => a.due_date.localeCompare(b.due_date));
    const late = open.filter(p => isLate(S, p));
    const care = [...new Set([...late, ...open.filter(p => daysBetween(S.today, p.due_date) <= 3), ...now.filter(p => p.status === 'review' || p.status === 'revision')])].slice(0, Math.max(5, active(S.data.brands).length - 1));
    const brands = active(S.data.brands).filter(b => S.brand === 'all' || b.brand_id === S.brand);
    return html`${month(S, `${brandName(S)}, today is ${long(S.today)}`)}<main>
    <div class="num">${[['Projects', list.length], ['Finished', list.filter(p => p.status === 'completed').length], ['In review', now.filter(p => p.status === 'review').length], ['Late', late.length]].map(([t, n], i) => html`<div class="g" style="--i:${i}"><span>${t}</span><b class="w ${i === 3 && n ? 'hot' : ''}">${n}</b></div>`)}</div>
    <div class="two even"><section class="g"><h2>Brands</h2>${brands.length ? brands.map(b => { const l = list.filter(p => p.brand_id === b.brand_id); return html`<button class="br" data-do="brand" data-id="${b.brand_id}">${tile(b)}<b>${b.brand_name}</b>${bar(l)}<span>${l.length ? `${l.filter(p => p.status === 'completed').length} of ${l.length} done` : 'No projects'}</span></button>`; }) : html`<p>No brands yet. ${S.me.is_lead ? 'Add the first one with the + button below.' : ''}</p>`}<div class="key">${['completed', 'review', 'revision', 'ongoing', 'planned'].map(s => html`<span><i class="${s}"></i>${STATUS[s]}</span>`)}</div></section>
    <section class="g"><h2>Needs attention</h2>${care.length ? care.map(p => html`<button class="at" data-do="project" data-id="${p.project_id}">${pic(S, p)}<div><b>${p.title}</b><span>${nick(S, p.assigned_to)}, ${brandOf(S, p)}</span></div><span>${isLate(S, p) || (p.status !== 'review' && p.status !== 'revision') ? when(S, p) : STATUS[p.status]}</span></button>`) : html`<p>All good. Nothing is late or waiting.</p>`}</section></div>
    <div class="wl">${active(S.data.members).map(m => { const l = now.filter(p => p.assigned_to === m.member_id), n = l.filter(p => p.status === 'completed').length; return html`<button class="g" data-do="person" data-id="${m.member_id}"><b class="w by">${face(S, m.member_id, 'md')}${nick(S, m.member_id)}</b>${bar(l)}<p>${l.length - n} open, ${n} done</p></button>`; })}</div></main>`;
  },
  board(S) {
    const list = onBoard(S).sort(urgentFirst), old = list.filter(p => p.start_date < S.month).length;
    return html`${month(S, count(list.length, 'project') + (old ? `, ${old} still open from earlier` : ''), people(S))}<main><div class="tabs">${Object.entries(STATUS).map(([s, name]) => html`<button class="${s === (S.col || 'ongoing') ? 'on' : ''}" aria-pressed="${s === (S.col || 'ongoing')}" data-do="col" data-id="${s}">${name}<b>${list.filter(p => p.status === s).length}</b></button>`)}</div><div class="cols">${Object.entries(STATUS).map(([s, name], i) => { const l = list.filter(p => p.status === s); if (s === 'completed') l.sort((x, y) => y.completed_on.localeCompare(x.completed_on)); return html`<section class="col ${s === (S.col || 'ongoing') ? 'sel' : ''}" data-status="${s}" style="--i:${i}"><h2>${name}<span>${l.length}</span></h2>${l.length ? html`${(s === 'completed' && !S.allDone ? l.slice(0, 5) : l).map(p => card(S, p, true))}${s === 'completed' && l.length > 5 && html`<button class="btn ln full" data-do="allDone">${S.allDone ? 'Show less' : `Show all ${l.length}`}</button>`}` : html`<p>Nothing here</p>`}</section>`; })}</div></main>`;
  },
  calendar(S) {
    const list = inMonth(S), days = monthDays(S.month);
    return html`${month(S, 'Tap a date to see its projects', people(S))}<main><div class="g cal"><div class="legend"><span><i class="dot"></i>1 project</span><span><i class="dot red"></i>2 or more projects</span></div><div class="wk">${WEEK.map(d => html`<span>${d}</span>`)}${days.map((d, i) => { const n = list.filter(p => p.start_date === d).length; return html`<button data-do="day" data-id="${d}" class="${n ? '' : 'none'} ${d === S.today ? 'td' : ''}" style="--i:${i}${i === 0 ? `;grid-column:${satColumn(d) + 1}` : ''}" aria-label="${long(d)}, ${n ? count(n, 'project') : 'no projects'}">${i + 1}${n > 0 && html`<i class="dot ${n > 1 ? 'red' : ''}">${n > 1 && n}</i>`}</button>`; })}</div></div>
    <h2 class="sec">${monthName(S.month)}, day by day</h2>${dayList(S)}</main>`;
  },
  tasks: S => html`${month(S, `Every date, ${count(inMonth(S).length, 'project')}`, people(S))}<main>${dayList(S, true)}</main>`,
  requests(S) {
    const wait = S.data.requests.filter(r => r.status === 'pending'), done = S.data.requests.filter(r => r.status !== 'pending').reverse().slice(0, 30);
    const now = wait.find(r => r.request_id === S.req) || wait[0], links = active(S.data.links);
    const item = r => html`<button class="r ${r === now ? 'on' : ''} ${r.status === 'pending' ? '' : 'old'}" data-do="request" data-id="${r.request_id}"><div><b>${r.title}</b><span>${r.requested_by}, ${short(r.start_date)} to ${short(r.due_date)}</span></div>${r.status === 'pending' ? html`<span class="stt">Open</span>` : html`<span>${r.status === 'approved' ? 'Approved, ' + nick(S, by(S.data.projects, 'project_id', r.project_id)?.assigned_to) : 'Declined'}</span>`}</button>`;
    return html`<div class="hd"><div><h1>Requests</h1><p>${wait.length ? `${count(wait.length, 'request')} waiting for your answer` : 'Nothing is waiting for you'}</p></div><button class="btn bk" data-do="newLink">New link</button></div><main><div class="req"><div>
    ${wait.length > 0 && html`<div class="g list">${wait.map(item)}</div>`}${done.length > 0 && html`<h2 class="sec">Answered</h2><div class="g list">${done.map(item)}</div>`}<h2 class="sec">Your links</h2>
    ${links.map(l => html`<section class="g link"><div><b>${l.department} request link</b><button class="btn sm" data-do="closeLink" data-id="${l.link_id}">Turn off</button></div><div class="rowb"><input readonly aria-label="${l.department} request link" value="${S.base}#r-${l.token}"><button class="btn bk" data-do="copyLink" data-id="${l.token}">Copy link</button><a class="btn ln" href="#r-${l.token}">Open form</a></div></section>`)}
    ${!links.length && html`<p class="g box">Make a link for each department. Anyone with the link can send you a project, but cannot see your board.</p>`}</div>
    ${now ? html`<section class="g panel">${requestBody(S, now)}</section>` : ''}</div></main>`;
  },
  reports(S) {
    const { kind, from, to, rows } = S.rep, all = chosen(S), inside = d => d && d >= from && d <= to;
    const done = all.filter(p => inside(p.completed_on)), dated = done.filter(p => p.due_date);
    const rate = dated.length ? Math.round(100 * dated.filter(p => p.completed_on <= p.due_date).length / dated.length) + '%' : '–';
    return html`<div class="hd"><div><div class="mon"><h1>Reports</h1><div><button class="arr" data-do="rep" data-id="-1" aria-label="Before">←</button><button class="arr" data-do="rep" data-id="1" aria-label="Next">→</button></div></div><p>${brandName(S)}, ${kind === 'week' ? `${short(from)} to ${short(to)}` : `${monthName(from.slice(0, 7))} ${from.slice(0, 4)}`}</p></div><div class="g pill menu">${[['week', 'Weekly'], ['month', 'Monthly']].map(([k, t]) => html`<button class="${kind === k ? 'on' : ''}" aria-pressed="${kind === k}" data-do="repKind" data-id="${k}">${t}</button>`)}</div></div><main>
    ${!rows ? html`<p class="wait">Counting…</p>` : html`<div class="g sums">${[[all.filter(p => inside(p.start_date)).length, 'new projects'], [done.length, 'completed'], [rate, 'on time'], [all.filter(p => isLate(S, p)).length, 'late now']].map(([n, t], i) => html`<div><b class="w ${i === 3 && n ? 'hot' : ''}">${n}</b><span>${t}</span></div>`)}</div>
    <h2 class="sec">Each person</h2><div class="pp">${rows.map((r, i) => { const l = reportWork(S, r.member_id), time = timeLine(S, r.member_id); return html`<section class="g" style="--i:${i}"><div class="rp"><div class="rn">${face(S, r.member_id, 'md')}<div><h2>${r.full_name}</h2><p>${time || 'No work time'}</p></div></div>${[[r.new_projects, 'new'], [r.completed, 'completed'], [r.sent_for_review, 'for review'], [r.revisions, r.revisions === 1 ? 'revision' : 'revisions'], [r.late_now, 'late'], [r.on_time == null ? '–' : r.on_time + '%', 'on time']].map(([n, t]) => html`<span class="${n === 0 || n === '–' ? 'zero' : t === 'late' ? 'hot' : ''}"><b class="w">${n}</b>${t}</span>`)}</div>${l.length > 0 && html`<details><summary>Show ${count(l.length, 'project')}</summary>${l.map(p => html`<button class="at" data-do="project" data-id="${p.project_id}">${pic(S, p)}<b>${p.title}</b>${tag(p.status)}</button>`)}</details>`}</section>`; })}</div>
    <section class="g dark"><div><h2>Share this report</h2><p>Copy it as text for your group, or download it for Excel.</p></div><div class="rowb"><button class="btn or" data-do="copyReport">Copy report</button><button class="btn ln" data-do="csv">Download</button></div></section>`}</main>`;
  },
  team(S) {
    const lead = S.me.is_lead, gone = S.data.projects.filter(p => p.is_archived);
    return html`<div class="hd"><div class="hi1">${face(S, S.me.member_id, 'lg')}<div><h1>${lead ? 'Team' : 'Account'}</h1><p>Logged in as ${S.me.full_name}. <button class="tl1" data-do="face" data-id="${S.me.member_id}">Change your picture</button></p></div></div><button class="btn ln" data-do="logout">Log out</button></div><main><div class="tm">
    <div>${lead && html`<section class="g box"><h2>People</h2>${S.data.members.map(m => html`<div class="pr has ${m.is_active ? '' : 'off'}">${face(S, m.member_id, 'md')}<div><b>${m.full_name}</b><span>${m.is_lead ? 'Lead' : m.job_title || 'Member'}, user ID ${m.user_id}</span></div><button class="btn sm ln" data-do="editPerson" data-id="${m.member_id}">Edit</button></div>`)}<button class="btn bk full" data-do="addPerson">Add a person</button></section>`}<section class="g box"><h2>Change your password</h2><form data-form="password"><label>Password now<input type="password" name="old" autocomplete="current-password" required></label><label>New password<input type="password" name="new" autocomplete="new-password" minlength="8" required></label><p class="err" role="alert"></p><button class="btn bk full">Change password</button></form></section>${lead && html`<section class="g box"><h2>Backup</h2><p>Saves everything on the board, with its full history, as one file. Do this every week and keep the file in your Google Drive.</p><button class="btn or" data-do="backup">Download backup</button></section><section class="g box"><h2>Removed projects</h2>${gone.length ? gone.map(p => html`<div class="pr"><div><b>${p.title}</b><span>${brandOf(S, p)}, ${short(p.start_date)}</span></div><button class="btn sm ln" data-do="restore" data-id="${p.project_id}">Bring back</button></div>`) : html`<p>Projects you remove from the board stay here. Nothing is ever deleted.</p>`}</section>`}</div>
    ${lead && html`<div><section class="g box"><h2>Brands</h2>${S.data.brands.map(b => html`<div class="pr ${b.is_active ? '' : 'off'}"><div><b>${b.brand_name}</b><span>${b.is_active ? count(live(S).filter(p => p.brand_id === b.brand_id).length, 'project') : 'Hidden'}</span></div><button class="btn sm ln" data-do="editBrand" data-id="${b.brand_id}">Edit</button></div>`)}<button class="btn bk full" data-do="editBrand">Add a brand</button></section></div>`}</div></main>`;
  },
};
// Hours and time off in the report. Hours belong to a person, not to a brand, so they show only for all brands
export const timeLine = (S, id) => {
  const t = S.brand === 'all' && S.rep.time?.find(x => x.member_id === id);
  if (!t) return '';
  return [`${hm(t.minutes)} worked on ${count(+t.days_worked, 'day')}`, +t.leave_days && `${count(+t.leave_days, 'day')} of leave`, +t.sick_days && `${count(+t.sick_days, 'sick day')}`, +t.hours_out && `${+t.hours_out}h out`].filter(Boolean).join(', ');
};
// Work that belongs in one person's report: finished in the period, or open by its end
export const reportWork = (S, id) => chosen(S).filter(p => p.assigned_to === id && (p.completed_on ? p.completed_on >= S.rep.from && p.completed_on <= S.rep.to : p.start_date <= S.rep.to)).sort(urgentFirst);

export const options = (list, now) => list.map(([v, t]) => html`<option value="${v}" ${v === now ? html`selected` : ''}>${t}</option>`);
const priorities = Object.entries(PRIORITY);
export const top = (title, sub) => html`<div class="dh"><div><h2 id="dt">${title}</h2>${sub && html`<p>${sub}</p>`}</div><button type="button" class="btn sm bk" data-do="close">Close</button></div>`;

export const requestBody = (S, r) => html`<span>Sent by ${r.requested_by}${by(S.data.links, 'link_id', r.link_id) && html` with the ${by(S.data.links, 'link_id', r.link_id).department} link`}, ${short(dhakaDate(new Date(r.sent_at)))}</span><h2>${r.title}</h2><p class="long">${r.details}</p>${r.file_link && html`<a class="btn sm ln" href="${r.file_link}" target="_blank" rel="noopener noreferrer">Open their link</a>`}
<div class="fx"><div><span>Brand</span><b>${brandOf(S, r)}</b></div><div><span>Type</span><b>${typeOf(S, r)}</b></div><div><span>Priority</span><b>${PRIORITY[r.priority]}</b></div></div>
${r.status !== 'pending' ? html`<p><b>${r.status === 'approved' ? 'Approved' : 'Declined'}</b>${r.reply && `: ${r.reply}`}</p>${r.project_id && html`<button class="btn bk full" data-do="project" data-id="${r.project_id}">Open the project</button>`}` : html`
<form data-form="approve" data-id="${r.request_id}"><div class="lb">Assigned to</div><div class="pick">${active(S.data.members).map(m => html`<label><input type="radio" name="person" value="${m.member_id}" required><span>${face(S, m.member_id)}${nick(S, m.member_id)} <small>${live(S).filter(p => p.assigned_to === m.member_id && p.status !== 'completed').length} open</small></span></label>`)}</div>
<div class="g2"><label>Start date<input type="date" name="start" value="${r.start_date}" required></label><label>Deadline<input type="date" name="due" value="${r.due_date}" required></label></div><label>Priority<select name="priority">${options(priorities, r.priority)}</select></label><p class="err" role="alert"></p>
<div class="rowb"><button class="btn or full" style="flex:1;width:auto">Approve</button><button type="button" class="btn ln full" style="width:auto" data-do="decline" data-id="${r.request_id}">Decline</button></div></form>`}`;

// Windows
export const WINDOWS = {
  day(S, date) {
    const l = inMonth(S).filter(p => p.start_date === date).sort(urgentFirst), due = chosen(S).filter(p => p.due_date === date && p.start_date !== date);
    return html`${top(long(date), `${weekday(date, 'long')}, ${l.length ? count(l.length, 'project') + (l.length > 1 ? ', most urgent first' : '') : 'no projects start on this day'}`)}<div class="days">${l.map(p => row(S, p))}</div>${due.length > 0 && html`<h3>Deadline on this day</h3>${due.map(p => html`<button class="at" data-do="project" data-id="${p.project_id}">${pic(S, p)}<div><b>${p.title}</b><span>${personOf(S, p.assigned_to)}</span></div>${tag(p.status)}</button>`)}`}${S.me.is_lead && html`<button class="btn or full" data-do="new" data-id="${date}">Add a project on this day</button>`}`;
  },
  project(S, id) {
    const p = by(S.data.projects, 'project_id', +id);
    if (!p) return html`${top('Not found')}`;
    return html`${top(p.title, `${brandOf(S, p)}, ${typeOf(S, p)}`)}<div class="pv">${pic(S, p, 'cover')}<div class="fx"><div><span>Assigned to</span><b class="by">${face(S, p.assigned_to)}${nick(S, p.assigned_to)}</b></div><div><span>Assigned by</span><b>${p.assigned_by}</b></div><div><span>Priority</span><b>${PRIORITY[p.priority]}</b></div><div><span>Start date</span><b>${short(p.start_date)}</b></div><div><span>Deadline</span><b class="${isLate(S, p) ? 'late' : ''}">${short(p.due_date)}</b></div><div><span>Finished</span><b>${p.completed_on ? short(p.completed_on) : 'Not yet'}</b></div></div></div>
    <div class="lb">Status</div>${canMove(S, p) && !p.is_archived ? html`<div class="sts">${Object.entries(STATUS).map(([s, t]) => html`<button class="${p.status === s ? 'on' : ''}" aria-pressed="${p.status === s}" data-do="status" data-id="${p.project_id}" data-to="${s}">${t}</button>`)}</div>` : html`<div class="sts">${tag(p.status)}</div>`}<p class="err" role="alert"></p>
    ${canMove(S, p) && !p.is_archived ? html`<form data-form="workLink" data-id="${p.project_id}"><label for="wl">Google Drive link of the work</label><div class="lk"><input id="wl" name="link" inputmode="url" autocomplete="off" maxlength="500" placeholder="Paste the Drive link here" value="${p.work_link}"><button class="btn or">${p.work_link ? 'Update link' : 'Submit link'}</button></div><p class="err" role="alert"></p></form>` : ''}
    ${p.notes && html`<h3>Notes</h3><p class="long">${p.notes}</p>`}
    <div class="rowb acts">${p.work_link && html`<a class="btn bk" href="${p.work_link}" target="_blank" rel="noopener noreferrer">Open submitted work</a>`}${p.file_link && html`<a class="btn ${p.work_link ? 'ln' : 'bk'}" href="${p.file_link}" target="_blank" rel="noopener noreferrer">Open brief files</a>`}${canMove(S, p) && html`<button class="btn ln" data-do="picture" data-id="${p.project_id}">${S.covers.has(p.project_id) ? 'Change picture' : 'Add picture'}</button>`}${S.me.is_lead && html`<button class="btn ln" data-do="edit" data-id="${p.project_id}">Edit</button><button class="btn ln" data-do="${p.is_archived ? 'restore' : 'remove'}" data-id="${p.project_id}">${p.is_archived ? 'Bring back' : 'Remove'}</button>`}</div>
    <h3>History</h3><ul class="hist">${S.hist?.id === p.project_id ? S.hist.rows.slice().reverse().map(h => html`<li><div>${STATUS[h.new_status]}${h.changed_by && `, by ${personOf(S, h.changed_by)}`}</div><span>${short(dhakaDate(new Date(h.changed_at)))}</span></li>`) : html`<li>Loading…</li>`}</ul>`;
  },
  edit(S, id, date) {
    const p = by(S.data.projects, 'project_id', +id) || { assigned_by: S.me.full_name, start_date: date || S.today, priority: 'mid', brand_id: S.brand, assigned_to: S.who };
    const brands = S.data.brands.filter(b => b.is_active || b.brand_id === p.brand_id), types = S.data.types.filter(t => t.is_active || t.type_id === p.type_id);
    return html`${top(id ? 'Edit project' : 'New project')}${!brands.length ? html`<p>Add a brand first, then you can add projects to it.</p><button class="btn or full" data-do="editBrand">Add a brand</button>` : html`<form data-form="project" data-id="${id || ''}"><label>Project name<input name="title" maxlength="140" value="${p.title}" required></label>
    <div class="g2"><label>Brand<select name="brand_id" required>${options(brands.map(b => [b.brand_id, b.brand_name]), p.brand_id)}</select></label><label>Type<select name="type_id" required>${options(types.map(t => [t.type_id, t.type_name]), p.type_id)}</select></label>
    <label>Assigned to<select name="assigned_to"><option value="">Nobody yet</option>${options(S.data.members.filter(m => m.is_active || m.member_id === p.assigned_to).map(m => [m.member_id, m.full_name]), p.assigned_to)}</select></label><label>Assigned by<input name="assigned_by" maxlength="80" value="${p.assigned_by}" required></label>
    <label>Start date<input type="date" name="start_date" value="${p.start_date}" required></label><label>Deadline<input type="date" name="due_date" value="${p.due_date}"></label>
    <label>Priority<select name="priority">${options(priorities, p.priority)}</select></label>${!id && html`<label>Status<select name="status">${options(Object.entries(STATUS), 'planned')}</select></label>`}</div>
    <label>Brief files link (Google Drive)<input name="file_link" type="url" pattern="https://.*" title="Start with https://" placeholder="https://" value="${p.file_link}"></label><label>Notes<textarea name="notes" maxlength="2000">${p.notes}</textarea></label><p class="err" role="alert"></p><button class="btn or full">${id ? 'Save' : 'Add project'}</button></form>`}`;
  },
  brand(S, id) {
    const b = by(S.data.brands, 'brand_id', +id);
    return html`${top(b ? 'Edit brand' : 'New brand', b ? '' : 'It gets its own tab at the bottom of the board')}<form data-form="brand" data-id="${id || ''}"><label>Brand name<input name="brand_name" maxlength="60" value="${b?.brand_name}" required></label><label>Colour<input type="color" name="color" value="${b?.color || '#f16333'}"></label><p class="err" role="alert"></p><button class="btn or full">${b ? 'Save' : 'Add brand'}</button>${b && html`<button type="button" class="btn ln full" data-do="hideBrand" data-id="${id}">${b.is_active ? 'Hide this brand' : 'Show this brand again'}</button>`}</form>`;
  },
  person(S, id) {
    const m = by(S.data.members, 'member_id', +id);
    return html`${top(m ? 'Edit person' : 'Add a person', m ? `User ID ${m.user_id}` : '')}${!m && html`<p>First make the login in Supabase: Authentication, Users, Add user. Use <b>userid@team-board.local</b> as the email and choose a password. Then fill in the same user ID here.</p>`}<form data-form="person" data-id="${id || ''}">${!m && html`<label>User ID<input name="user_id" pattern="[a-z0-9_.]{3,30}" title="3 to 30 small letters, numbers, dots or _" autocapitalize="none" autocomplete="off" required></label>`}<label>Name<input name="full_name" maxlength="80" value="${m?.full_name}" required></label><label>Job<input name="job_title" maxlength="60" value="${m?.job_title}" placeholder="Video editor"></label><p class="err" role="alert"></p><button class="btn or full">${m ? 'Save' : 'Add person'}</button>${m && html`<button type="button" class="btn ln full" data-do="setHours" data-id="${id}">Weekly hours</button><button type="button" class="btn ln full" data-do="face" data-id="${id}">Change picture</button>`}${m && !m.is_lead && html`<button type="button" class="btn ln full" data-do="stopPerson" data-id="${id}">${m.is_active ? 'Remove from the team' : 'Bring back to the team'}</button>`}</form>`;
  },
  link: () => html`${top('New request link', 'Make one for each department, so you know who is asking')}<form data-form="link"><label>Department<input name="department" maxlength="60" placeholder="Sales" required></label><p class="err" role="alert"></p><button class="btn or full">Make link</button></form>`,
  decline: (S, id) => html`${top('Decline this request?')}<form data-form="decline" data-id="${id}"><label>Reason (only your side can see it)<textarea name="reply" maxlength="500"></textarea></label><p class="err" role="alert"></p><button class="btn bk full">Decline request</button></form>`,
  sure: (S, id) => html`${top('Remove this project?', by(S.data.projects, 'project_id', +id)?.title)}<p>It leaves the board and the reports. You can bring it back from the Team page at any time.</p><p class="err" role="alert"></p><button class="btn bk full" data-do="reallyRemove" data-id="${id}">Remove project</button>`,
  request: (S, id) => { const r = by(S.data.requests, 'request_id', +id); return html`<div class="dh"><span></span><button class="btn sm bk" data-do="close">Close</button></div>${requestBody(S, r)}`; },
};

// The opening page: the team on its stage, and the login on glass in front of it
export const login = (demo, problem = '') => html`<div class="open"><h1>FoxMerit<br>Creatives<br><span>Cohort-space</span></h1>
  <div class="stage"><div class="crew" role="group" aria-label="Tap your picture to log in"><div>${CREW.map(([id], i) => html`<button type="button" data-n="${i + 1}" style="--i:${i}" aria-label="Log in as ${id}" aria-pressed="false"><img src="img/team-${i + 1}.webp" alt="" draggable="false"></button>`)}</div></div></div>
  <div class="g door"><h2>Log in</h2><form data-form="login"><div class="fold ask1"><div><p class="tip">Tap your picture or type your user ID.</p><label>User ID<input name="id" autocomplete="username" autocapitalize="none" spellcheck="false" required></label></div></div><div class="fold ask2"><div><div class="me"><span><img alt=""></span><b></b><button type="button" class="btn ln sm" data-crew-off>Change</button></div></div></div><label>Password<input type="password" name="password" autocomplete="current-password" required></label><p class="err" role="alert">${problem}</p><button class="btn or full">Log in</button></form><p>Forgot your password? Ask your lead for a new one.</p></div></div>`;
export const publicForm = (f, today, inside) => html`<div class="solo wide">${!f ? html`<div class="g"><h1>This link is closed</h1><p>Ask the creative team for a new one.</p></div>` : html`<h1>Send us a project</h1><p>Request form for the ${f.department} team</p><div class="g"><form data-form="send"><label>Project name<input name="title" maxlength="140" required></label>
<div class="g2"><label>Brand<select name="brand" required><option value="">Choose</option>${options((f.brands || []).map(b => [b.id, b.name]))}</select></label><label>Project type<select name="type" required><option value="">Choose</option>${options((f.types || []).map(t => [t.id, t.name]))}</select></label><label>Start date<input type="date" name="start" value="${today}" required></label><label>End date<input type="date" name="due" min="${today}" required></label></div>
<label>Assigned by (your name)<input name="by" maxlength="80" autocomplete="name" required></label><label>Priority<select name="priority">${options(priorities, 'mid')}</select></label><label>What is it about?<textarea name="details" maxlength="2000" required></textarea></label><label>Link to files, if you have one<input name="link" type="url" pattern="https://.*" title="Start with https://" placeholder="https://"></label><p class="err" role="alert"></p><button class="btn or full">Send request</button></form></div>`}${inside && html`<p><a class="btn ln" href="#requests">Back to the board</a></p>`}</div>`;
export const sent = (title, inside) => html`<div class="solo wide"><div class="g"><h1>Request sent</h1><p>${title} is now with the creative team. They will look at it and plan it.</p><button class="btn bk full" data-do="again">Send another</button></div>${inside && html`<p><a class="btn ln" href="#requests">Back to the board</a></p>`}</div>`;
