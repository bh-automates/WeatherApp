// ---- the app ----
const PREVIEW_SNAPSHOT = window.SNAP || null,
  STORAGE_KEY = 'bh-weather-v1';
const deviceStore = {
  get() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    } catch {
      return {};
    }
  },
  set(v) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(v));
    } catch {}
  }
};
const savedRaw = deviceStore.get(),
  OWN_ITEMS = cleanOwnItems(savedRaw.own),
  state = {
    own: OWN_ITEMS,
    places: Array.isArray(savedRaw.places) && savedRaw.places.length ? savedRaw.places : [],
    at: savedRaw.at || 0,
    tab: 0,
    sel: null,
    busy: false,
    err: false,
    data: cleanData(savedRaw.data),
    grid: savedRaw.grid && typeof savedRaw.grid == 'object' ? savedRaw.grid : {},
    full: savedRaw.full !== false,
    xl: savedRaw.xl,
    face: [0, 45, 90, 135, 180, 225, 270, 315].includes(savedRaw.face) ? savedRaw.face : 0,
    cl: savedRaw.cl !== false,
    al: savedRaw.al || {},
    frame: 0,
    moon: 0,
    dark: 0,
    look: ['light', 'dark'].includes(savedRaw.look) ? savedRaw.look : 'auto',
    amt: {
      rain: !savedRaw.amt || savedRaw.amt.rain !== false,
      snow: !savedRaw.amt || savedRaw.amt.snow !== false
    },
    bands: cleanTempBands(savedRaw.bands),
    wb: cleanBandStarts(savedRaw.wb, 99),
    sb: cleanBandStarts(savedRaw.sb, 100),
    home: savedRaw.home === true,
    first: savedRaw.first === true,
    ed: savedRaw.ed !== false,
    c: savedRaw.c === true,
    act: cleanAct(savedRaw.act),
    shut: Array.isArray(savedRaw.shut)
      ? [
          'best',
          'lake',
          'coast',
          'tides',
          'water',
          'hot',
          'dry',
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
          ...SKY_ROW_KEYS
        ].filter(
          k =>
            savedRaw.shut.includes(k) ||
            (k == 'nums' && !(savedRaw.fk > 1)) ||
            (!(savedRaw.fk > 2) && GROUPS_SHUT_AT_FIRST.includes(k)) ||
            (!(savedRaw.fk > 3) && SKY_ROW_KEYS.includes(k)) ||
            // a local status starts as one line: it opens when someone wants the detail
            (!(savedRaw.fk > 4) && k == 'lake') ||
            (!(savedRaw.fk > 5) && ['water', 'hot', 'dry'].includes(k)) ||
            (!(savedRaw.fk > 6) && k == 'coast')
        )
      : (savedRaw.icons === false ? ['good'] : []).concat(
          'nums',
          'lake',
          'coast',
          'water',
          'hot',
          'dry',
          GROUPS_SHUT_AT_FIRST,
          SKY_ROW_KEYS
        ),
    act7: savedRaw.act7 !== false,
    job: cleanJob(savedRaw.job),
    done: savedRaw.done && typeof savedRaw.done == 'object' ? savedRaw.done : {},
    undo: null,
    air: savedRaw.air || {},
    gnd: savedRaw.gnd || {},
    lake: savedRaw.lake && typeof savedRaw.lake == 'object' ? savedRaw.lake : {},
    // tides and surf kept for each coast place, and "not on a coast" for the others
    coast: savedRaw.coast && typeof savedRaw.coast == 'object' ? savedRaw.coast : {},
    obs: savedRaw.obs || {},
    past: savedRaw.past || {},
    met: savedRaw.met || {},
    stn: savedRaw.stn || {},
    norm: savedRaw.norm || {},
    spc: savedRaw.spc || {},
    week2: savedRaw.week2 && typeof savedRaw.week2 == 'object' ? savedRaw.week2 : {},
    warn: {
      ice: !savedRaw.warn || savedRaw.warn.ice !== false,
      air: !savedRaw.warn || savedRaw.warn.air !== false,
      lake: !savedRaw.warn || savedRaw.warn.lake !== false,
      water: !savedRaw.warn || savedRaw.warn.water !== false,
      coast: !savedRaw.warn || savedRaw.warn.coast !== false,
      hot: !savedRaw.warn || savedRaw.warn.hot !== false,
      dry: !savedRaw.warn || savedRaw.warn.dry !== false
    },
    rv: 'radar',
    wide: false,
    wday: 0,
    wl: 'fronts',
    // the 7 days tab shows 7 days by time of day, or 14 plain days. It opens on 7 every time
    span: 7
  };
