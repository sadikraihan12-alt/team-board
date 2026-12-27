const { chromium } = require('playwright');
(async () => {
  const u = process.argv[2], b = await chromium.launch(), errs = []; let bad = 0;
  const ok = (n, v) => { if (!v) bad = 1; console.log(v ? 'PASS' : 'FAIL', n); };
  const open = async (o = {}) => { const c = await b.newContext({ viewport: { width: 1360, height: 860 }, reducedMotion: 'reduce', acceptDownloads: true, ...o }); const p = await c.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => /Content Security|Refused/.test(m.text()) && errs.push(m.text())); await p.goto(u); return p; };
  const login = async (p, id, pw) => { await p.fill('[name=id]', id); await p.fill('[name=password]', pw); await p.click('form .or'); };
  const has = (p, t) => p.waitForSelector(`text=${t}`, { timeout: 6000 }).then(() => true, () => false);
  const nav = (p, t) => p.click(`nav a:has-text("${t}")`);
  const L = await open();
  await L.locator('.crew button[data-n="2"]').press('Enter'); ok('tapping a picture fills in the user ID', await L.inputValue('[name=id]') === 'rakib' && await L.isVisible('.me') && !await L.isVisible('[name=id]'));
  await L.waitForFunction(() => document.querySelector('.crew .gone')); ok('one sticker opens on top', await L.locator('.stick').count() === 1);
  await L.click('[data-crew-off]'); ok('Change brings back the empty user ID box', await L.inputValue('[name=id]') === '' && await L.isVisible('[name=id]'));
  await login(L, 'lead', 'wrong'); ok('wrong password refused', await has(L, 'Wrong user ID or password'));
  await login(L, 'LEAD ', 'lead-pass-1'); ok('lead logs in and lands on Today', await has(L, 'You have not started yet')); await nav(L, 'Overview'); await has(L, 'Projects this month');
  await L.click('.dock .add'); await L.fill('[name=brand_name]', 'Brand <b>One</b>'); await L.click('dialog .or'); ok('brand added, code shown as plain text', await has(L, 'Brand <b>One</b>') && await L.locator('.dock button b').count() === 0);
  await L.click('.dock .add'); await L.fill('[name=brand_name]', 'brand <B>one</b>'); await L.click('dialog .or'); ok('same brand twice refused', await has(L, 'already a brand with this name')); await L.click('dialog [data-do=close]');
  await L.click('text=Team >> nth=1').catch(() => {}); await L.goto(u + '/#team');
  for (const [i, n] of [['ana', 'Ana'], ['ben', 'Ben']]) { await L.click('[data-do=addPerson]'); await L.fill('[name=user_id]', i); await L.fill('[name=full_name]', n); await L.click('dialog .or'); await has(L, n + ' can log in now'); await L.waitForSelector('dialog[open]', { state: 'hidden' }); }
  await L.click('[data-do=addPerson]'); await L.fill('[name=user_id]', 'ghost'); await L.fill('[name=full_name]', 'G'); await L.click('dialog .or'); ok('person without a login refused', await has(L, 'First create the login')); await L.click('dialog [data-do=close]');
  ok('two people added', await L.locator('.pr:has-text("user ID")').count() === 3);
  const today = await L.evaluate(() => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(new Date())), plus = n => new Date(Date.parse(today) + n * 864e5).toISOString().slice(0, 10);
  const add = async (t, who, start, due, pr) => { await L.click('[data-do=new]'); await L.fill('[name=title]', t); await L.selectOption('[name=assigned_to]', { label: who }); await L.fill('[name=start_date]', start); await L.fill('[name=due_date]', due); await L.selectOption('[name=priority]', pr); await L.click('dialog .or'); };
  await nav(L, 'Tasks');
  await add('Bad dates', 'Ana', plus(3), plus(1), 'mid'); ok('deadline before start refused', await has(L, 'on or after the start date')); await L.click('dialog [data-do=close]'); await L.waitForSelector('dialog[open]', { state: 'hidden' });
  for (const [t, w, p] of [['Low one', 'Ana', 'low'], ['Top one', 'Ben', 'highest'], ['Mid one', 'Ana', 'mid']]) { await add(t, w, today, plus(4), p); await has(L, 'Added to ' + w); await L.waitForSelector('dialog[open]', { state: 'hidden' }); }
  const day = L.locator('.day.now'); ok('most urgent on top, 2 more behind', /Top one/.test(await day.locator('.pj').first().innerText()) && await day.locator('.more').innerText() === '2 more');
  await day.locator('.more').click(); ok('stack opens', await L.locator('.day.now .pj').count() === 3);
  await nav(L, 'Calendar'); ok('red dot with 3', await L.locator('.td .dot.red').innerText() === '3'); await L.click('.td'); ok('day window lists 3', await L.locator('dialog .pj').count() === 3); await L.click('dialog [data-do=close]');
  // a member
  const A = await open({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true });
  await login(A, 'Ana@team-board.local ', 'ana-pass-1'); ok('member logs in on a phone', await has(A, 'You have not started yet'));
  ok('member has no lead buttons', await A.locator('[data-do=new],.add,a[href="#requests"]').count() === 0);
  await nav(A, 'Board'); await A.click('.tabs button:has-text("Planned")'); ok('phone shows one status at a time', await A.locator('.col:visible').count() === 1); await A.click('.card:has-text("Top one")'); ok('member cannot move others\' work', await A.locator('dialog [data-do=status]').count() === 0 && await has(A, 'History')); await A.click('dialog [data-do=close]'); await A.waitForSelector('dialog[open]', { state: 'hidden' });
  await A.click('.card:has-text("Mid one")'); await A.click('dialog [data-to=review]'); ok('member moves own project', await has(A, 'Moved to Posted for review') && await has(A, 'Posted for review, by Ana'));
  const [fc] = await Promise.all([A.waitForEvent('filechooser'), A.click('[data-do=picture]')]);
  const png = await L.screenshot(); await fc.setFiles({ name: 'a.png', mimeType: 'image/png', buffer: png }); ok('member adds a picture', await has(A, 'Picture saved') && await A.locator('dialog .cover[style*="data:image/jpeg"]').count() === 1);
  await A.click('dialog [data-do=close]'); ok('no sideways scroll on a phone', await A.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  ok('server refuses a member who tries to edit', await A.evaluate(async () => { const { api } = await import('/js/api.js'); try { await api.edit('projects', 'project_id', 1, { title: 'hacked' }); return false; } catch { return true; } }));
  ok('server hides requests and history from a member', await A.evaluate(async () => { const { api } = await import('/js/api.js'); const d = await api.load(true), x = await api.backup(); return d.requests.length + d.links.length + x.change_history.length === 0; }));
  await A.click('.mebtn'); await A.click('#me a'); const [fc2] = await Promise.all([A.waitForEvent('filechooser'), A.click('.hd [data-do=face]')]); await fc2.setFiles({ name: 'me.png', mimeType: 'image/png', buffer: png }); ok('member sets their own picture', await A.waitForSelector('.face.lg[style*="data:image/jpeg"]').then(() => true, () => false));
  // the lead sees it, drags a card
  await L.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await nav(L, 'Board');
  ok('lead sees the member\'s change by itself', await L.waitForSelector('[data-status=review] .card:has-text("Mid one")').then(() => true, () => false));
  await L.dragAndDrop('.card:has-text("Low one")', '[data-status=ongoing]'); ok('drag to Ongoing', await L.waitForSelector('[data-status=ongoing] .card:has-text("Low one")').then(() => true, () => false));
  // the request link
  await nav(L, 'Requests'); await L.click('[data-do=newLink]'); await L.fill('[name=department]', 'Sales'); await L.click('dialog .or'); await has(L, 'Sales request link');
  const url = await L.locator('.link input').inputValue();
  const X = await open(); await X.goto(url); await X.reload(); ok('form opens without a login', await has(X, 'Request form for the Sales team'));
  await X.fill('[name=title]', 'Eid reel <img src=x onerror=alert(1)>'); await X.selectOption('[name=brand]', { index: 1 }); await X.selectOption('[name=type]', { index: 1 }); await X.fill('[name=start]', plus(2)); await X.fill('[name=due]', plus(6)); await X.fill('[name=by]', 'Karim'); await X.fill('[name=details]', 'Show the villas.\nThen the price.'); await X.click('form .or'); ok('request is sent', await has(X, 'Request sent'));
  ok('outsider cannot read the board', await X.evaluate(async () => { const { api } = await import('/js/api.js'); try { await api.load(true); return false; } catch { return true; } }));
  await L.reload(); await has(L, 'Waiting'); ok('lead sees the request', await has(L, 'Show the villas') && await L.locator('nav b').innerText() === '1');
  await L.click('.panel .pick label:has-text("Ben")'); ok('button names the person', await L.locator('.panel .or').innerText() === 'Approve for Ben'); await L.click('.panel .or'); ok('approved', await has(L, 'Approved, Ben'));
  await nav(L, 'Tasks'); if (plus(2).slice(0, 7) !== today.slice(0, 7)) await L.click('[data-do=month][data-id="1"]'); ok('approved project is in Tasks', await L.waitForSelector('.pj:has-text("Eid reel")').then(() => true, () => false));
  await nav(L, 'Requests'); await L.click('[data-do=closeLink]'); await has(L, 'no longer works'); await X.reload(); ok('closed link shows a closed page', await has(X, 'This link is closed'));
  // the timer, the week and time off
  const shut = p => p.waitForSelector('dialog[open]', { state: 'hidden' });
  await A.goto(u + '/#today'); await A.click('[data-do=startWork]'); ok('member starts the timer', await has(A, 'Working since'));
  const t1 = await A.locator('.clock').innerText(); await A.waitForTimeout(2200); ok('the clock runs', await A.locator('.clock').innerText() > t1);
  await A.reload(); ok('timer survives a reload', await has(A, 'Working since'));
  await L.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await nav(L, 'Today'); ok('lead sees who is working', await L.waitForSelector('.who:has-text("Ana") i.in').then(() => true, () => false));
  await A.click('[data-do=stopWork]'); ok('stopping shows the day', await A.locator('dialog:has-text("Mid one")').count() === 1); await A.fill('[name=done]', 'Two cuts <i>done</i>'); await A.click('dialog .or'); await shut(A); ok('timer stopped with a note', await has(A, 'Two cuts <i>done</i>') && await has(A, 'Start again'));
  await A.click('.hd [data-do=askOff]'); await A.click('.pick label:has-text("Out for some hours")'); ok('time block fields show', await A.locator('[name=from]').isVisible() && !await A.locator('[name=end]').isVisible());
  await A.fill('[name=start]', plus(1)); await A.fill('[name=reason]', 'Bank work'); await A.click('dialog .or'); ok('time block is needed', await has(A, 'Set the time you go out')); await A.fill('[name=from]', '14:00'); await A.fill('[name=to]', '16:30'); await A.click('dialog .or'); await shut(A); ok('ticket sent', await has(A, '14:00 to 16:30'));
  await A.click('.hd [data-do=askOff]'); await A.click('.pick label:has-text("Sick leave")'); await A.fill('[name=start]', plus(3)); await A.fill('[name=end]', plus(4)); await A.fill('[name=reason]', 'Fever'); await A.click('dialog .or'); await shut(A);
  await L.reload(); ok('lead sees 2 tickets', await has(L, '2 time-off tickets waiting') && await L.locator('nav .on b').innerText() === '2');
  await L.click('.ask .who:has-text("Sick leave")'); ok('ticket shows reason and deadlines', await has(L, 'Fever') && await has(L, 'Deadlines on these days')); await L.fill('[name=reply]', 'Get well soon'); await L.click('dialog .or'); await shut(L);
  await L.click('.ask .who'); await L.click('[data-do=noOff]'); await shut(L); ok('no tickets left', await L.waitForSelector('.ask', { state: 'detached' }).then(() => true, () => false));
  await A.reload(); await A.click('.who:has-text("Sick leave")'); ok('member sees the answer', await has(A, 'Get well soon')); await A.click('dialog [data-do=close]'); await shut(A);
  await L.click('.who:has-text("Ana") >> nth=0'); await L.click('[data-do=setHours]');
  // A day of this week (Saturday to Friday) that is not today and has no time off from the steps above
  const wd = new Date(today).getUTCDay(), gone = (wd + 1) % 7, free = [...Array(7).keys()].map(i => i - gone).find(n => ![0, 1, 3, 4].includes(n)), dn = (wd + free + 7) % 7, name = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][dn];
  await L.uncheck(`[name=on${dn}]`); await L.click('dialog .or'); await shut(L); await L.click('.wkp button:has-text("Ana")'); ok('day off shows in the week', await L.locator(`.week .rest:has-text("${name}"):has-text("Day off")`).count() === 1);
  await L.click('section:has-text("Team now") .who:has-text("Ana")'); await L.click('[data-do=fixTime]'); const w0 = await L.inputValue('[name=start]'); await L.fill('[name=start]', plus(-1) + 'T10:00'); await L.fill('[name=end]', plus(-1) + 'T12:30'); await L.click('dialog .or'); await shut(L); ok('lead corrects a time', w0.length === 16 && await has(L, 'Time corrected'));
  ok('member cannot see others\' times', await A.evaluate(async () => { const { api } = await import('/js/api.js'); const d = await api.load(true); return new Set([...d.sessions, ...d.off].map(x => x.member_id)).size === 1; }));
  ok('Today fits a phone', await A.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  // reports, removing, backup, password
  await nav(L, 'Reports'); ok('weekly report counts', await L.waitForSelector('.pp .g:has-text("Ana")').then(async e => /2\s*new[\s\S]*1\s*for review/.test(await e.innerText()))); await L.click('text=Monthly'); ok('monthly report', await has(L, 'Each person') && await has(L, 'worked on'));
  const dl = async s => { const [d] = await Promise.all([L.waitForEvent('download'), L.click(s)]); return require('fs').readFileSync(await d.path(), 'utf8'); };
  ok('report downloads', /"Ana","2"/.test(await dl('[data-do=csv]')));
  await nav(L, 'Board'); await L.click('.card:has-text("Low one")'); await L.click('dialog [data-do=remove]'); await L.click('[data-do=reallyRemove]'); await has(L, 'Removed'); ok('removed from the board', await L.locator('.card:has-text("Low one")').count() === 0);
  await L.click('.mebtn'); await L.click('#me a'); const back = JSON.parse(await dl('[data-do=backup]')); ok('backup has everything', back.projects.length === 4 && back.project_covers.length === 1 && back.change_history.length > 8);
  await L.click('[data-do=restore]'); await has(L, 'back on the board'); await nav(L, 'Board'); ok('brought back', await L.waitForSelector('.card:has-text("Low one")').then(() => true, () => false));
  await A.click('.mebtn'); await A.click('#me a'); await A.fill('[name=old]', 'wrong'); await A.fill('[name=new]', 'ana-pass-22'); await A.click('form .bk'); ok('old password is checked', await has(A, 'Wrong user ID or password')); await A.fill('[name=old]', 'ana-pass-1'); await A.click('form .bk'); ok('password changed', await has(A, 'Password changed'));
  await A.click('.mebtn'); await A.click('[data-do=password]'); ok('your menu opens the password box', await A.waitForFunction(() => document.activeElement?.name === 'old' && !document.querySelector('#me').matches(':popover-open')).then(() => true, () => false)); await A.click('.mebtn'); await A.click('#me [data-do=logout]'); await login(A, 'ana', 'ana-pass-22'); ok('new password works', await A.waitForSelector('.mebtn').then(() => true, () => false));
  const Z = await open(); await login(Z, 'stranger', 'stranger-1'); ok('login without a team place refused', await has(Z, 'not on the team yet'));
  // A new version comes online while somebody has the old one open
  const N = await open(); await N.waitForTimeout(1200); let loads = 0; N.on('load', () => loads++);
  const css = await (await N.request.get(u + '/style.css')).text(); await N.route('**/style.css', r => r.fulfill({ contentType: 'text/css', body: css + '/* new */' }));
  await N.fill('[name=id]', 'ana'); await N.clock.install(); await N.clock.runFor(301000); await N.waitForTimeout(700); await N.clock.runFor(6000); await N.waitForTimeout(400); ok('a new version waits while you type', loads === 0 && await N.inputValue('[name=id]') === 'ana');
  await N.fill('[name=id]', ''); await N.evaluate(() => document.activeElement.blur()); await N.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await N.waitForTimeout(1500); ok('then the board renews itself, once', loads === 1);
  ok('no page errors ' + errs.join(' | '), !errs.length);
  await b.close(); process.exit(bad);
})().catch(e => { console.error('FAIL stopped:', e.message.slice(0, 600)); process.exit(1); });
