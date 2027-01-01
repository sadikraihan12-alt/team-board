// The Today page: the work timer, the day's summary, the week, and time off
import { html, STATUS, addDays, short, long, weekday, satColumn, dhakaDate, monthName, moveMonth, monthDays, clock, at, hm, ticking, count, urgentFirst } from './util.js';
import { row, rowHead, nick, live, isLate, personOf, face, top, options, by, active } from './pages.js';

export const KIND = { leave: 'Leave', sick: 'Sick leave', hours: 'Out for some hours' };
const ANSWER = { pending: 'Waiting', approved: 'Approved', declined: 'Declined', cancelled: 'Cancelled' };
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const dow = day => new Date(day + 'T00:00:00Z').getUTCDay();
const LONGEST = 16 * 60;                                                      // minutes: a longer timer was forgotten

// A person's hours on one weekday: what the lead set, or 9:00 to 18:00
export const hoursOn = (S, id, wd) => S.data.hours.find(h => h.member_id === id && h.weekday === wd) || { is_off: false, start_time: '09:00', end_time: '18:00' };
const nice = t => t.slice(0, 5).replace(/^0/, '');
const span = h => `${nice(h.start_time)} to ${nice(h.end_time)}`;
export const running = (S, id) => S.data.sessions.find(s => s.member_id === id && !s.ended_at);
const sessionsOn = (S, id, day) => S.data.sessions.filter(s => s.member_id === id && dhakaDate(new Date(s.started_at)) === day);
const minutes = (S, s) => Math.min(LONGEST, ((s.ended_at ? new Date(s.ended_at) : S.now()) - new Date(s.started_at)) / 6e4);
const worked = (S, id, day) => sessionsOn(S, id, day).reduce((n, s) => n + minutes(S, s), 0);
export const forgotten = (S, s) => !!s && (S.now() - new Date(s.started_at)) / 6e4 > LONGEST;
const offOn = (S, id, day) => S.data.off.filter(o => o.member_id === id && o.start_date <= day && o.end_date >= day && (o.status === 'approved' || o.status === 'pending'));
export const offWhen = o => o.kind === 'hours' ? `${short(o.start_date)}, ${nice(o.from_time)} to ${nice(o.to_time)}` : o.start_date === o.end_date ? short(o.start_date) : `${short(o.start_date)} to ${short(o.end_date)}`;
export const waiting = S => S.me.is_lead ? S.data.off.filter(o => o.status === 'pending') : [];
const mark = o => html`<span class="stt ${{ approved: 'ongoing', pending: 'review' }[o.status] || ''}">${ANSWER[o.status]}</span>`;

const timer = S => {
  const me = S.me.member_id, s = running(S, me), list = sessionsOn(S, me, S.today), plan = hoursOn(S, me, dow(S.today)), old = forgotten(S, s);
  const away = offOn(S, me, S.today).find(o => o.status === 'approved');
  const before = list.filter(x => x.ended_at).reduce((n, x) => n + minutes(S, x), 0);
  const today = !s || dhakaDate(new Date(s.started_at)) === S.today;
  return html`<section class="g box timer ${s ? 'live' : ''}"><div><span class="state">${old ? 'Timer left running' : s ? `Working since ${today ? '' : short(dhakaDate(new Date(s.started_at))) + ', '}${clock(s.started_at)}` : list.length ? 'Not working right now' : 'You have not started yet'}</span>
  <b class="w clock" role="timer" ${s && !old ? html`data-since="${s.started_at}"` : ''}>${s && !old ? ticking(S.now() - new Date(s.started_at)) : ticking(before * 6e4)}</b>
  <p>${old ? `It started on ${short(dhakaDate(new Date(s.started_at)))} at ${clock(s.started_at)}. Tell us when you finished.` : away ? `${KIND[away.kind]} today${away.kind === 'hours' ? ', ' + nice(away.from_time) + ' to ' + nice(away.to_time) : ''}` : plan.is_off ? 'Today is your day off' : `Your hours today: ${span(plan)}`}${s && before > 0 && !old ? `. ${hm(before)} earlier today` : ''}</p></div>
  ${s ? html`<div class="tbtn"><button class="btn bk big" data-do="stopWork">${old ? 'Set finish time' : 'Close for the day'}</button>${!old && html`<button class="btn ln big" data-do="pauseWork">Take a break</button>`}</div>` : html`<button class="btn or big" data-do="startWork">${list.length ? 'Start again' : 'Check in'}</button>`}</section>`;
};