state.off = knownPartKeys(savedRaw.off);
state.myOff = knownPartKeys(savedRaw.myOff);
if (Array.isArray(savedRaw.ord)) {
  const mv = (old, now) => {
    const L = savedRaw.ord.filter(x => old.includes(x)),
      i = savedRaw.ord.indexOf(L[0]);
    if (
      L.join() == old.filter(x => L.includes(x)).join() &&
      savedRaw.ord.slice(i, i + L.length).join() == L.join()
    )
      savedRaw.ord = [
        ...savedRaw.ord.slice(0, i),
        ...now.filter(x => L.includes(x)),
        ...savedRaw.ord.slice(i + L.length)
      ];
  }; // parts left in their old order move to the new one
  if (!(savedRaw.fk > 2)) mv(['air', 'uv', 'amt', 'pop', 'temp', 'wind', 'press'], CHART_KEYS);
  if (!(savedRaw.fk > 3))
    mv(['moon', 'orbit', 'clouds', 'cal', 'sky'], ['clouds', 'moon', 'orbit', 'cal', 'sky']);
  // My page follows the order of the tabs: the 7 days, then the radar. It used to start the other way round
  if (!(savedRaw.fk > 5)) mv(['radar', 'seven', 'heat'], ['seven', 'heat', 'radar']);
}
state.ord = Array.isArray(savedRaw.ord)
  ? [...new Set(savedRaw.ord.filter(x => ALL_PART_KEYS.includes(x)))]
  : [];
ALL_PART_KEYS.forEach((x, i) => {
  if (!state.ord.includes(x)) state.ord.splice(i ? state.ord.indexOf(ALL_PART_KEYS[i - 1]) + 1 : 0, 0, x);
});
// a part that is new since you last looked goes after the one it follows here
state.noTab = Array.isArray(savedRaw.noTab) ? [0, 1, 2, 3, 4, 5].filter(i => savedRaw.noTab.includes(i)) : [];
if (state.noTab.length > 5) state.noTab = [];
if (state.bands) TEMP_BANDS = state.bands;
if (state.wb) WIND_STARTS = state.wb;
if (state.sb) CLOUD_STARTS = state.sb;
SHOW_CELSIUS = state.c;
FOLDS_SHUT = state.shut;
if (state.at >= state.places.length) state.at = 0;
const placeNow = () => state.places[state.at],
  placeKey = place => place.lat + ',' + place.lon,
  saveState = () =>
    deviceStore.set({
      places: state.places,
      at: state.at,
      data: state.data,
      full: state.full,
      xl: state.xl,
      face: state.face,
      cl: state.cl,
      al: state.al,
      look: state.look,
      amt: state.amt,
      bands: state.bands,
      wb: state.wb,
      sb: state.sb,
      home: state.home,
      first: state.first,
      ed: state.ed,
      c: state.c,
      off: state.off,
      myOff: state.myOff,
      ord: state.ord,
      noTab: state.noTab,
      act: state.act,
      shut: state.shut,
      act7: state.act7,
      own: state.own,
      job: state.job,
      done: state.done,
      air: state.air,
      gnd: state.gnd,
      lake: state.lake,
      coast: state.coast,
      obs: state.obs,
      past: state.past,
      met: state.met,
      stn: state.stn,
      norm: state.norm,
      spc: state.spc,
      week2: state.week2,
      grid: state.grid,
      warn: state.warn,
      fk: 7
    });
