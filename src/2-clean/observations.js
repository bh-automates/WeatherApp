// ---- the nearest airport station's last seven hours: pressure, cloud heights, visibility, dew point ----
const cloudLayersOf = o => {
  const L = (o.cloudLayers || []).filter(c => c.amount),
    R = o.rawMessage || '';
  if (L.length)
    return L.filter(c => /FEW|SCT|BKN|OVC|VV/.test(c.amount) && c.base && c.base.value != null).map(c => ({
      a: c.amount,
      f: Math.round((c.base.value * 3.28084) / 100) * 100
    }));
  const m = [...R.replace(/ RMK.*/, '').matchAll(/\b(FEW|SCT|BKN|OVC|VV)(\d{3})/g)].map(x => ({
    a: x[1],
    f: +x[2] * 100
  }));
  return m.length ? m : /\b(CLR|SKC)\b/.test(R) ? [] : null;
};
// the newest usable airport reading for each station, out of Iowa State's list of current readings
function cleanMesonetReadings(D, use, now) {
  const L = [];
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
  return L;
}
// a station's newest usable reading from weather.gov: temperature, dew point and when
function cleanStationReadings(answer, now) {
  return answer.features
    .map(f => f.properties)
    .map(o => ({
      t: o.temperature || {},
      dw: (o.dewpoint || {}).value ?? null,
      ms: Date.parse(o.timestamp)
    }))
    .filter(o => o.t.value != null && !/^[XQ]$/.test(o.t.qualityControl) && readingUsable(o.ms, now))
    .sort((a, b) => b.ms - a.ms)[0];
}
// what a station measured earlier today: the time and the temperature of each reading, oldest first
const cleanEarlierReadings = answer =>
  (answer.data || [])
    .filter(o => o.tmpf != null)
    .map(o => [Date.parse(o.utc_valid), o.tmpf])
    .filter(o => o[0] > 0)
    .sort((a, b) => a[0] - b[0]);
// one station's report as the app uses it: pressure over the last hours, cloud layers, the raw report, visibility, dew
// point and humidity. Nothing when its pressure readings are too few or too old
function cleanStationReport(answer, ms) {
  const O = answer.features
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
  if (P.length < 2 || ms - P[P.length - 1][0] > 9e6) return null;
  const c = O.find(o => ms - o.ms < 9e6 && cloudLayersOf(o)),
    raw = O.find(o => o.rawMessage && ms - o.ms < 6e6);
  return {
    ms: O[0].ms,
    p: P,
    cl: c ? cloudLayersOf(c) : null,
    cms: c ? c.ms : 0,
    raw: raw ? raw.rawMessage.replace(/ RMK.*/, '') : '',
    vis: first('visibility'),
    dew: first('dewpoint'),
    hum: first('relativeHumidity')
  };
}
