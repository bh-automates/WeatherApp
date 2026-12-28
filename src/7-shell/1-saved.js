// ---- the app ----
const SNAP = window.SNAP || null,
  KEY = 'bh-weather-v1';
const store = {
  get() {
    try {
      return JSON.parse(localStorage.getItem(KEY)) || {};
    } catch {
      return {};
    }
  },
  set(v) {
    try {
      localStorage.setItem(KEY, JSON.stringify(v));
    } catch {}
  }
};
const saved = store.get(),
  OWN = setOwn(saved.own),
  S = {
    own: OWN,
    places: Array.isArray(saved.places) && saved.places.length ? saved.places : [],
    at: saved.at || 0,
    tab: 0,
    sel: null,
    busy: false,
    err: false,
    data: cleanData(saved.data),
    grid: saved.grid && typeof saved.grid == 'object' ? saved.grid : {},
    full: saved.full !== false,
    xl: saved.xl,
    face: [0, 45, 90, 135, 180, 225, 270, 315].includes(saved.face) ? saved.face : 0,
    cl: saved.cl !== false,
    al: saved.al || {},
    frame: 0,
    moon: 0,
    dark: 0,
    look: ['light', 'dark'].includes(saved.look) ? saved.look : 'auto',
    amt: { rain: !saved.amt || saved.amt.rain !== false, snow: !saved.amt || saved.amt.snow !== false },
    bands: cleanTempBands(saved.bands),
    wb: cleanBandStarts(saved.wb, 99),
    sb: cleanBandStarts(saved.sb, 100),
    home: saved.home === true,
    first: saved.first === true,
    ed: saved.ed !== false,
    c: saved.c === true,
    act: cleanAct(saved.act),
    shut: Array.isArray(saved.shut)
      ? [
          'best',
          'jobs',
          'uvd',
          'baro',
          'norm',
          'nums',
          'good',
          'orbit',
          'phases',
          'weeks',
          'look',
          ...CHART_GROUPS.map(g => g[0]),
          ...SKYK
        ].filter(
          k =>
            saved.shut.includes(k) ||
            (k == 'nums' && !(saved.fk > 1)) ||
            (!(saved.fk > 2) && GROUPS_SHUT_AT_FIRST.includes(k)) ||
            (!(saved.fk > 3) && SKYK.includes(k))
        )
      : (saved.icons === false ? ['good'] : []).concat('nums', GROUPS_SHUT_AT_FIRST, SKYK),
    act7: saved.act7 !== false,
    job: cleanJob(saved.job),
    done: saved.done && typeof saved.done == 'object' ? saved.done : {},
    undo: null,
    air: saved.air || {},
    gnd: saved.gnd || {},
    obs: saved.obs || {},
    past: saved.past || {},
    met: saved.met || {},
    stn: saved.stn || {},
    norm: saved.norm || {},
    spc: saved.spc || {},
    warn: { ice: !saved.warn || saved.warn.ice !== false, air: !saved.warn || saved.warn.air !== false },
    rv: 'radar',
    wide: false,
    wday: 0,
    wl: 'fronts'
  };
