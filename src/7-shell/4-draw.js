// ---- one of three arrangements, sized to fill the screen: upright phone, sideways (phone, tablet, small
// window) and wide computer ----
const screenShape = () =>
  innerWidth >= 1250 && innerHeight >= 560
    ? 'desk'
    : innerWidth >= 560 && innerWidth > innerHeight * 1.2
      ? 'side'
      : 'phone';
const SCREEN = { H: 844, W: 390 };
function fitToScreen() {
  const w = innerWidth,
    h = innerHeight,
    L = screenShape(),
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
  SCREEN.H = H;
  SCREEN.W = W;
  if (!R.style || !R.style.setProperty) return;
  for (const k of ['phone', 'side', 'desk']) R.classList.toggle(k, k == L);
  R.style.setProperty('--z', z.toFixed(3));
  R.style.setProperty('--H', H.toFixed(1) + 'px');
  R.style.setProperty('--wh', Math.min((H - 16) / 1.02, W * 0.455).toFixed(1) + 'px');
}
let shownHtml = '',
  tabNow = -1,
  io = null;
// ---- the page must never stay blank. If a forecast can't be drawn, it is dropped from this device and asked
// for again;
// if the new one can't be drawn either, the page says so. Places and settings are never touched ----
let mendAt = 0;
const showSorry = () => {
  shownHtml = null;
  document.getElementById('app').innerHTML =
    '<main class="load"><div>This forecast can’t be shown right now. Your places and settings are ' +
    'safe.</div><button data-do="refresh">Try again</button></main>';
};
function draw() {
  try {
    return drawPage();
  } catch (e) {
    console.warn('draw:', e && e.message);
    const place = placeNow(),
      k = place && placeKey(place);
    if (!k || PREVIEW_SNAPSHOT || nowMs() - mendAt < 10 * 6e4) return showSorry();
    mendAt = nowMs();
    for (const o of [
      state.data,
      state.al,
      state.air,
      state.gnd,
      state.lake,
      state.coast,
      state.obs,
      state.past,
      state.met,
      state.stn,
      state.norm,
      state.spc,
      state.week2,
      state.grid
    ])
      delete o[k];
    saveState();
    shownHtml = null;
    shownModel = null;
    try {
      drawPage();
    } catch {
      showSorry();
    }
    if (!state.busy) refresh();
  }
}
function drawPage() {
  fitToScreen();
  const was = PT,
    html = view();
  if (html === shownHtml) {
    tourFit();
    return;
  }
  shownHtml = html;
  const el = document.getElementById('app'),
    f = document.activeElement,
    on =
      f &&
      el.contains &&
      el.contains(f) &&
      f.closest &&
      f.closest(
        '[data-do],[data-tab],[data-edit],[data-face],[data-dark],[data-moon],[data-frame],[data-play],' +
          '[data-rv],[data-wide],[data-wday],[data-wl],[data-fold],[data-info],[data-job],[data-span],.wheel'
      ),
    key =
      on &&
      [
        'face',
        'dark',
        'moon',
        'frame',
        'play',
        'rv',
        'wide',
        'wday',
        'wl',
        'fold',
        'info',
        'job',
        'span'
      ].find(x => on.dataset[x] != null),
    k =
      on &&
      (key
        ? `[data-${key}="${on.dataset[key]}"]`
        : on.dataset.do
          ? `.${on.className.split(' ')[0]}[data-do="${on.dataset.do}"]`
          : on.dataset.tab
            ? `[data-tab="${on.dataset.tab}"]`
            : '.wheel');
  const mn = tabNow == state.tab && document.querySelector('main'),
    y = mn ? mn.scrollTop : 0;
  tabNow = state.tab;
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
function paintSheet(msg) {
  const q = settingsDialog(),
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
  q.setAttribute('aria-label', SHEET_NOW == 'set' ? 'Settings' : 'Edit this page');
  q.innerHTML = SHEET_NOW == 'set' ? settingsSheet(msg) : editSheet(+SHEET_NOW.slice(5));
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
function flipSetting(k) {
  const [a, b] = k.split(':'),
    tog = (L, x) => (L.includes(x) ? L.filter(y => y != x) : L.concat(x));
  if (a == 'rain' || a == 'snow') state.amt = { ...state.amt, [a]: !state.amt[a] };
  else if (a == 'c') SHOW_CELSIUS = state.c = !state.c;
  else if (a == 'acts') {
    state.act = { ...state.act, show: !state.act.show };
    checkSides();
  } else if (a == 'act') {
    state.act = { ...state.act, off: tog(state.act.off, b) };
    checkSides();
  } else if (a == 'g7') state.act7 = !state.act7;
  else if (a == 'jobs') state.job = { ...state.job, show: !state.job.show };
  else if (a == 'job') state.job = { ...state.job, off: tog(state.job.off, b) };
  else if (a == 'w') {
    state.warn = { ...state.warn, [b]: !state.warn[b] };
    checkSides();
  } else if (a == 'home') state.home = !state.home;
  else if (a == 'first') {
    state.first = !state.first;
  } else if (a == 'ed') state.ed = !state.ed;
  else if (a == 'at') state.off = tog(state.off, b);
  else if (a == 'my') state.myOff = tog(state.myOff, b);
  else if (a == 'tab') {
    const n = tog(state.noTab, +b);
    if (n.length > 5) {
      showToast('Keep at least one tab');
      return;
    }
    state.noTab = n;
    if (state.home && n.includes(MY_PAGE_TAB)) state.home = false;
    if (n.includes(state.tab)) goToTab(tabsShown()[0]);
  }
  saveState();
  draw();
  paintSheet();
  if (wantsRadar()) loadRadar();
}
const redrawWheel = () => {
  shownHtml = '';
  state.selMs = state.sel == null ? 0 : shownModel.n24[state.sel].ms;
  document.getElementById('wh').innerHTML = drawWheel(shownModel, state.sel);
};
