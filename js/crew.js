// Opening page: tap a member and their user ID is filled in, while a sticker of them opens in halftone dots.
// One entry per picture (img/team-1 … team-5): the user ID, and how much of the picture's height the sticker uses.
export const CREW = [['abul', .68], ['rakib', 1], ['sadik', 1], ['tamim', .61], ['ridoy', 1]];
const GRAY = '#c6c6cd', DOT = '#dcdce1', PAD = .3, TIME = 1150, BACK = 380;
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const $ = (q, el = document) => el.querySelector(q);
const smooth = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
let live = [], running = false;

// The finished sticker: a gray shape a little bigger than the person, with the person on top
function cutout(img, keep, w, pad) {
  const h = w * img.naturalHeight * keep / img.naturalWidth, c = document.createElement('canvas'), s = document.createElement('canvas');
  c.width = s.width = Math.round(w + pad * 2); c.height = s.height = Math.round(h + pad * 2);
  const person = x => x.drawImage(img, 0, 0, img.naturalWidth, img.naturalHeight * keep, pad, pad, w, h);
  let x = s.getContext('2d'); person(x); x.globalCompositeOperation = 'source-in'; x.fillStyle = GRAY; x.fillRect(0, 0, s.width, s.height);
  x = c.getContext('2d');
  for (let a = 0; a < 48; a++) for (const r of [w * .02, w * .04]) x.drawImage(s, Math.cos(a * Math.PI / 24) * r, Math.sin(a * Math.PI / 24) * r);
  person(x);
  return c;
}
// One frame: dots grow from the middle until they join up. p goes from 0 (nothing) to 1 (whole sticker)
function draw(k) {
  const { x, art, cell } = k, W = art.width, H = art.height, far = Math.hypot(W, H) / 2, band = far * .42, front = k.p * (far + band);
  x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H);
  if (k.p >= 1) { x.drawImage(art, 0, 0); return; }
  const mask = new Path2D(), wave = new Path2D();
  for (let j = 0, y = 0; y < H + cell; y += cell * .866, j++) for (let i = j % 2 ? cell / 2 : 0; i < W + cell; i += cell) {
    const dx = i - W / 2, dy = y - H / 2, d = Math.hypot(dx, dy), g = (front - d) / band;
    if (g <= 0) continue;
    const r = Math.min(1, g * 1.15) * cell * .62;
    mask.moveTo(i + r, y); mask.arc(i, y, r, 0, 7);
    const edge = 1 - smooth((Math.hypot(dx / W, dy / H) * 2 - .62) / .36), q = Math.exp(-(((g - .22) / .2) ** 2)) * cell * .4 * edge;
    if (q > .3) { wave.moveTo(i + q, y); wave.arc(i, y, q, 0, 7); }
  }
  x.fill(mask); x.globalCompositeOperation = 'source-in'; x.drawImage(art, 0, 0);
  x.globalCompositeOperation = 'source-over'; x.fillStyle = DOT; x.fill(wave);
}
function run(before) {
  running = true;
  requestAnimationFrame(now => {
    const dt = Math.min(100, now - before);
    live = live.filter(k => {
      if (!k.el.isConnected) return false;
      if (k.t === k.to) return true;
      k.t = k.to ? Math.min(1, k.t + dt / TIME) : Math.max(0, k.t - dt / BACK);
      k.p = k.t < .5 ? 2 * k.t * k.t : 1 - 2 * (1 - k.t) ** 2;
      if (!k.t && !k.to) { k.el.remove(); return false; }
      draw(k);
      // The flat picture leaves only when the dots have covered it
      $(`.crew button[data-n="${k.n}"]`)?.classList.toggle('gone', !!k.to && k.p > .7);
      return true;
    });
    if (live.some(k => k.t !== k.to)) run(now); else running = false;
  });
}
function sticker(n) {
  const old = live.find(k => k.n === n && k.el.isConnected);
  if (old) { old.to = 1; old.el.classList.add('up'); return; }
  const stage = $('.stage'), img = $(`.crew button[data-n="${n}"] img`), box = $(`.crew button[data-n="${n}"]`).getBoundingClientRect(), at = stage.getBoundingClientRect();
  const sharp = Math.min(2, devicePixelRatio || 1), w = box.width * sharp, pad = w * PAD, art = cutout(img, CREW[n - 1][1], w, pad), el = document.createElement('canvas');
  el.width = art.width; el.height = art.height; el.className = 'stick'; el.setAttribute('aria-hidden', 'true');
  const left = box.left - at.left - pad / sharp, wide = art.width / sharp;
  el.style.cssText = `left:${left / at.width * 100}%;top:${(box.top - at.top - pad / sharp) / at.height * 100}%;width:${wide / at.width * 100}%;--dx:${((at.width / 2 - left - wide / 2) * .1).toFixed(1)}px;--dy:${CREW[n - 1][1] < 1 ? 3 : -5}%`;
  stage.append(el);
  live.push({ n, el, art, x: el.getContext('2d'), cell: Math.max(7, box.width / 26) * sharp, t: calm.matches ? .999 : 0, to: 1, p: 0 });
  el.offsetWidth; el.classList.add('up');
}
export function pick(n) {
  const open = $('.open'), form = $('form', open), id = form.elements.id, was = $('.crew .sel');
  if (was) was.classList.remove('sel', 'gone');
  open.querySelectorAll('.crew button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.n === n)));
  live.forEach(k => { if (k.n !== n) { k.to = 0; k.el.classList.remove('up'); if (calm.matches) k.t = .001; } });
  open.classList.toggle('on', !!n); $('.err', form).textContent = ''; form.elements.password.value = '';
  id.value = n ? CREW[n - 1][0] : ''; id.readOnly = !!n; id.tabIndex = n ? -1 : 0;
  if (n) {
    $(`.crew button[data-n="${n}"]`).classList.add('sel'); sticker(n);
    $('.me img', form).src = `img/team-${n}.webp`; $('.me b', form).textContent = id.value;
    // On a phone the keyboard would cover the picture, so there the person taps the password box themselves
    if (matchMedia('(pointer:fine)').matches) form.elements.password.focus({ preventScroll: true });
  } else if (matchMedia('(pointer:fine)').matches) id.focus({ preventScroll: true });
  if (!running) run(performance.now());
}
// The cutouts overlap, so a tap goes to the nearest face and not to the picture that happens to be in front
function nearest(e) {
  let best = 0, near = 1e9;
  document.querySelectorAll('.crew button').forEach(b => {
    const r = b.getBoundingClientRect(), d = Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.width * .56) / r.width;
    if (d < near && d < .85) { near = d; best = +b.dataset.n; }
  });
  return best;
}
document.addEventListener('click', e => {
  if (e.target.closest('[data-crew-off]')) return pick(0);
  const b = e.target.closest('.crew button'); if (!b) return;
  const n = e.detail ? nearest(e) || +b.dataset.n : +b.dataset.n;
  pick(b.closest('.open').querySelector('.sel')?.dataset.n === String(n) ? 0 : n);
});
document.addEventListener('pointermove', e => {
  const crew = e.pointerType === 'mouse' && e.target.closest?.('.crew'), n = crew ? nearest(e) : 0;
  document.querySelectorAll('.crew button').forEach(b => b.classList.toggle('hov', +b.dataset.n === n));
});
