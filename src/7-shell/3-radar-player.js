// the pictures come a few at a time, the one on screen first, and any that fails is asked for again. A gap
// could look like dry weather, so it is said out loud
let feedCounter = 0;
function loadPictures(root) {
  const no = ++feedCounter,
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
      (e.dataset.u.startsWith('http') ? '' : IOWA_MESONET_URL) +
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
      if (no != feedCounter) return;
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
    while (L.length && no == feedCounter) await one(next());
  };
  for (let i = 0; i < 10; i++) run();
}
// ---- radar: fetched only when its tab is open, and again every ten minutes while it is. On My page it
// counts as open ----
const RADAR = { F: [], at: 0, busy: false, err: false };
let playTimer = 0;
const partOn = k => !state.off.includes(k),
  partOnMyPage = k => !state.myOff.includes(k),
  wantsRadar = () => state.tab == 3 || (state.tab == MY_PAGE_TAB && partOnMyPage('radar'));
async function loadRadar(force) {
  loadMap(force);
  loadAirports(force);
  if (
    PREVIEW_SNAPSHOT ||
    RADAR.busy ||
    !placeNow() ||
    !radarCovers(placeNow()) ||
    (!force && nowMs() - RADAR.at < 10 * 6e4)
  )
    return;
  RADAR.busy = true;
  const ms = nowMs();
  try {
    const [run, seen] = await Promise.all([fetchRadarForecastTime(), fetchRadarPictureTime()]);
    RADAR.F = radarFrames(run, ms, seen);
    RADAR.at = ms;
    RADAR.err = false;
  } catch {
    RADAR.err = true;
  }
  RADAR.busy = false;
  if (state.frame >= RADAR.F.length) state.frame = 0;
  draw();
}
// the wider map: the fronts every half hour, and every airport's reading only while the map that shows them
// is open
const WEATHER_MAP = {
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
  wantsMap = () =>
    !PREVIEW_SNAPSHOT &&
    placeNow() &&
    radarCovers(placeNow()) &&
    wantsRadar() &&
    (state.rv == 'map' || state.wide);
async function loadMap(force) {
  if (!wantsMap() || WEATHER_MAP.busy || (!force && nowMs() - WEATHER_MAP.at < 30 * 6e4)) return;
  WEATHER_MAP.busy = true;
  const [a, ...D] = await Promise.all(
    [fetchFrontsNow(), fetchFrontsAhead(0), fetchFrontsAhead(1), fetchFrontsAhead(2)].map(p =>
      p.catch(e => {
        console.warn('map:', e && e.message);
        return null;
      })
    )
  );
  if (a) WEATHER_MAP.now = a;
  if (D.some(Boolean)) WEATHER_MAP.days = D.filter(Boolean);
  WEATHER_MAP.err = !a;
  WEATHER_MAP.at = nowMs() - (a ? 0 : 25 * 6e4);
  WEATHER_MAP.busy = false;
  draw();
}
async function loadAirports(force) {
  if (
    !wantsMap() ||
    state.rv != 'map' ||
    state.wday ||
    state.wl == 'clouds' ||
    WEATHER_MAP.sbusy ||
    (!force && nowMs() - WEATHER_MAP.sat < 30 * 6e4)
  )
    return;
  WEATHER_MAP.sbusy = true;
  try {
    WEATHER_MAP.st = await fetchAirports();
    WEATHER_MAP.serr = false;
    WEATHER_MAP.sat = nowMs();
  } catch (e) {
    WEATHER_MAP.serr = true;
    WEATHER_MAP.sat = nowMs() - 25 * 6e4;
    console.warn('airports:', e && e.message);
  }
  WEATHER_MAP.sbusy = false;
  draw();
}
const frontsOk = () => (WEATHER_MAP.now && nowMs() - WEATHER_MAP.now.ms < 10 * 36e5 ? WEATHER_MAP.now : null);
const stopPlaying = () => {
  clearInterval(playTimer);
  playTimer = 0;
};
function showFrame(i) {
  state.frame = i;
  const m = document.querySelector('.map'),
    f = RADAR.F[i];
  if (!m || !f) return;
  m.querySelectorAll('.fr').forEach((x, k) => x.classList.toggle('on', k == i));
  m.querySelector('.tag').textContent = radarTag(f, shownModel.src.tz);
  document.querySelector('.leg').outerHTML = radarLegend(f);
  document.querySelectorAll('[data-frame]').forEach((b, k) => b.classList.toggle('on', k == i));
  shownHtml = view();
}
// on My page the radar pictures wait until you scroll near them
function feedSoon(el) {
  const m = document.querySelector('.map');
  if (io) {
    io.disconnect();
    io = null;
  }
  if (!m) return;
  if (state.tab != MY_PAGE_TAB || !window.IntersectionObserver) return loadPictures(el);
  io = new IntersectionObserver(
    e => {
      if (e.some(x => x.isIntersecting)) {
        io.disconnect();
        loadPictures(el);
      }
    },
    { rootMargin: '500px' }
  );
  io.observe(m);
}
