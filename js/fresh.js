// Browsers keep old copies of the app's files for some minutes. This asks the site for the newest ones,
// and opens the board again by itself when something changed and nobody is in the middle of typing.
const FILES = ['./', 'style.css', ...['api', 'app', 'config', 'crew', 'demo', 'fresh', 'pages', 'today', 'util'].map(n => `js/${n}.js`)];
const seen = new Map();
let busy = false, last = 0, waiting = false;
const get = async (f, cache) => { const r = await fetch(f, { cache }); if (!r.ok) throw new Error(f); return r.text(); };
const inUse = () => !!document.querySelector('dialog[open], .open.on, :popover-open') || [...document.querySelectorAll('input:not([type=radio],[type=checkbox],[type=file],[readonly]), textarea')].some(i => i === document.activeElement || i.value !== i.defaultValue)
  || [...document.querySelectorAll('select')].some(x => x.selectedIndex > 0 && !x.options[x.selectedIndex].defaultSelected);
const reload = () => {
  if (inUse() || Date.now() - (+sessionStorage.getItem('fresh') || 0) < 60000) return;   // never twice in a minute
  sessionStorage.setItem('fresh', Date.now()); location.reload();
};
export async function freshen() {
  if (waiting) return reload();
  if (busy || Date.now() - last < 20000) return;
  busy = true;
  try {
    // First what this page was opened with, then what the site has now (this also renews the browser's copy)
    await Promise.all(FILES.map(async f => { if (!seen.has(f)) seen.set(f, await get(f, 'force-cache')); }));
    const now = await Promise.all(FILES.map(f => get(f, 'no-cache')));
    last = Date.now();
    if (now.some((t, i) => t !== seen.get(FILES[i]))) { waiting = true; reload(); }
  } catch { /* no connection: try again next time */ }
  busy = false;
}
setInterval(freshen, 60000 * 5);
setInterval(() => waiting && reload(), 5000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) freshen(); });
freshen();