S.off = knownPartKeys(saved.off);
S.myOff = knownPartKeys(saved.myOff);
if (Array.isArray(saved.ord)) {
  const mv = (old, now) => {
    const L = saved.ord.filter(x => old.includes(x)),
      i = saved.ord.indexOf(L[0]);
    if (
      L.join() == old.filter(x => L.includes(x)).join() &&
      saved.ord.slice(i, i + L.length).join() == L.join()
    )
      saved.ord = [
        ...saved.ord.slice(0, i),
        ...now.filter(x => L.includes(x)),
        ...saved.ord.slice(i + L.length)
      ];
  }; // parts left in their old order move to the new one
  if (!(saved.fk > 2)) mv(['air', 'uv', 'amt', 'pop', 'temp', 'wind', 'press'], CHART_KEYS);
  if (!(saved.fk > 3))
    mv(['moon', 'orbit', 'clouds', 'cal', 'sky'], ['clouds', 'moon', 'orbit', 'cal', 'sky']);
}
S.ord = Array.isArray(saved.ord) ? [...new Set(saved.ord.filter(x => ALL_PART_KEYS.includes(x)))] : [];
ALL_PART_KEYS.forEach((x, i) => {
  if (!S.ord.includes(x)) S.ord.splice(i ? S.ord.indexOf(ALL_PART_KEYS[i - 1]) + 1 : 0, 0, x);
});
// a part that is new since you last looked goes after the one it follows here
S.noTab = Array.isArray(saved.noTab) ? [0, 1, 2, 3, 4, 5].filter(i => saved.noTab.includes(i)) : [];
if (S.noTab.length > 5) S.noTab = [];
if (S.bands) TEMP_BANDS = S.bands;
if (S.wb) WIND_STARTS = S.wb;
if (S.sb) CLOUD_STARTS = S.sb;
SHOW_CELSIUS = S.c;
SHUT = S.shut;
if (S.at >= S.places.length) S.at = 0;
const here = () => S.places[S.at],
  id = p => p.lat + ',' + p.lon,
  save = () =>
    store.set({
      places: S.places,
      at: S.at,
      data: S.data,
      full: S.full,
      xl: S.xl,
      face: S.face,
      cl: S.cl,
      al: S.al,
      look: S.look,
      amt: S.amt,
      bands: S.bands,
      wb: S.wb,
      sb: S.sb,
      home: S.home,
      first: S.first,
      ed: S.ed,
      c: S.c,
      off: S.off,
      myOff: S.myOff,
      ord: S.ord,
      noTab: S.noTab,
      act: S.act,
      shut: S.shut,
      act7: S.act7,
      own: S.own,
      job: S.job,
      done: S.done,
      air: S.air,
      gnd: S.gnd,
      obs: S.obs,
      past: S.past,
      met: S.met,
      stn: S.stn,
      norm: S.norm,
      spc: S.spc,
      grid: S.grid,
      warn: S.warn,
      fk: 4
    });
const nowMs = () => (SNAP ? SNAP.now : Date.now());
const pastNow = () => (SNAP ? null : S.past[id(here())]);
const airNow = () => {
    const a = S.air[id(here())];
    return a && a.v && nowMs() - a.at < 24 * 36e5 ? a : null;
  },
  gndNow = () => {
    const g = S.gnd[id(here())];
    return g && (g.v || g.s) && nowMs() - g.at < 36 * 36e5 ? g : null;
  };
const alerts = () => {
    const a = here() && S.al[id(here())],
      L = a ? a.L.filter(x => !x.off || x.off > nowMs()) : [],
      w = M && S.warn.air && !L.some(x => /air quality|smoke/i.test(x.event)) && airAlert(M),
      z = M && S.warn.ice && !L.some(x => /freezing (rain|drizzle)|ice storm/i.test(x.event)) && iceAlert(M);
    return L.concat(z || [], w || []);
  },
  alOld = () => {
    const a = S.al[id(here())];
    return !a || !(nowMs() - a.at <= 15 * 6e4);
  },
  unsure = () => {
    const k = here() && id(here());
    return !!k && alOld() && !!((S.al[k] || {}).err || alLate == k);
  };
let M = null;
// what the other services gave, as long as it is fresh enough to stand for now
function extras(p) {
  const k = id(p),
    ms = nowMs(),
    ok = (o, h) => {
      const a = o[k];
      return !SNAP && a && ms - (a.at || 0) < h * 36e5 ? a : null;
    },
    s = ok(S.stn, 2),
    c = ok(S.spc, 6),
    a = airNow();
  M.ms = ms;
  M.met = ok(S.met, 12);
  M.stn = s && s.v && ms - s.v.ms < 3 * 36e5 ? s.v : null;
  M.norm = !SNAP && S.norm[k] ? S.norm[k].v : null;
  M.spc = c && c.v;
  M.uv = a && a.uv && a.uv.length ? { t: a.t, v: a.uv } : null;
  M.metErr = !M.met && !!(S.met[k] || {}).err;
  M.stnErr = !M.stn && !!(S.stn[k] || {}).err;
  M.smoke = ((S.al[k] || {}).L || []).some(
    x => /air quality|smoke|dust|fire weather/i.test(x.event) && (!x.off || x.off > ms)
  );
}
