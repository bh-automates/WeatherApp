const LATE_AFTER_MS = 6e3;
// after this long without an answer, the page says it is still waiting
async function refresh() {
  if (state.busy || PREVIEW_SNAPSHOT || !placeNow()) return;
  state.busy = true;
  state.late = false;
  const place = placeNow(),
    slow = setTimeout(() => {
      state.late = true;
      draw();
    }, LATE_AFTER_MS);
  draw();
  if (place.me) await followLocation(place);
  fetchAlerts();
  checkSides();
  if (wantsRadar()) loadRadar();
  try {
    state.data[placeKey(place)] = await fetchForecast(place);
    state.err = false;
    forecastFailure.n = 0;
    if (!place.name) place.name = state.data[placeKey(place)].city;
    const ids = state.places.map(placeKey);
    for (const k in state.data) if (!ids.includes(k)) delete state.data[k];
    for (const k in state.al) if (!ids.includes(k)) delete state.al[k];
    for (const o of [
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
      for (const k in o) if (!ids.includes(k)) delete o[k];
    saveState();
    checkSides();
  } catch (e) {
    state.err = e && e.stop ? 'far' : true;
    forecastFailure.n = forecastFailure.k == placeKey(place) ? forecastFailure.n + 1 : 1;
    forecastFailure.k = placeKey(place);
    forecastFailure.at = nowMs();
    console.warn('forecast:', e && e.message);
  }
  clearTimeout(slow);
  state.busy = state.late = false;
  draw();
  if (place !== placeNow()) refresh();
}
// ---- warnings are asked for on their own, every few minutes, so a failed forecast can't hide them ----
let asking = '',
  alLate = '';
// ---- air quality and snow on the ground, each asked for on its own: the air every hour, the snow every six
// and only when it could matter for skiing ----
const asked = {};
async function refreshSide(o, place, age, f) {
  const key = placeKey(place),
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
                  : o == state.week2
                    ? 'w'
                    : o == state.past
                      ? 'p'
                      : o == state.lake
                        ? 'l'
                        : o == state.coast
                          ? 'k'
                          : 'o') + key,
    c = o[key];
  if (asked[n] || (c && nowMs() - Math.max(c.at || 0, c.err || 0) < (c.err > (c.at || 0) ? 5 * 6e4 : age)))
    return;
  asked[n] = 1;
  try {
    o[key] = { ...(await f(place, nowMs())), at: nowMs() };
  } catch (e) {
    o[key] = { ...c, err: nowMs() };
    console.warn('extra data:', e && e.message);
  }
  delete asked[n];
  if (state.places.some(x => placeKey(x) == key)) saveState();
  else delete o[key];
  draw();
  const e = document.getElementById('sn');
  if (e && shownModel) e.textContent = snowSay(shownModel.gnd, nowMs(), activityRules(state.act, 'ski').back);
}
const skiable = place => {
  const d = state.data[placeKey(place)];
  return activitiesShown(state.act).some(a => a.snow != null) && !!d && d.hours.some(x => x.t <= 45);
};
// a thaw and a freeze close together: worth knowing whether there is snow on the ground
const thaws = place => {
  const d =
      shownModel && shownModel.src.lat == place.lat && shownModel.src.lon == place.lon
        ? shownModel.src
        : state.data[placeKey(place)],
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
  const place = placeNow();
  if (!place || PREVIEW_SNAPSHOT) return;
  const k0 = placeKey(place),
    D0 = state.data[k0];
  if (anyPartOn('baro', 'press', 'nums', 'clouds')) {
    refreshSide(state.met, place, 36e5, fetchPressureAndCloud);
    refreshSide(state.stn, place, 15 * 6e4, fetchStationReport);
  }
  if (D0 && anyPartOn('norm')) {
    const v = (state.norm[k0] || {}).v;
    refreshSide(state.norm, place, v && v.d == inTimeZone(D0.tz)(nowMs()).d ? 864e5 : 0, fetchNormals);
  }
  if (anyPartOn('nums') && radarCovers(place)) refreshSide(state.spc, place, 36e5, fetchStormOutlook);
  // days 8 to 14 are asked for once the forecast has come, because it gives the place's time zone
  if (D0 && anyPartOn('seven')) refreshSide(state.week2, place, SECOND_WEEK_ASK_AGAIN_MS, fetchSecondWeek);
  refreshSide(state.air, place, 36e5, fetchAir);
  if (state.data[placeKey(place)]) {
    refreshSide(state.obs, place, 4.5 * 6e4, fetchReadingsNow);
    if (((state.obs[k0] || {}).L || []).length)
      refreshSide(
        state.past,
        place,
        (state.past[k0] || {}).d == inTimeZone(D0.tz)(nowMs()).d ? 20 * 6e4 : 0,
        fetchReadingsEarlier
      );
  }
  if (skiable(place) || thaws(place)) refreshSide(state.gnd, place, 6 * 36e5, fetchSnow);
  // the past days, twice a day: for the lake ice estimate while the forecast has a freezing hour in it, and
  // for on the water and dry ground all year. Days kept from before rain was asked for are asked for again
  // tides and surf every three hours for a coast place. A place with no sea near it is asked about once a week
  if (coastWanted())
    refreshSide(
      state.coast,
      place,
      (state.coast[placeKey(place)] || {}).none ? 7 * 864e5 : 3 * 36e5,
      fetchCoast
    );
  const kept = state.lake[placeKey(place)],
    noRain = !!(kept && kept.days && kept.days.length && kept.days[0].et0 === undefined);
  if ((lakeIceWanted() && D0 && D0.hours.some(x => x.t <= 32)) || onWaterWanted() || state.warn.dry)
    refreshSide(state.lake, place, noRain ? 0 : 12 * 36e5, fetchLakeDays);
}
