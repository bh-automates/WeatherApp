// ---- the wider view: air pressure, the weather map, gusts and direction, how today compares, more numbers,
// and clouds ----
// Everything here comes from other places than the forecast itself, each asked for on its own, so none of
// them can hold it up.
const pressureNumber = mb => (SHOW_CELSIUS ? String(Math.round(mb)) : (mb * 0.02953).toFixed(2)),
  pressureUnit = () => (SHOW_CELSIUS ? ' mb' : ' in'),
  pressureText = mb => pressureNumber(mb) + pressureUnit();
function modelValueAt(m, ms, f = 'p') {
  if (!m) return null;
  const x = (ms - m.t) / 36e5,
    H = m.h,
    i = H.findIndex(h => h >= x);
  if (i < 0 || x < -1) return null;
  if (i == 0 || H[i] == x) return m[f][i];
  const a = m[f][i - 1],
    b = m[f][i];
  return a == null || b == null || H[i] - H[i - 1] > 7
    ? null
    : a + ((b - a) * (x - H[i - 1])) / (H[i] - H[i - 1]);
}
// ---- pressure: the line as measured, the forecast from here on (moved up or down to meet the measurement),
// and which way it is going ----
function pressOf(model) {
  if (model.pz !== undefined) return model.pz;
  const ms = model.ms,
    P = model.stn ? model.stn.p : [],
    has = P.length > 1 && ms - P[P.length - 1][0] < 9e6,
    now = has ? P[P.length - 1] : [ms, modelValueAt(model.met, ms)];
  if (now[1] == null) return (model.pz = null);
  const f0 = modelValueAt(model.met, now[0]),
    off = has && f0 != null && Math.abs(now[1] - f0) <= 8 ? now[1] - f0 : 0,
    at = t => {
      const v = modelValueAt(model.met, t);
      return v == null ? null : v + off;
    },
    F = [];
  if (model.met)
    for (let t = Math.ceil((now[0] + 6e5) / 36e5) * 36e5; t <= now[0] + HOURS_AHEAD * 36e5; t += 36e5) {
      const v = at(t);
      if (v == null) break;
      F.push([t, v]);
    }
  const o = has
      ? P.reduce((a, b) => (Math.abs(b[0] - now[0] + 108e5) < Math.abs(a[0] - now[0] + 108e5) ? b : a))
      : null,
    span = o && now[0] - o[0],
    d3 = o && span > 54e5 ? ((now[1] - o[1]) * 108e5) / span : null,
    day1 = at(now[0] + 864e5),
    end = day1 == null ? null : day1 - now[1];
  const word =
    d3 == null
      ? ''
      : Math.abs(d3) < 0.7
        ? 'Steady'
        : (d3 > 0 ? 'Rising ' : 'Falling ') + (Math.abs(d3) >= 2 ? 'quickly' : 'slowly');
  return (model.pz = { P, F, now, has, d3, end, at, word });
}
const baroSay = z => {
  const up = 'Rising pressure usually means drier, calmer weather is on the way.',
    dn = 'Falling pressure often comes before wind, clouds, rain or snow.',
    flat = z.d3 != null && Math.abs(z.d3) < 0.7,
    d = z.d3 || 0,
    e = z.end;
  if (d >= 2 && e != null && e <= -2)
    return 'Climbing quickly now, but it turns back down by tomorrow, so any clearing may be short.';
  if (d <= -2 && e != null && e >= 2)
    return 'Dropping quickly now, then climbing by tomorrow. That often means a front is passing.';
  if (e != null && Math.abs(e) >= 2)
    return (
      (flat ? `Holding for now, then ${e > 0 ? 'climbing' : 'dropping'} by tomorrow. ` : '') +
      (e > 0 ? up : dn)
    );
  if (d >= 0.7) return up;
  if (d <= -0.7) return dn;
  return e == null
    ? 'It isn’t changing much right now.'
    : 'Little change is coming, so the weather should hold much as it is.';
};
