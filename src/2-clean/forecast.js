// ---- weather.gov: turn a grid forecast into one record per hour, in the place's own time ----
const timeSpanOf = v => {
  const [s, d] = v.split('/'),
    m = d.match(/P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?/);
  return [Date.parse(s), ((+m[1] || 0) * 24 + (+m[2] || 0) + (+m[3] || 0) / 60) * 36e5];
};
function inTimeZone(tz) {
  const f = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
  return ms => {
    const p = {};
    f.formatToParts(ms).forEach(x => (p[x.type] = x.value));
    return { d: `${p.year}-${p.month}-${p.day}`, h: +p.hour % 24, m: +p.minute };
  };
}
function hoursFrom(grid, tz) {
  const P = grid.properties,
    z = inTimeZone(tz),
    map = new Map();
  const put = (key, name, fn) => {
    for (const x of (P[key] && P[key].values) || []) {
      if (x.value == null) continue;
      const [s, n] = timeSpanOf(x.validTime),
        v = fn(x.value, P[key].uom || '');
      if (v == null) continue;
      for (let t = Math.ceil(s / 36e5) * 36e5; t < s + n; t += 36e5) {
        if (!map.has(t)) map.set(t, { ms: t });
        map.get(t)[name] = v;
      }
    }
  };
  const deg = (v, u) => Math.round(/degF/.test(u) ? v : v * 1.8 + 32),
    mphx = (v, u) => (/km_h/.test(u) ? v / 1.609344 : /m_s/.test(u) ? v * 2.23694 : v),
    mph = (v, u) => Math.round(mphx(v, u));
  put('temperature', 't', deg);
  put('dewpoint', 'dew', deg);
  put('apparentTemperature', 'feels', deg);
  put('skyCover', 'sky', v => v);
  put('relativeHumidity', 'hum', v => v);
  put('probabilityOfPrecipitation', 'pop', v => Math.round(v));
  put('windSpeed', 'wind', mph);
  put('windSpeed', 'wx', (v, u) => +mphx(v, u).toFixed(2));
  put('windGust', 'gust', mph);
  put('windDirection', 'dir', v => COMPASS_POINTS[Math.round(v / 22.5) % 16]);
  put('weather', 'kind', a => {
    const w = a.map(x => x.weather || '').join(' ');
    return /thunder/.test(w)
      ? 'storms'
      : /freezing_rain|freezing_drizzle/.test(w)
        ? 'freezing rain'
        : /sleet|ice_pellets/.test(w)
          ? 'sleet'
          : /snow/.test(w) && /rain|drizzle/.test(w)
            ? 'rain or snow'
            : /snow/.test(w)
              ? 'snow'
              : /rain|drizzle/.test(w)
                ? 'rain'
                : null;
  });
  // rain and snow come as amounts over a block of hours, usually six: each hour gets its even share, and
  // remembers which block it is from
  const blocks = (sn, k, b) => {
    for (const x of (sn && sn.values) || []) {
      if (x.value == null) continue;
      const [s, n] = timeSpanOf(x.validTime),
        hrs = Math.max(Math.round(n / 36e5), 1),
        inch = /:m$/.test(sn.uom || '')
          ? x.value / 0.0254
          : /in/.test(sn.uom || '')
            ? x.value
            : x.value / 25.4;
      for (let t = Math.ceil(s / 36e5) * 36e5; t < s + n; t += 36e5) {
        if (!map.has(t)) map.set(t, { ms: t });
        const o = map.get(t);
        o[k] = +(inch / hrs).toFixed(4);
        o[b] = s;
      }
    }
  };
  blocks(P.snowfallAmount, 'snow', 'sb');
  blocks(P.quantitativePrecipitation, 'qp', 'rb');
  // weather.gov's water amount counts melted snow too, so the rain is what is left once the snow is taken out
  // (about ten inches of snow to one of water)
  const rain = x =>
    x.qp == null
      ? null
      : x.kind == 'snow' || (!x.kind && x.t <= 33)
        ? 0
        : +Math.max(0, x.qp - (x.snow || 0) / 10).toFixed(4);
  return [...map.values()]
    .filter(x => x.t != null)
    .sort((a, b) => a.ms - b.ms)
    .map(x => {
      const q = z(x.ms);
      return {
        ms: x.ms,
        d: q.d,
        h: q.h,
        t: x.t,
        dew: x.dew ?? null,
        feels: x.feels ?? null,
        hum: x.hum ?? null,
        sky: x.sky ?? null,
        pop: x.pop ?? null,
        wind: x.wind ?? null,
        wx: x.wx ?? null,
        gust: x.gust ?? null,
        dir: x.dir || null,
        snow: x.snow ?? null,
        sb: x.sb ?? null,
        rain: rain(x),
        rb: x.rb ?? null,
        kind: x.kind || null
      };
    });
}
// ---- a forecast kept on this device is checked before it is used. One the app can't read is left out, and
// asked for again ----
function cleanData(o) {
  const r = {};
  if (!o || typeof o != 'object') return r;
  for (const k in o) {
    const d = o[k];
    try {
      if (!d || !Array.isArray(d.hours) || !(d.at > 0) || typeof d.tz != 'string') continue;
      inTimeZone(d.tz)(0);
      const hours = d.hours.filter(
        x => x && x.ms > 0 && typeof x.t == 'number' && typeof x.d == 'string' && x.h >= 0
      );
      if (hours.length) r[k] = { ...d, hours: hours };
    } catch {}
  }
  return r;
}