const movesToday = S => S.data.moves.filter(h => h.changed_by === S.me.member_id && h.old_status && dhakaDate(new Date(h.changed_at)) === S.today);
export const daySummary = S => {
  const me = S.me.member_id, list = sessionsOn(S, me, S.today), moved = [...new Map(movesToday(S).map(h => [h.project_id, h])).values()];
  const mine = live(S).filter(p => p.assigned_to === me && p.status !== 'completed'), done = live(S).filter(p => p.assigned_to === me && p.completed_on === S.today);
  return html`<div class="f"><span><b data-total="${list.filter(x => x.ended_at).reduce((n, x) => n + minutes(S, x), 0)}">${hm(worked(S, me, S.today))}</b>worked</span><span><b>${done.length}</b>finished</span><span><b>${mine.length}</b>still open</span></div>
  ${list.map(s => html`<div class="pr"><div><b>${clock(s.started_at)} to ${s.ended_at ? clock(s.ended_at) : 'now'}</b>${s.done && html`<span class="long">${s.done}</span>`}</div><span>${hm(minutes(S, s))}${s.by_hand ? ', typed in' : ''}</span></div>`)}
  ${moved.map(h => { const p = by(S.data.projects, 'project_id', h.project_id); return p && html`<div class="pr"><div><b>${p.title}</b></div><span>Moved to ${STATUS[h.new_status].toLowerCase()}</span></div>`; })}
  ${!list.length && !moved.length && html`<p>Your work times and the projects you move today show here.</p>`}`;
};

// Attendance: check in is the first start of a day, check out is the last stop. Both come from the timer, so there is nothing extra to fill in
const shown = S => S.wk && by(S.data.members, 'member_id', S.wk)?.is_active ? S.wk : S.me.member_id;
const FIRST = '2027-01';                                                     // the board's first real month
const attMonth = S => [FIRST, moveMonth(S.today.slice(0, 7), S.attMove || 0)].sort()[1];
const dayOf = (S, id, d) => {
  const list = sessionsOn(S, id, d).sort((a, b) => a.started_at.localeCompare(b.started_at)), open = list.find(s => !s.ended_at), off = offOn(S, id, d).find(o => o.kind !== 'hours' && o.status === 'approved');
  const joined = dhakaDate(new Date(by(S.data.members, 'member_id', id).created_at || 0));
  return { list, open, off, rest: hoursOn(S, id, dow(d)).is_off, came: list[0] && clock(list[0].started_at), left: list.length && !open ? clock(list.map(s => s.ended_at).sort().pop()) : '', missed: !list.length && d < S.today && d >= joined };
};
const attendance = S => {
  const id = shown(S), m = attMonth(S), own = id === S.me.member_id, all = monthDays(m), info = all.map(d => dayOf(S, id, d)), here = info.filter(x => x.list.length).length;
  return html`<section class="att"><div class="wh"><div><h2 class="sec">Attendance, ${monthName(m)}</h2><p>${count(here, 'day')} present${own ? '. Tap today to check in. Closing the timer checks you out.' : ''}</p></div><div><button class="arr" data-do="attMove" data-id="-1" aria-label="Month before" ${m === FIRST ? html`disabled` : ''}>←</button><button class="arr" data-do="attMove" data-id="1" aria-label="Next month" ${m >= S.today.slice(0, 7) ? html`disabled` : ''}>→</button></div></div>
  ${S.me.is_lead && html`<div class="g pill menu wkp" data-keep="wk">${active(S.data.members).map(p => html`<button class="${p.member_id === id ? 'on' : ''}" aria-pressed="${p.member_id === id}" data-do="wkWho" data-id="${p.member_id}">${face(S, p.member_id)}${nick(S, p.member_id)}</button>`)}</div>`}
  <div class="g box"><div class="ac">${['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map(d => html`<span>${d}</span>`)}${all.map((d, i) => {
    const x = info[i], now = d === S.today, say = x.came ? `In ${x.came}${x.left ? `, out ${x.left}` : ', still working'}` : x.off ? KIND[x.off.kind] : x.rest ? 'Day off' : now ? own ? 'Check in' : 'Not in yet' : x.missed ? 'No check-in' : '';
    return html`<button class="${x.came ? 'in' : x.off || x.rest ? 'rest' : x.missed ? 'miss' : ''} ${now ? 'td' : ''}" ${i ? '' : html`style="grid-column:${satColumn(d) + 1}"`} data-do="attDay" data-id="${d}" aria-label="${long(d)}${say ? ': ' + say : ''}" ${d > S.today ? html`disabled` : ''}><b>${+d.slice(8)}</b>${x.came ? html`<small>${x.came}</small><small>${x.left || 'Now'}</small>` : say && html`<small class="say">${say}</small>`}</button>`;
  })}</div><div class="key"><span><i class="kin"></i>Present: check in, then check out</span><span><i class="kmiss"></i>No check-in</span><span><i class="krest"></i>Day off or leave</span></div></div></section>`;
};
// A tap on today checks in straight away, unless there is something to read first
export const canCheckIn = (S, d) => { const x = dayOf(S, S.me.member_id, d); return shown(S) === S.me.member_id && d === S.today && !x.list.length && !x.off && !running(S, S.me.member_id); };

