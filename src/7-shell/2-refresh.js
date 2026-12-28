const LATE_AFTER_MS = 6e3;
// after this long without an answer, the page says it is still waiting
async function refresh() {
  if (state.busy || PREVIEW_SNAPSHOT || !placeNow()) return;
  state.busy = true;
  state.late = false;
  const p = placeNow(),
    slow = setTimeout(() => {
      state.late = true;
      draw();
    }, LATE_AFTER_MS);
  draw();
  if (p.me) await followLocation(p);
  fetchAlerts();
  checkSides();
  if (wantsRadar()) loadRadar();
  try {
    state.data[placeKey(p)] = await fetchForecast(p);
    state.err = false;
    forecastFailure.n = 0;
    if (!p.name) p.name = state.data[placeKey(p)].city;
    const ids = state.places.map(placeKey);
    for (const k in state.data) if (!ids.includes(k)) delete state.data[k];
    for (const k in state.al) if (!ids.includes(k)) delete state.al[k];
    for (const o of [
      state.air,
      state.gnd,
      state.obs,
      state.past,
      state.met,
      state.stn,
      state.norm,
      state.spc,
      state.grid
    ])
      for (const k in o) if (!ids.includes(k)) delete o[k];
    saveState();
    checkSides();
  } catch (e) {
    state.err = e && e.stop ? 'far' : true;
    forecastFailure.n = forecastFailure.k == placeKey(p) ? forecastFailure.n + 1 : 1;
    forecastFailure.k = placeKey(p);
    forecastFailure.at = nowMs();
    console.warn('forecast:', e && e.message);
  }
  clearTimeout(slow);
  state.busy = state.late = false;
  draw();
  if (p !== placeNow()) refresh();
}
// ---- warnings are asked for on their own, every few minutes, so a failed forecast can't hide them ----
let asking = '',
  alLate = '';
// ---- air quality and snow on the ground, each asked for on its own: the air every hour, the snow every six
// and only when it could matter for skiing ----
const asked = {};
async function refreshSide(o, p, age, f) {
  const k = placeKey(p),
    n =
      (o == state.air
        ? 'a'
        : o == state.gnd
          ? 'g'
          : o == state.met
            ? 'm'
            : o == state.stn
              ? 's'
              : o == state.norm
                ? 'n'
                : o == state.spc
                  ? 'c'
                  : o == state.past
                    ? 'p'
                    : 'o') + k,
    c = o[k];
  if (asked[n] || (c && nowMs() - Math.max(c.at || 0, c.err || 0) < (c.err > (c.at || 0) ? 5 * 6e4 : age)))
    return;
  asked[n] = 1;
  try {
    o[k] = { ...(await f(p, nowMs())), at: nowMs() };
  } catch (e) {
    o[k] = { ...c, err: nowMs() };
    console.warn('extra data:', e && e.message);
  }
  delete asked[n];
  if (state.places.some(x => placeKey(x) == k)) saveState();
  else delete o[k];
  draw();
  const e = document.getElementById('sn');
  if (e && shownModel) e.textContent = snowSay(shownModel.gnd, nowMs(), activityRules(state.act, 'ski').back);
}
const skiable = p => {
  const d = state.data[placeKey(p)];
  return activitiesShown(state.act).some(a => a.snow != null) && !!d && d.hours.some(x => x.t <= 45);
};
// a thaw and a freeze close together: worth knowing whether there is snow on the ground
const thaws = p => {
  const d =
      shownModel && shownModel.src.lat == p.lat && shownModel.src.lon == p.lon
        ? shownModel.src
        : state.data[placeKey(p)],
    t = d
      ? d.hours
          .filter(x => x.ms > nowMs() - 9 * 36e5 && x.ms < nowMs() + ICE_HOURS_AHEAD * 36e5)
          .map(x => x.t)
      : [];
  return state.warn.ice && lowest(t) <= 32 && highest(t) >= 35;
};
const anyPartOn = (...K) => K.some(k => partOn(k) || partOnMyPage(k));
// is any of these parts switched on somewhere
function checkSides() {
  const p = placeNow();
  if (!p || PREVIEW_SNAPSHOT) return;
  const k0 = placeKey(p),
    D0 = state.data[k0];
  if (anyPartOn('baro', 'press', 'nums', 'clouds')) {
    refreshSide(state.met, p, 36e5, fetchPressureAndCloud);
    refreshSide(state.stn, p, 15 * 6e4, fetchStationReport);
  }
  if (D0 && anyPartOn('norm')) {
    const v = (state.norm[k0] || {}).v;
    refreshSide(state.norm, p, v && v.d == inTimeZone(D0.tz)(nowMs()).d ? 864e5 : 0, fetchNormals);
  }
  if (anyPartOn('nums') && radarCovers(p)) refreshSide(state.spc, p, 36e5, fetchStormOutlook);
  refreshSide(state.air, p, 36e5, fetchAir);
  if (state.data[placeKey(p)]) {
    refreshSide(state.obs, p, 4.5 * 6e4, fetchReadingsNow);
    if (((state.obs[k0] || {}).L || []).length)
      refreshSide(
        state.past,
        p,
        (state.past[k0] || {}).d == inTimeZone(D0.tz)(nowMs()).d ? 20 * 6e4 : 0,
        fetchReadingsEarlier
      );
  }
  if (skiable(p) || thaws(p)) refreshSide(state.gnd, p, 6 * 36e5, fetchSnow);
}
