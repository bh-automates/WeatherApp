// the Weather Prediction Center's analysis, drawn by its forecasters every three hours and sent as text:
// pressures in millibars, places in tenths of a degree
const latLonFromCode = s =>
  s.length >= 6 ? [+s.slice(0, 3) / 10, -s.slice(3) / 10] : [+s.slice(0, 2), -s.slice(2)];
function readFrontsBulletin(t, issued) {
  const v = t.match(/VALID (\d\d)(\d\d)(\d\d)Z/);
  if (!v) return null;
  const y = new Date(issued).getUTCFullYear() - (v[1] == '12' && new Date(issued).getUTCMonth() == 0 ? 1 : 0),
    R = [];
  for (const l of t.slice(t.indexOf('VALID')).split(/\r?\n/)) {
    if (/^[A-Z]/.test(l)) R.push(l.trim());
    else if (/^\s*\d/.test(l) && R.length) R[R.length - 1] += ' ' + l.trim();
  }
  const hl = k => {
    const a = (R.find(x => x.startsWith(k)) || '').split(/\s+/).slice(1),
      o = [];
    for (let i = 0; i + 1 < a.length; i += 2)
      if (/^\d{3,4}$/.test(a[i]) && /^\d{4,7}$/.test(a[i + 1]))
        o.push({ p: +a[i], ll: latLonFromCode(a[i + 1]) });
    return o;
  };
  const o = {
    ms: Date.UTC(y, v[1] - 1, +v[2], +v[3]),
    H: hl('HIGHS'),
    L: hl('LOWS'),
    F: R.filter(x => /^(COLD|WARM|STNRY|OCFNT|TROF)/.test(x))
      .map(x => {
        const a = x.split(/\s+/);
        return {
          k: a[0],
          P: a
            .slice(1)
            .filter(s => /^\d{4,7}$/.test(s))
            .map(latLonFromCode)
        };
      })
      .filter(f => f.P.length > 1)
  };
  return o.H.length + o.L.length ? o : null;
}
// the next days, from the same office's national forecast chart. No pressures on these
const frontKind = s =>
  /cold/i.test(s)
    ? 'COLD'
    : /warm/i.test(s)
      ? 'WARM'
      : /station/i.test(s)
        ? 'STNRY'
        : /occl/i.test(s)
          ? 'OCFNT'
          : 'TROF';
// a day's forecast chart as the map uses it: the date, the part of the day, the highs, the lows and the fronts.
// a: the chart's highs and lows, f: its fronts
function cleanFrontsAhead(a, f) {
  const say = ((a.features[0] || f.features[0] || {}).properties || {}).popupconte || '',
    v = say.match(/Valid:\s*\w+\s*(.*?)\s*([A-Z][a-z]{2}) (\d+) (\d{4})/);
  if (!v) throw new Error('no chart');
  const m = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ').indexOf(v[2]) + 1,
    pt = w =>
      a.features
        .filter(x => x.geometry && new RegExp('^' + w).test(x.properties.feat))
        .map(x => ({ ll: [x.geometry.coordinates[1], x.geometry.coordinates[0]] }));
  return {
    d: `${v[4]}-${String(m).padStart(2, '0')}-${v[3].padStart(2, '0')}`,
    part: v[1].toLowerCase(),
    H: pt('High'),
    L: pt('Low'),
    F: f.features
      .filter(x => x.geometry)
      .flatMap(x =>
        (x.geometry.type == 'LineString' ? [x.geometry.coordinates] : x.geometry.coordinates).map(c => ({
          k: frontKind(x.properties.feat || x.properties.popupconte || ''),
          P: c.map(p => [p[1], p[0]])
        }))
      )
      .filter(f => f.P.length > 1)
  };
}
// the airports of the lower 48 that reported in the last two and a half hours: their wind, and their pressure as a grid
function cleanAirports(answer, now) {
  const L = answer.data
    .filter(
      s => s.lat > 22 && s.lat < 52 && s.lon > -127 && s.lon < -65 && now - Date.parse(s.utc_valid) < 9e6
    )
    .map(s => ({
      a: s.lat,
      o: s.lon,
      p: s.mslp > 940 && s.mslp < 1070 ? s.mslp : null,
      s: s.sknt == null ? null : s.sknt * 1.15078,
      d: s.drct
    }));
  if (L.length < 200) throw new Error('few stations');
  return {
    n: L.length,
    w: L.filter(s => s.s != null && s.d != null).map(s => ({ a: s.a, o: s.o, s: s.s, d: s.d })),
    g: pressureGridFrom(L.filter(s => s.p != null))
  };
}
// pressures at every whole degree, each the average of the stations around it, nearer ones counting more. A
// reading 5 millibars off its neighbors is left out
const PRESSURE_GRID_COLUMNS = 63,
  PRESSURE_GRID_ROWS = 31;
function pressureGridFrom(S) {
  const box = q => {
      const b = new Map();
      for (const s of q) {
        const k = Math.floor(s.a) + ',' + Math.floor(s.o);
        b.has(k) ? b.get(k).push(s) : b.set(k, [s]);
      }
      return b;
    },
    at = (b, a, o) => {
      let w = 0,
        v = 0,
        n = 0;
      const c = Math.cos(a * DEGREE),
        A = Math.floor(a),
        O = Math.floor(o);
      for (let i = -4; i <= 4; i++)
        for (let j = -6; j <= 6; j++) {
          const q = b.get(A + i + ',' + (O + j));
          if (q)
            for (const s of q) {
              const x = (s.o - o) * c,
                y = s.a - a,
                d = x * x + y * y;
              if (d < 20) {
                const g = Math.exp(-d / 3.2);
                w += g;
                v += g * s.p;
                if (d < 6) n++;
              }
            }
        }
      return n > 1 ? v / w : NaN;
    };
  let b = box(S);
  b = box(S.filter(s => Math.abs(at(b, s.a, s.o) - s.p) < 5));
  return Array.from({ length: PRESSURE_GRID_ROWS }, (_, j) =>
    Array.from({ length: PRESSURE_GRID_COLUMNS }, (_, i) => {
      const v = at(b, 22 + j, -127 + i);
      return isNaN(v) ? null : +v.toFixed(1);
    })
  );
}