const week = S => {
  const id = shown(S), first = addDays(S.today, -satColumn(S.today) + 7 * (S.wkMove || 0)), days = [...Array(7)].map((_, i) => addDays(first, i));
  const total = days.reduce((n, d) => n + worked(S, id, d), 0);
  return html`<div class="wh"><div><h2 class="sec">${S.wkMove ? `${short(first)} to ${short(days[6])}` : 'This week'}</h2><p>${total ? `${hm(total)} worked` : 'No work time yet'}</p></div><div><button class="arr" data-do="wkMove" data-id="-1" aria-label="Week before">←</button><button class="arr" data-do="wkMove" data-id="1" aria-label="Next week">→</button></div></div>
  <div class="week">${days.map((d, i) => {
    const h = hoursOn(S, id, dow(d)), off = offOn(S, id, d), all = off.find(o => o.kind !== 'hours' && o.status === 'approved'), min = worked(S, id, d);
    const due = live(S).filter(p => p.assigned_to === id && p.due_date === d && p.status !== 'completed');
    return html`<div class="g ${d === S.today ? 'now' : ''} ${h.is_off || all ? 'rest' : ''}" style="--i:${i}"><div class="wd"><b class="w">${weekday(d)} ${+d.slice(8)}</b><span>${all ? KIND[all.kind] : h.is_off ? 'Day off' : span(h)}</span></div>
    <div class="we">${min > 0 && html`<i>${hm(min)} worked</i>`}${off.filter(o => o !== all).map(o => html`<i class="out">${o.kind === 'hours' ? `Out ${nice(o.from_time)} to ${nice(o.to_time)}` : KIND[o.kind]}${o.status === 'pending' ? ', waiting' : ''}</i>`)}${due.map(p => html`<button data-do="project" data-id="${p.project_id}" class="${isLate(S, p) ? 'late' : ''}">Due: ${p.title}</button>`)}</div></div>`;
  })}</div>`;
};

const teamNow = S => html`<section><h2 class="sec">Team now</h2><div class="tn">${active(S.data.members).map(m => {
  const s = running(S, m.member_id), min = worked(S, m.member_id, S.today), off = offOn(S, m.member_id, S.today).filter(o => o.status === 'approved'), all = off.find(o => o.kind !== 'hours');
  const state = forgotten(S, s) ? 'Timer left running' : s ? `Working since ${clock(s.started_at)}` : all ? KIND[all.kind] : min ? 'Stopped' : hoursOn(S, m.member_id, dow(S.today)).is_off ? 'Day off' : 'Not started';
  return html`<button class="g who" data-do="times" data-id="${m.member_id}">${face(S, m.member_id, `md ${s && !forgotten(S, s) ? 'in' : ''}`)}<div><b>${nick(S, m.member_id)}</b><span>${state}${off.filter(o => o.kind === 'hours').map(o => `, out ${nice(o.from_time)} to ${nice(o.to_time)}`).join('')}</span></div><b class="w">${min ? hm(min) : '–'}</b></button>`;
})}</div></section>`;

