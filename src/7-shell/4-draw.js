// ---- one of three arrangements, sized to fill the screen: upright phone, sideways (phone, tablet, small window) and wide computer ----
const shape = () =>
  innerWidth >= 1250 && innerHeight >= 560
    ? 'desk'
    : innerWidth >= 560 && innerWidth > innerHeight * 1.2
      ? 'side'
      : 'phone';
const G = { H: 844, W: 390 };
function fit() {
  const w = innerWidth,
    h = innerHeight,
    L = shape(),
    lim = (x, a, b) => Math.max(a, Math.min(b, x)),
    z =
      L == 'desk'
        ? lim(Math.min(w / 1440, Math.max(h / 898, 0.85)), 0.8, 2)
        : L == 'side'
          ? lim(Math.min(w / 844, h / 384), 0.75, 1.6)
          : 1,
    R = document.documentElement,
    H = h / z,
    W = w / z;
  G.H = H;
  G.W = W;
  if (!R.style || !R.style.setProperty) return;
  for (const k of ['phone', 'side', 'desk']) R.classList.toggle(k, k == L);
  R.style.setProperty('--z', z.toFixed(3));
  R.style.setProperty('--H', H.toFixed(1) + 'px');
  R.style.setProperty('--wh', Math.min((H - 16) / 1.02, W * 0.455).toFixed(1) + 'px');
}
let shown = '',
  tabNow = -1,
  io = null;
// ---- the page must never stay blank. If a forecast can't be drawn, it is dropped from this device and asked for again;
// if the new one can't be drawn either, the page says so. Places and settings are never touched ----
let mendAt = 0;
const sorry = () => {
  shown = null;
  document.getElementById('app').innerHTML =
    '<main class="load"><div>This forecast can’t be shown right now. Your places and settings are safe.</div><button data-do="refresh">Try again</button></main>';
};
function draw() {
  try {
    return draw0();
  } catch (e) {
    console.warn('draw:', e && e.message);
    const p = here(),
      k = p && id(p);
    if (!k || SNAP || nowMs() - mendAt < 10 * 6e4) return sorry();
    mendAt = nowMs();
    for (const o of [S.data, S.al, S.air, S.gnd, S.obs, S.past, S.met, S.stn, S.norm, S.spc, S.grid])
      delete o[k];
    save();
    shown = null;
    M = null;
    try {
      draw0();
    } catch {
      sorry();
    }
    if (!S.busy) refresh();
  }
}
function draw0() {
  fit();
  const was = PT,
    html = view();
  if (html === shown) {
    tourFit();
    return;
  }
  shown = html;
  const el = document.getElementById('app'),
    f = document.activeElement,
    on =
      f &&
      el.contains &&
      el.contains(f) &&
      f.closest &&
      f.closest(
        '[data-do],[data-tab],[data-edit],[data-face],[data-dark],[data-moon],[data-frame],[data-play],[data-rv],[data-wide],[data-wday],[data-wl],[data-fold],[data-info],[data-job],.wheel'
      ),
    key =
      on &&
      ['face', 'dark', 'moon', 'frame', 'play', 'rv', 'wide', 'wday', 'wl', 'fold', 'info', 'job'].find(
        x => on.dataset[x] != null
      ),
    k =
      on &&
      (key
        ? `[data-${key}="${on.dataset[key]}"]`
        : on.dataset.do
          ? `.${on.className.split(' ')[0]}[data-do="${on.dataset.do}"]`
          : on.dataset.tab
            ? `[data-tab="${on.dataset.tab}"]`
            : '.wheel');
  const mn = tabNow == S.tab && document.querySelector('main'),
    y = mn ? mn.scrollTop : 0;
  tabNow = S.tab;
  // My page is long and holds the radar, so only the parts that changed are drawn again
  if (mn && was && PT && was.key === PT.key && document.querySelector('.my')) {
    let map = false;
    for (const i in PT.parts)
      if (PT.parts[i] !== was.parts[i]) {
        document.querySelector(`[data-part="${i}"]`).innerHTML = PT.parts[i];
        map = map || i == 'radar';
      }
    if (map) feedSoon(el);
  } else {
    el.innerHTML = html;
    if (y) document.querySelector('main').scrollTop = y;
    feedSoon(el);
  }
  tourFit();
  if (k) {
    const n = document.querySelector(k);
    if (n) n.focus({ preventScroll: true });
  }
}
// draws the open sheet again where it stands: same folds open, same place, same button in focus
function paint(msg) {
  const q = dlg(),
    b = q.querySelector && q.querySelector('.sheet'),
    y = b ? b.scrollTop : 0,
    open = b ? [...q.querySelectorAll('details[open]')].map(x => x.dataset.k) : [],
    f = document.activeElement,
    ks =
      ['do', 'own', 'sw', 'v', 'up', 'bs', 'b', 'bx', 'lims', 'jlim', 'st', 'sn', 'reset']
        .filter(k => f && q.contains(f) && f.dataset && f.dataset[k] != null)
        .map(k => `[data-${k}="${f.dataset[k]}"]`)
        .join('') +
      (f && f.dataset && f.dataset.by ? `[data-by="${f.dataset.by}"]` : '') +
      (f && f.dataset && f.dataset.f ? `[data-f="${f.dataset.f}"]` : '');
  q.setAttribute('aria-label', SH == 'set' ? 'Settings' : 'Edit this page');
  q.innerHTML = SH == 'set' ? sheet(msg) : editSheet(+SH.slice(5));
  open.forEach(k => {
    const d = q.querySelector(`details[data-k="${k}"]`);
    if (d) d.open = true;
  });
  q.querySelector('.sheet').scrollTop = y;
  if (ks) {
    const n = q.querySelector(ks);
    if (n) n.focus({ preventScroll: true });
  }
}
function flip(k) {
  const [a, b] = k.split(':'),
    tog = (L, x) => (L.includes(x) ? L.filter(y => y != x) : L.concat(x));
  if (a == 'rain' || a == 'snow') S.amt = { ...S.amt, [a]: !S.amt[a] };
  else if (a == 'c') SHOW_CELSIUS = S.c = !S.c;
  else if (a == 'acts') {
    S.act = { ...S.act, show: !S.act.show };
    checkSides();
  } else if (a == 'act') {
    S.act = { ...S.act, off: tog(S.act.off, b) };
    checkSides();
  } else if (a == 'g7') S.act7 = !S.act7;
  else if (a == 'jobs') S.job = { ...S.job, show: !S.job.show };
  else if (a == 'job') S.job = { ...S.job, off: tog(S.job.off, b) };
  else if (a == 'w') {
    S.warn = { ...S.warn, [b]: !S.warn[b] };
    checkSides();
  } else if (a == 'home') S.home = !S.home;
  else if (a == 'first') {
    S.first = !S.first;
  } else if (a == 'ed') S.ed = !S.ed;
  else if (a == 'at') S.off = tog(S.off, b);
  else if (a == 'my') S.myOff = tog(S.myOff, b);
  else if (a == 'tab') {
    const n = tog(S.noTab, +b);
    if (n.length > 5) {
      toast('Keep at least one tab');
      return;
    }
    S.noTab = n;
    if (S.home && n.includes(MY_PAGE_TAB)) S.home = false;
    if (n.includes(S.tab)) go(tabs()[0]);
  }
  save();
  draw();
  paint();
  if (wantsRadar()) loadRadar();
}
const rim = () => {
  shown = '';
  S.selMs = S.sel == null ? 0 : M.n24[S.sel].ms;
  document.getElementById('wh').innerHTML = wheel(M, S.sel);
};
