// the pictures come a few at a time, the one on screen first, and any that fails is asked for again. A gap could look like dry weather, so it is said out loud
let feedNo = 0;
function feed(root) {
  const no = ++feedNo,
    L = [...root.querySelectorAll('.map [data-u]:not([data-ok])')],
    rank = e => (e.closest('.fr') ? (e.closest('.fr').classList.contains('on') ? 1 : 2) : 0);
  next = () => {
    let b = 0;
    L.forEach((e, i) => {
      if (rank(e) < rank(L[b])) b = i;
    });
    return L.splice(b, 1)[0];
  };
  const one = async (e, n = 0) => {
    const u =
      (e.dataset.u.startsWith('http') ? '' : IEM) +
      e.dataset.u +
      (n ? (e.dataset.u.includes('?') ? '&' : '?') + 'r=' + n : '');
    try {
      if (e.tagName == 'CANVAS') await paintNow(e, u);
      else
        await new Promise((ok, bad) => {
          e.onload = ok;
          e.onerror = bad;
          e.src = u;
        });
      e.dataset.ok = 1;
      const f = e.closest('.fr');
      if (f && !f.querySelector('[data-u]:not([data-ok])')) f.classList.add('full');
    } catch {
      if (no != feedNo) return;
      if (n < 4) {
        await new Promise(r => setTimeout(r, 500 * 2 ** n));
        return one(e, n + 1);
      }
      e.style.visibility = 'hidden';
      const f = e.closest('.fr');
      if (f) f.classList.add('gap');
    }
  };
  const run = async () => {
    while (L.length && no == feedNo) await one(next());
  };
  for (let i = 0; i < 10; i++) run();
}
// ---- radar: fetched only when its tab is open, and again every ten minutes while it is. On My page it counts as open ----
const RD = { F: [], at: 0, busy: false, err: false };
let play = 0;
const on = k => !S.off.includes(k),
  onMy = k => !S.myOff.includes(k),
  wantsRadar = () => S.tab == 3 || (S.tab == MY_PAGE_TAB && onMy('radar'));
async function loadRadar(force) {
  loadMap(force);
  loadAirports(force);
  if (SNAP || RD.busy || !here() || !covers(here()) || (!force && nowMs() - RD.at < 10 * 6e4)) return;
  RD.busy = true;
  const ms = nowMs();
  try {
    const [run, seen] = await Promise.all([radarRun(), radarSeen()]);
    RD.F = radarFrames(run, ms, seen);
    RD.at = ms;
    RD.err = false;
  } catch {
    RD.err = true;
  }
  RD.busy = false;
  if (S.frame >= RD.F.length) S.frame = 0;
  draw();
}
// the wider map: the fronts every half hour, and every airport's reading only while the map that shows them is open
const WM = {
    now: null,
    days: [],
    st: null,
    at: 0,
    sat: 0,
    busy: false,
    sbusy: false,
    err: false,
    serr: false
  },
  wantsMap = () => !SNAP && here() && covers(here()) && wantsRadar() && (S.rv == 'map' || S.wide);
async function loadMap(force) {
  if (!wantsMap() || WM.busy || (!force && nowMs() - WM.at < 30 * 6e4)) return;
  WM.busy = true;
  const [a, ...D] = await Promise.all(
    [frontsNow(), frontsDay(0), frontsDay(1), frontsDay(2)].map(p =>
      p.catch(e => {
        console.warn('map:', e && e.message);
        return null;
      })
    )
  );
  if (a) WM.now = a;
  if (D.some(Boolean)) WM.days = D.filter(Boolean);
  WM.err = !a;
  WM.at = nowMs() - (a ? 0 : 25 * 6e4);
  WM.busy = false;
  draw();
}
async function loadAirports(force) {
  if (
    !wantsMap() ||
    S.rv != 'map' ||
    S.wday ||
    S.wl == 'clouds' ||
    WM.sbusy ||
    (!force && nowMs() - WM.sat < 30 * 6e4)
  )
    return;
  WM.sbusy = true;
  try {
    WM.st = await airports();
    WM.serr = false;
    WM.sat = nowMs();
  } catch (e) {
    WM.serr = true;
    WM.sat = nowMs() - 25 * 6e4;
    console.warn('airports:', e && e.message);
  }
  WM.sbusy = false;
  draw();
}
const frontsOk = () => (WM.now && nowMs() - WM.now.ms < 10 * 36e5 ? WM.now : null);
const halt = () => {
  clearInterval(play);
  play = 0;
};
function frame(i) {
  S.frame = i;
  const m = document.querySelector('.map'),
    f = RD.F[i];
  if (!m || !f) return;
  m.querySelectorAll('.fr').forEach((x, k) => x.classList.toggle('on', k == i));
  m.querySelector('.tag').textContent = radarTag(f, M.src.tz);
  document.querySelector('.leg').outerHTML = legend(f);
  document.querySelectorAll('[data-frame]').forEach((b, k) => b.classList.toggle('on', k == i));
  shown = view();
}
// on My page the radar pictures wait until you scroll near them
function feedSoon(el) {
  const m = document.querySelector('.map');
  if (io) {
    io.disconnect();
    io = null;
  }
  if (!m) return;
  if (S.tab != MY_PAGE_TAB || !window.IntersectionObserver) return feed(el);
  io = new IntersectionObserver(
    e => {
      if (e.some(x => x.isIntersecting)) {
        io.disconnect();
        feed(el);
      }
    },
    { rootMargin: '500px' }
  );
  io.observe(m);
}