const offItem = (S, o, lead) => html`<button class="pr who ${lead ? 'has' : ''}" data-do="off" data-id="${o.off_id}">${lead && face(S, o.member_id, 'md')}<div><b>${lead ? nick(S, o.member_id) : KIND[o.kind]}</b><span>${lead ? KIND[o.kind] + ', ' : ''}${offWhen(o)}</span></div>${mark(o)}</button>`;
export const todayPage = S => {
  const me = S.me.member_id, wait = waiting(S), mine = S.data.off.filter(o => o.member_id === me).sort((a, b) => b.off_id - a.off_id).slice(0, 5), others = S.me.is_lead ? S.data.off.filter(o => o.member_id !== me && o.status === 'approved' && o.end_date >= S.today).sort((a, b) => a.start_date.localeCompare(b.start_date)).slice(0, 8) : [];
  const work = live(S).filter(p => p.assigned_to === me && p.status !== 'completed' && p.start_date <= S.today).sort(urgentFirst).slice(0, 5);
  return html`<div class="hd"><div class="hi1">${face(S, me, 'lg')}<div><h1>Today</h1><p>${weekday(S.today, 'long')}, ${long(S.today)}. Hello, ${nick(S, me)}</p></div></div><button class="btn ln" data-do="askOff">Ask for time off</button></div><main>
  <div class="two">${timer(S)}<section class="g box"><h2>Your day so far</h2>${daySummary(S)}</section></div>
  ${wait.length > 0 && html`<section class="g box ask"><h2>${count(wait.length, 'time-off ticket')} waiting for you</h2>${wait.map(o => offItem(S, o, true))}</section>`}
  ${attendance(S)}
  ${week(S)}
  ${work.length > 0 && html`<h2 class="sec">Your work now</h2><div class="days solo1"><div class="colh">${rowHead()}</div>${work.map(p => row(S, p))}</div>`}
  ${S.me.is_lead && teamNow(S)}
  <h2 class="sec">Time off</h2><section class="g box">${mine.length ? mine.map(o => offItem(S, o)) : html`<p>Leave, sick leave, or out for some hours: send a ticket and see the answer here.</p>`}${others.length > 0 && html`<h3 class="sub">Coming up in the team</h3>${others.map(o => offItem(S, o, true))}`}</section></main>`;
};

