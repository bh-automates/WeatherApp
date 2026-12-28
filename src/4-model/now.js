const readingUsable = (ms, now) => now - ms <= OLDEST_READING_MS && now - ms > -6e5;
// the forecast at any minute, straight from hour to hour. Hours that came with an older forecast are moved to
// join the new one, so a new forecast is never taken for a change in the weather
function tempLine(src, key = 't') {
  const hours =
      key == 't' ? src.hours : src.hours.filter(x => x[key] != null).map(x => ({ ms: x.ms, t: x[key] })),
    n = src.f0 ? hours.findIndex(x => x.ms >= src.f0) : 0,
    d = i =>
      hours[i] && hours[i + 1] && hours[i + 1].ms - hours[i].ms == 36e5 ? hours[i + 1].t - hours[i].t : null;
  let P = hours.map(x => [x.ms, x.t]);
  if (n > 0) {
    const s = [d(n), n > 1 ? d(n - 2) : null].filter(x => x != null),
      off = hours[n].t - (s.length ? s.reduce((a, b) => a + b, 0) / s.length : 0) - hours[n - 1].t;
    P = P.map((p, i) => (i < n ? [p[0], p[1] + off] : p));
  }
  return ms => {
    const i = P.findIndex(p => p[0] > ms);
    if (i < 0 || !P.length) return null;
    if (i == 0)
      return ms < P[0][0] - 2 * 36e5 || P.length < 2
        ? null
        : P[0][1] - ((P[1][1] - P[0][1]) * (P[0][0] - ms)) / 36e5;
    const a = P[i - 1],
      b = P[i];
    return b[0] - a[0] > 2 * 36e5 ? null : a[1] + ((b[1] - a[1]) * (ms - a[0])) / (b[0] - a[0]);
  };
}
function temperatureNow(src, L, ms) {
  const f = tempLine(src),
    n = f(ms);
  if (n == null) return null;
  let X = L.filter(x => readingUsable(x.ms, ms))
    .map(x => ({ ...x, r: x.t - (f(x.ms) ?? n) }))
    .filter(x => Math.abs(x.r) <= 25)
    .sort((a, b) => a.mi - b.mi); // 25 degrees off the forecast is more likely a broken thermometer
  // a reading 12 degrees away from what the others say is left out; with only two, the one farther from the
  // forecast goes
  if (X.length > 2) {
    const s = X.map(x => x.r).sort((a, b) => a - b),
      m = (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2;
    X = X.filter(x => Math.abs(x.r - m) <= 12);
  } else if (X.length == 2 && Math.abs(X[0].r - X[1].r) > 12)
    X = [Math.abs(X[0].r) <= Math.abs(X[1].r) ? X[0] : X[1]];
  if (!X.length) return null;
  // the dew point's gap, from the same stations. Left out where a station gives none, or one that is above
  // its temperature or 25 degrees off
  const wt = x => Math.exp(-((x.mi / 8) ** 2)) * Math.exp(-Math.max(0, ms - x.ms) / 48e5),
    fd = tempLine(src, 'dew'),
    D = X.filter(x => x.dw != null && x.dw <= x.t + 1)
      .map(x => [x.dw - (fd(x.ms) ?? NaN), wt(x)])
      .filter(x => Math.abs(x[0]) <= 25),
    dgap = D.length ? D.reduce((s, x) => s + x[0] * x[1], 0) / (0.02 + D.reduce((s, x) => s + x[1], 0)) : 0;
  const a = X[0],
    last = { t: Math.round(a.t), ms: a.ms, mi: a.mi };
  if (a.mi <= NEAR_STATION_MILES && ms - a.ms <= FRESH_READING_MS) return { ...last, last, gap: a.r, dgap };
  let w = 0.02,
    s = 0;
  const C = [];
  for (const x of X) {
    const k = wt(x);
    w += k;
    s += k * x.r;
    if (k >= 0.01 || x == a) C.push(x);
  } // .02: with only far or old readings, the forecast has its say. C: the ones that count for something
  return {
    t: Math.round(n + s / w),
    est: 1,
    ms,
    mi: a.mi,
    n: C.length,
    far: C[C.length - 1].mi,
    last,
    gap: s / w,
    dgap
  };
}
const readingsNow = () => {
  const key = placeKey(placeNow()),
    o = !PREVIEW_SNAPSHOT && state.obs[key],
    d = state.data[key];
  return o && o.L && d ? temperatureNow(d, o.L, nowMs()) : null;
};
const distanceText = mi =>
  mi < 0.75 ? 'less than a mile' : Math.round(mi) == 1 ? '1 mile' : Math.round(mi) + ' miles';
const gapKeptAt = h => {
  h = Math.max(0, h);
  const i = Math.floor(h),
    a = GAP_KEPT_BY_HOUR[i] ?? 0;
  return a + ((GAP_KEPT_BY_HOUR[i + 1] ?? 0) - a) * (h - i);
};
// how far to move an hour that is h hours away. The part of a gap past 8 degrees is mostly a change that came
// early or late, and is gone in 3 hours
const moveBy = (g, h) =>
  Math.sign(g) *
  (Math.min(Math.abs(g), 8) * gapKeptAt(h) +
    Math.max(0, Math.abs(g) - 8) * Math.max(0, 1 - Math.max(0, h) / 3));
// readings far off the forecast, or far off both of their neighbors, are left out
const soundPast = (L, f) =>
  L.filter(([ms, t], i) => {
    const g = f(ms),
      a = L[i - 1],
      b = L[i + 1];
    return (
      (g == null || Math.abs(t - g) <= 25) &&
      !(a && b && Math.abs(t - a[1]) > 12 && Math.abs(t - b[1]) > 12 && t > a[1] == t > b[1])
    );
  });
const lineAt = (L, ms) => {
  const i = L.findIndex(o => o[0] >= ms);
  if (i < 0) {
    const l = L[L.length - 1];
    return l && ms - l[0] <= 18e5 ? l[1] : null;
  }
  const b = L[i],
    a = L[i - 1];
  if (!a || b[0] == ms) return b[0] - ms <= 18e5 ? b[1] : null;
  return b[0] - a[0] > 9e6 ? null : a[1] + ((b[1] - a[1]) * (ms - a[0])) / (b[0] - a[0]);
};
// a copy of the forecast with this hour, the hours ahead and today's earlier hours corrected. weather.gov's
// own numbers stay as they came in src. gov: its number, on the hours that were changed
function adjusted(src, obs, past, ms) {
  const f = tempLine(src),
    nd = inTimeZone(src.tz)(ms).d,
    L =
      past && past.d == nd
        ? soundPast(
            past.L.filter(o => o[0] <= ms),
            f
          )
        : [],
    g = obs ? obs.gap : 0,
    dg = (obs && obs.dgap) || 0;
  if (!L.length && !g && !dg) return src;
  let to = 0;
  const hours = src.hours.map(x => {
    const h = (x.ms - ms) / 36e5;
    let t = x.t,
      dew = x.dew;
    if (h > -1) {
      t = Math.round(x.t + moveBy(g, h));
      if (dew != null) dew = Math.round(dew + moveBy(dg, h));
      if (t != x.t && h > 0) to = x.ms + 36e5;
    } else if (x.d == nd) {
      const r = lineAt(L, x.ms);
      if (r != null) t = Math.round(r);
    }
    if (dew != null) dew = Math.min(dew, t);
    if (t == x.t && dew == x.dew) return x;
    return {
      ...x,
      t,
      ...(t == x.t ? {} : { was: x.t }),
      dew,
      hum: dew == null ? x.hum : humidityFrom(dew, t)
    };
  });
  const T = L.map(o => Math.round(o[1])).concat(obs ? obs.t : []);
  // the hours of today from before the forecast began, as measured
  const early = [];
  for (let q = src.hours[0].ms - 36e5; inTimeZone(src.tz)(q).d == nd; q -= 36e5) {
    const r = lineAt(L, q);
    if (r != null) early.push([inTimeZone(src.tz)(q).h, Math.round(r)]);
  }
  return {
    ...src,
    hours,
    early,
    adj: to ? { gap: g, to } : null,
    seen: T.length ? { hi: Math.max(...T), lo: Math.min(...T) } : null
  };
}
// a gap in the degrees on show, and which way it goes
const gapText = g => {
  const n = Math.abs(Math.round(SHOW_CELSIUS ? g / 1.8 : g));
  return `${n}° ${g > 0 ? 'warmer' : 'colder'}`;
};
const hourSay = (model, ms) => {
  const q = inTimeZone(model.src.tz)(ms);
  return hourLabel(q.h) + (q.d == model.nd ? '' : ' tomorrow');
};
// one line under the top sentence, once the correction is big enough to notice
const adjNote = model => {
  const a = model.src.adj;
  return a && Math.abs(a.gap) >= 1.5
    ? `<small class="adj">It’s ${gapText(a.gap)} than forecast, so the hours until ${hourSay(model, a.to)} are adjusted.</small>`
    : '';
};
// ---- what is normal for the date, and the records, from the closest station with at least 50 years behind
// it at about the same height ----
const stnName = n =>
  n
    .toLowerCase()
    .replace(/\b(intl|international|regional|rgnl|muni|municipal)\b ?/g, '')
    .replace(/\b(ap|arpt)\b.*/, 'airport')
    .replace(/\bafb\b/, 'air base')
    .replace(/\s+\d.*$/, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b[a-z]/g, c => c.toUpperCase())
    .replace(/Airport|Air Base/, x => x.toLowerCase());
