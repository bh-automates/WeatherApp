// minutes: shown as measured, and still of use. Miles: near enough to show as it is, and near enough to help
const stationId = s => (/^K.{3}$/.test(s) ? s.slice(1) : s);
// Iowa State leaves off the K of the lower 48
async function fetchReadingsNow(place) {
  const key = placeKey(place),
    o = state.obs[key] || {},
    el = (state.data[key] || {}).el,
    near =
      o.near ||
      (await stationsNear(place))
        .filter(s => s.mi <= STATION_REACH_MILES)
        .sort((a, b) => a.mi - b.mi)
        .slice(0, 8);
  const use = near.filter(s => el == null || s.el == null || Math.abs(el - s.el) <= 200),
    L = [],
    now = nowMs(); // 650 feet up or down is other weather
  let bad = 0;
  if (!use.length) return { near, L };
  // Iowa State passes the airports' reports on within minutes. weather.gov checks them first, which can take
  // most of an hour, so it is the second place to ask
  try {
    const D = (
      await getJson(
        IOWA_MESONET_URL +
          'api/1/currents.json?' +
          use.map(s => 'station=' + encodeURIComponent(stationId(s.id))).join('&'),
        8e3,
        1
      )
    ).data;
    L.push(...cleanMesonetReadings(D, use, now));
  } catch {
    bad = 1;
  }
  if (!L.length) {
    let no = 0;
    const Q = use.slice(0, 4);
    await Promise.all(
      Q.map(async s => {
        try {
          const O = cleanStationReadings(
            await getJson(
              `https://api.weather.gov/stations/${s.id}/observations?start=${new Date(now - OLDEST_READING_MS).toISOString().slice(0, 19)}Z`,
              8e3,
              2
            ),
            now
          );
          if (O)
            L.push({
              id: s.id,
              mi: s.mi,
              t: O.t.value * 1.8 + 32,
              dw: O.dw == null ? null : O.dw * 1.8 + 32,
              ms: O.ms
            });
        } catch (e) {
          if (!e.stop) no++;
        }
      })
    );
    if (!L.length && bad && no == Q.length) throw new Error('stations');
  }
  // a station that this answer skipped keeps the reading it had
  for (const x of o.L || [])
    if (!L.some(y => y.id == x.id) && readingUsable(x.ms, now) && use.some(s => s.id == x.id)) L.push(x);
  return { near, L };
}
// what the closest station has measured so far today, for the hours that are over
async function fetchReadingsEarlier(place) {
  const key = placeKey(place),
    D = state.data[key],
    s = ((state.obs[key] || {}).L || [])
      .filter(x => x.net && x.mi <= NEAR_STATION_MILES)
      .sort((a, b) => a.mi - b.mi)[0],
    d = inTimeZone(D.tz)(nowMs()).d;
  if (!s) return { d, L: [] };
  return {
    d,
    L: cleanEarlierReadings(
      await getJson(
        `${IOWA_MESONET_URL}api/1/obhistory.json?station=${encodeURIComponent(stationId(s.id))}&network=${encodeURIComponent(s.net)}&date=${d}`,
        8e3,
        2
      )
    )
  };
}
async function fetchStationReport(place, ms) {
  const key = placeKey(place),
    st =
      (state.stn[key] || {}).st ||
      (await stationsNear(place))
        .map(s => ({ id: s.id, mi: s.mi }))
        .filter(s => s.mi <= 45 && /^[KP]/.test(s.id))
        .slice(0, 4);
  let bad = 0;
  for (const s of st) {
    try {
      const v = cleanStationReport(
        await getJson(
          `https://api.weather.gov/stations/${s.id}/observations?start=${new Date(ms - 7 * 36e5).toISOString().slice(0, 19)}Z`,
          12e3,
          2
        ),
        ms
      );
      if (!v) continue;
      return { st, v: { mi: s.mi, ...v } };
    } catch (e) {
      if (!e.stop) bad++;
    }
  }
  if (bad) throw new Error('station');
  return { st, v: null };
}