const local = t => { const d = new Date(t); return dhakaDate(d) + 'T' + clock(d); };
export const TIME_WINDOWS = {
  attDay(S, d) {
    const id = shown(S), x = dayOf(S, id, d), own = id === S.me.member_id && d === S.today, run = running(S, S.me.member_id);
    return html`${top(`${weekday(d, 'long')}, ${long(d)}`, personOf(S, id))}${x.list.length ? html`<div class="f"><span><b>${x.came}</b>check in</span><span><b>${x.left || 'Working'}</b>check out</span><span><b>${hm(worked(S, id, d))}</b>worked</span></div>${x.list.map(s => html`<div class="pr"><div><b>${clock(s.started_at)} to ${s.ended_at ? clock(s.ended_at) : 'now'}</b>${s.done && html`<span class="long">${s.done}</span>`}</div><span>${hm(minutes(S, s))}${s.by_hand ? ', typed in' : ''}</span></div>`)}` : html`<p>${x.off ? KIND[x.off.kind] : x.rest ? 'Day off' : 'No check-in on this day.'}</p>`}
    ${own ? run ? html`<button class="btn bk full" data-do="stopWork">${forgotten(S, run) ? 'Set finish time' : 'Close for the day'}</button>` : html`<p class="err" role="alert"></p><button class="btn or full" data-do="startWork">${x.list.length ? 'Start again' : 'Check in'}</button>` : ''}`;
  },
  stopWork(S) {
    const s = running(S, S.me.member_id), old = forgotten(S, s);
    return html`${top(old ? 'When did you finish?' : 'Close for the day?', old ? `This timer started on ${short(dhakaDate(new Date(s.started_at)))} at ${clock(s.started_at)}` : `This checks you out at ${clock(S.now())}. Only going for lunch? Use Take a break.`)}${!old && daySummary(S)}<form data-form="stopWork">${old && html`<label>Finish time<input type="datetime-local" name="end" min="${local(s.started_at)}" max="${local(S.now())}" value="${dhakaDate(new Date(s.started_at))}T18:00" required></label>`}<label>What did you finish? (you can leave this empty)<textarea name="done" maxlength="1000"></textarea></label><p class="err" role="alert"></p><button class="btn or full">${old ? 'Save' : 'Close and check out'}</button></form>`;
  },
  askOff: S => html`${top('Ask for time off', S.me.is_lead ? 'You are the lead, so your own ticket is approved at once' : 'Your lead sees it at once and answers here')}<form data-form="askOff" class="offf"><div class="lb">What is it?</div><div class="pick">${Object.entries(KIND).map(([k, t], i) => html`<label><input type="radio" name="kind" value="${k}" ${i === 0 ? html`checked` : ''}><span>${t}</span></label>`)}</div>
  <div class="g2"><label><span class="wh1">First day</span><span class="wh2">Day</span><input type="date" name="start" value="${S.today}" required></label><label class="wh1">Last day<input type="date" name="end" value="${S.today}"></label></div><div class="g2 wh2"><label>Out from<input type="time" name="from"></label><label>Back at<input type="time" name="to"></label></div>
  <label>Reason<textarea name="reason" maxlength="1000" required></textarea></label><p class="err" role="alert"></p><button class="btn or full">Send ticket</button></form>`,
  off(S, id) {
    const o = by(S.data.off, 'off_id', +id), own = o.member_id === S.me.member_id, open = o.status === 'pending';
    const hit = S.me.is_lead ? live(S).filter(p => p.assigned_to === o.member_id && p.status !== 'completed' && p.due_date >= o.start_date && p.due_date <= o.end_date) : [];
    return html`${top(KIND[o.kind], `${personOf(S, o.member_id)}, ${offWhen(o)}`)}${mark(o)}<h3>Reason</h3><p class="long">${o.reason}</p>${o.reply && html`<h3>Answer</h3><p class="long">${o.reply}</p>`}
    ${hit.length > 0 && html`<h3>Deadlines on these days</h3>${hit.map(p => html`<button class="pr who" data-do="project" data-id="${p.project_id}"><div><b>${p.title}</b><span>${short(p.due_date)}</span></div></button>`)}`}
    ${open && S.me.is_lead ? html`<form data-form="answerOff" data-id="${id}"><label>Note to ${personOf(S, o.member_id)} (you can leave this empty)<textarea name="reply" maxlength="500"></textarea></label><p class="err" role="alert"></p><div class="rowb"><button class="btn or full" style="flex:1;width:auto">Approve</button><button type="button" class="btn ln full" style="width:auto" data-do="noOff" data-id="${id}">Decline</button></div></form>` : own && (open || (o.status === 'approved' && o.end_date >= S.today)) ? html`<p class="err" role="alert"></p><button class="btn ln full" data-do="cancelOff" data-id="${id}">Cancel this ticket</button>` : ''}`;
  },
  times(S, id) {
    const list = S.data.sessions.filter(s => s.member_id === +id).slice().reverse().slice(0, 30);
    return html`${top(personOf(S, +id), 'Work times, newest first')}${list.length ? list.map(s => html`<div class="pr"><div><b>${short(dhakaDate(new Date(s.started_at)))}, ${clock(s.started_at)} to ${s.ended_at ? clock(s.ended_at) : 'now'}</b><span class="long">${hm(minutes(S, s))}${s.by_hand ? ', typed in by hand' : ''}${s.done ? `. ${s.done}` : ''}</span></div><button class="btn sm ln" data-do="fixTime" data-id="${s.session_id}">Correct</button></div>`) : html`<p>No work times yet.</p>`}<button class="btn bk full" data-do="setHours" data-id="${id}">Change weekly hours</button>`;
  },
  fixTime(S, id) {
    const s = by(S.data.sessions, 'session_id', +id);
    return html`${top('Correct this time', personOf(S, s.member_id))}<form data-form="fixTime" data-id="${id}"><label>Started<input type="datetime-local" name="start" value="${local(s.started_at)}" required></label><label>Finished<input type="datetime-local" name="end" value="${local(s.ended_at || S.now())}" required></label><p class="err" role="alert"></p><button class="btn or full">Save</button></form>`;
  },
  setHours: (S, id) => html`${top('Weekly hours', personOf(S, +id))}<form data-form="setHours" data-id="${id}">${[6, 0, 1, 2, 3, 4, 5].map(d => { const h = hoursOn(S, +id, d); return html`<div class="hrs"><label class="tick"><input type="checkbox" name="on${d}" ${h.is_off ? '' : html`checked`}><b>${DAYS[d]}</b></label><input type="time" name="from${d}" aria-label="${DAYS[d]} from" value="${h.start_time.slice(0, 5)}" required><input type="time" name="to${d}" aria-label="${DAYS[d]} to" value="${h.end_time.slice(0, 5)}" required></div>`; })}<p>Untick a day to make it a day off.</p><p class="err" role="alert"></p><button class="btn or full">Save</button></form>`,
};
