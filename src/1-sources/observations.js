// minutes: shown as measured, and still of use. Miles: near enough to show as it is, and near enough to help
const stationId = s => (/^K.{3}$/.test(s) ? s.slice(1) : s);
// Iowa State leaves off the K of the lower 48
async function fetchReadingsNow(p) {
  const k = placeKey(p),
    o = state.obs[k] || {},
    el = (state.data[k] || {}).el,
    near =
      o.near ||
      (await stationsNear(p))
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
    for (const s of use) {
      const x = D.filter(
        d =>
          d.station == stationId(s.id) &&
          /ASOS|AWOS/.test(d.network) &&
          d.tmpf != null &&
          readingUsable(Date.parse(d.utc_valid), now)
      ).sort((a, b) => Date.parse(b.utc_valid) - Date.parse(a.utc_valid))[0];
      if (x)
        L.push({
          id: s.id,
          mi: s.mi,
          t: x.tmpf,
          dw: x.dwpf ?? null,
          ms: Date.parse(x.utc_valid),
          net: x.network
        });
    }
  } catch {
    bad = 1;
  }
  if (!L.length) {
    let no = 0;
    const Q = use.slice(0, 4);
    await Promise.all(
      Q.map(async s => {
        try {
          const O = (
            await getJson(
              `https://api.weather.gov/stations/${s.id}/observations?start=${new Date(now - OLDEST_READING_MS).toISOString().slice(0, 19)}Z`,
              8e3,
              2
            )
          ).features
            .map(f => f.properties)
            .map(o => ({
              t: o.temperature || {},
              dw: (o.dewpoint || {}).value ?? null,
              ms: Date.parse(o.timestamp)
            }))
            .filter(o => o.t.value != null && !/^[XQ]$/.test(o.t.qualityControl) && readingUsable(o.ms, now))
            .sort((a, b) => b.ms - a.ms)[0];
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
async function fetchReadingsEarlier(p) {
  const k = placeKey(p),
    D = state.data[k],
    s = ((state.obs[k] || {}).L || [])
      .filter(x => x.net && x.mi <= NEAR_STATION_MILES)
      .sort((a, b) => a.mi - b.mi)[0],
    d = inTimeZone(D.tz)(nowMs()).d;
  if (!s) return { d, L: [] };
  const O =
    (
      await getJson(
        `${IOWA_MESONET_URL}api/1/obhistory.json?station=${encodeURIComponent(stationId(s.id))}&network=${encodeURIComponent(s.net)}&date=${d}`,
        8e3,
        2
      )
    ).data || [];
  return {
    d,
    L: O.filter(o => o.tmpf != null)
      .map(o => [Date.parse(o.utc_valid), o.tmpf])
      .filter(o => o[0] > 0)
      .sort((a, b) => a[0] - b[0])
  };
}
async function fetchStationReport(p, ms) {
  const k = placeKey(p),
    st =
      (state.stn[k] || {}).st ||
      (await stationsNear(p))
        .map(s => ({ id: s.id, mi: s.mi }))
        .filter(s => s.mi <= 45 && /^[KP]/.test(s.id))
        .slice(0, 4);
  let bad = 0;
  for (const s of st) {
    try {
      const O = (
          await getJson(
            `https://api.weather.gov/stations/${s.id}/observations?start=${new Date(ms - 7 * 36e5).toISOString().slice(0, 19)}Z`,
            12e3,
            2
          )
        ).features
          .map(f => f.properties)
          .map(o => ({ ...o, ms: Date.parse(o.timestamp) }))
          .sort((a, b) => b.ms - a.ms),
        v = (o, f) => (o[f] && o[f].value != null ? o[f].value : null),
        first = f => {
          const o = O.find(o => v(o, f) != null);
          return o && ms - o.ms < 9e6 ? v(o, f) : null;
        };
      // pressure as at sea level where the station gives it, so it matches the map and the forecast.
      // Otherwise the altimeter setting, which is close
      const line = f =>
          O.filter(o => v(o, f) > 85e3)
            .map(o => [o.ms, +(v(o, f) / 100).toFixed(1)])
            .reverse(),
        A = line('seaLevelPressure'),
        B = line('barometricPressure'),
        P = A.length > 3 && ms - A[A.length - 1][0] < 8e6 ? A : B;
      if (P.length < 2 || ms - P[P.length - 1][0] > 9e6) continue;
      const c = O.find(o => ms - o.ms < 9e6 && cloudLayersOf(o)),
        raw = O.find(o => o.rawMessage && ms - o.ms < 6e6);
      return {
        st,
        v: {
          mi: s.mi,
          ms: O[0].ms,
          p: P,
          cl: c ? cloudLayersOf(c) : null,
          cms: c ? c.ms : 0,
          raw: raw ? raw.rawMessage.replace(/ RMK.*/, '') : '',
          vis: first('visibility'),
          dew: first('dewpoint'),
          hum: first('relativeHumidity')
        }
      };
    } catch (e) {
      if (!e.stop) bad++;
    }
  }
  if (bad) throw new Error('station');
  return { st, v: null };
}