const nowMs = () => (PREVIEW_SNAPSHOT ? PREVIEW_SNAPSHOT.now : Date.now());
const pastNow = () => (PREVIEW_SNAPSHOT ? null : state.past[placeKey(placeNow())]);
const airForPlace = () => {
    const a = state.air[placeKey(placeNow())];
    return a && a.v && nowMs() - a.at < 24 * 36e5 ? a : null;
  },
  // the lake ice estimate is wanted when its switch is on, or when an activity that is switched on needs the ice
  lakeIceShown = () => state.warn.lake,
  lakeIceWanted = () => state.warn.lake || activitiesShown(state.act).some(a => a.ice != null),
  // on the water is worked out when its switch is on, or when an activity that is switched on goes by it
  onWaterWanted = () => state.warn.water || activitiesShown(state.act).some(a => a.water),
  // tides and surf are asked for when their switch is on, or when an activity that is switched on goes by them
  coastWanted = () => state.warn.coast || activitiesShown(state.act).some(a => a.coast),
  // the past days are asked for by the lake ice estimate, on the water and dry ground
  pastDaysWanted = () => lakeIceWanted() || onWaterWanted() || state.warn.dry,
  groundForPlace = () => {
    const g = state.gnd[placeKey(placeNow())];
    return g && (g.v || g.s) && nowMs() - g.at < 36 * 36e5 ? g : null;
  };
const alertsNow = () => {
    const a = placeNow() && state.al[placeKey(placeNow())],
      L = a ? a.L.filter(x => !x.off || x.off > nowMs()) : [],
      w =
        shownModel &&
        state.warn.air &&
        !L.some(x => /air quality|smoke/i.test(x.event)) &&
        airAlert(shownModel),
      z =
        shownModel &&
        state.warn.ice &&
        !L.some(x => /freezing (rain|drizzle)|ice storm/i.test(x.event)) &&
        iceAlert(shownModel);
    return L.concat(z || [], w || []);
  },
  alertsAreOld = () => {
    const a = state.al[placeKey(placeNow())];
    return !a || !(nowMs() - a.at <= 15 * 6e4);
  },
  alertsUnsure = () => {
    const k = placeNow() && placeKey(placeNow());
    return !!k && alertsAreOld() && !!((state.al[k] || {}).err || alLate == k);
  };
let shownModel = null;
// what the other services gave, as long as it is fresh enough to stand for now
function sideDataFor(place) {
  const key = placeKey(place),
    ms = nowMs(),
    ok = (o, h) => {
      const a = o[key];
      return !PREVIEW_SNAPSHOT && a && ms - (a.at || 0) < h * 36e5 ? a : null;
    },
    s = ok(state.stn, 2),
    c = ok(state.spc, 6),
    a = airForPlace();
  shownModel.ms = ms;
  shownModel.met = ok(state.met, 12);
  shownModel.stn = s && s.v && ms - s.v.ms < 3 * 36e5 ? s.v : null;
  shownModel.norm = !PREVIEW_SNAPSHOT && state.norm[key] ? state.norm[key].v : null;
  shownModel.spc = c && c.v;
  shownModel.secondWeek = secondWeekDays(ok(state.week2, SECOND_WEEK_KEPT_HOURS), shownModel.nd);
  shownModel.uv = a && a.uv && a.uv.length ? { t: a.t, v: a.uv } : null;
  shownModel.metErr = !shownModel.met && !!(state.met[key] || {}).err;
  shownModel.stnErr = !shownModel.stn && !!(state.stn[key] || {}).err;
  shownModel.smoke = ((state.al[key] || {}).L || []).some(
    x => /air quality|smoke|dust|fire weather/i.test(x.event) && (!x.off || x.off > ms)
  );
}
