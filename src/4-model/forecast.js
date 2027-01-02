const partsFor = d => {
  const e = AFTERNOON_END_BY_SEASON[Math.floor((d.slice(5, 7) % 12) / 3)],
    h = e - 12;
  return [
    ['Morning', '6am-12pm', 6, 12, 'high'],
    ['Afternoon', `12-${h}pm`, 12, e, 'high'],
    ['Evening', `${h}pm-12am`, e, 24, 'low'],
    ['Overnight', '12-6am', 0, 6, 'low']
  ];
};
// a value weather.gov left out stays null and shows as a dash, never as zero
const ignoringBlanks = f => a => {
    a = a.filter(x => x != null);
    return a.length ? f(a) : null;
  },
  average = ignoringBlanks(a => a.reduce((x, y) => x + y, 0) / a.length),
  highest = ignoringBlanks(a => Math.max(...a)),
  lowest = ignoringBlanks(a => Math.min(...a));
const valueText = (v, u = '') => (v == null ? '–' : v + u);
const hourLabel = (h, s) => (h % 12 || 12) + (s ? (h < 12 ? 'a' : 'p') : h < 12 ? ' AM' : ' PM');
const mostCommon = ignoringBlanks(a => {
  const c = {};
  a.forEach(x => (c[x] = (c[x] || 0) + 1));
  return Object.keys(c).sort((x, y) => c[y] - c[x])[0];
});
const shortDay = d => {
  const x = new Date(d + 'T12:00Z');
  return SHORT_DAY_NAMES[x.getUTCDay()] + ' ' + x.getUTCDate();
};
const capitalizeFirst = w => w[0].toUpperCase() + w.slice(1);
const nextDate = d => new Date(+new Date(d + 'T12:00Z') + 864e5).toISOString().slice(0, 10);
function sunTimes(date, lat, lon, off) {
  // sunrise and sunset in local decimal hours
  const r = Math.PI / 180,
    n = Math.floor((new Date(date + 'T12:00Z') - new Date(date.slice(0, 4) + '-01-01T00:00Z')) / 864e5) + 1;
  const g = ((2 * Math.PI) / 365) * (n - 1),
    eq =
      229.18 *
      (0.000075 +
        0.001868 * Math.cos(g) -
        0.032077 * Math.sin(g) -
        0.014615 * Math.cos(2 * g) -
        0.040849 * Math.sin(2 * g));
  const dec =
    0.006918 -
    0.399912 * Math.cos(g) +
    0.070257 * Math.sin(g) -
    0.006758 * Math.cos(2 * g) +
    0.000907 * Math.sin(2 * g);
  const ha =
    Math.acos(
      Math.cos(90.833 * r) / (Math.cos(lat * r) * Math.cos(dec)) - Math.tan(lat * r) * Math.tan(dec)
    ) / r;
  const noon = (720 - 4 * lon - eq) / 60 + off;
  return [noon - ha / 15, noon + ha / 15];
}
const clockText = x => {
  if (!isFinite(x)) return '–';
  let h = Math.floor(x),
    m = Math.round((x - h) * 60);
  if (m == 60) {
    h++;
    m = 0;
  }
  return (h % 12 || 12) + ':' + String(m).padStart(2, '0') + (h < 12 ? ' AM' : ' PM');
};
// humidity in percent from the dew point and the temperature
const humidityFrom = (dew, t) => {
  const e = f => {
    const c = (f - 32) / 1.8;
    return Math.exp((17.625 * c) / (243.04 + c));
  };
  return Math.min(100, (100 * e(dew)) / e(t));
};
// ---- feels like. The temperature shown is always weather.gov's own; only 'feels like' is worked out here
// ----
// wind chill, as in the chart: the National Weather Service gives it up to 50 degrees and for wind over 3 mph
const windChill = (t, v) =>
  v > 3 && t <= 50 ? Math.min(t, 35.74 + 0.6215 * t - 35.75 * v ** 0.16 + 0.4275 * t * v ** 0.16) : t;
// the National Weather Service's heat index, the way its Weather Prediction Center works it out. rh is
// humidity in percent
function heatIndex(t, rh) {
  const e = (t + 0.5 * (t + 61 + (t - 68) * 1.2 + rh * 0.094)) / 2;
  if (e < 80) return e;
  let h =
    -42.379 +
    2.04901523 * t +
    10.14333127 * rh -
    0.22475541 * t * rh -
    0.00683783 * t * t -
    0.05481717 * rh * rh +
    0.00122874 * t * t * rh +
    0.00085282 * t * rh * rh -
    0.00000199 * t * t * rh * rh;
  if (rh < 13 && t <= 112) h -= ((13 - rh) / 4) * Math.sqrt((17 - Math.abs(t - 95)) / 17);
  if (rh > 85 && t <= 87) h += (((rh - 85) / 10) * (87 - t)) / 5;
  return h;
}
// no jumps: the chart up to 50, easing to 3 off by 80; daytime sun grows from 32 to 50; humidity grows from
// 50 and is the heat index from 80. up: is the sun up
// wx is the wind before rounding: weather.gov's lightest steps are 2.3 and 3.45 mph, either side of the 3 mph
// where wind chill starts
const feelsRaw = (x, up) => {
  const t = x.t,
    v = x.wx ?? x.wind,
    k = Math.max(0, Math.min(1, (80 - t) / 30)),
    d = v == null ? 0 : 50 - windChill(50, v),
    end = x.wind > 7 ? 3 : 0;
  const wind = t <= 50 ? t - windChill(t, v) : end + (d - end) * k,
    sun = up && t > 32 && x.sky != null ? 5 * (1 - x.sky / 100) * Math.min(1, (t - 32) / 18) : 0,
    damp =
      x.hum == null || t <= 50 ? 0 : t < 80 ? (heatIndex(80, x.hum) - 80) * (1 - k) : heatIndex(t, x.hum) - t;
  return t - wind + sun + damp;
};
const feelsLike = (x, up) => (x.t == null ? null : Math.round(feelsRaw(x, up)));
const peakUvOf = a => {
  const L = a.filter(x => x.uv != null);
  return !L.length || a.some(x => x.uv == null && x.h >= 9 && x.h < 16) ? null : highest(L.map(x => x.uv));
};
function buildModel(src, ms, amt = { rain: 1, snow: 1 }, air, obs) {
  // src: {hours,tz,lat,lon}; ms: the present moment; amt: which amounts to show; air: the air quality
  // numbers, if they came; obs: the temperature right now from the stations near by, measured or worked out,
  // if there is one
  const z = inTimeZone(src.tz),
    q = z(ms),
    nd = q.d,
    nh = q.h + q.m / 60,
    noon = Date.parse(nd + 'T12:00Z'),
    lz = z(noon),
    off = lz.h + lz.m / 60 - 12 + (lz.d > nd ? 24 : lz.d < nd ? -24 : 0),
    s = sunTimes(nd, src.lat, src.lon, off);
  const all = src.hours.map(x => ({
    ...x,
    gov: x.feels,
    feels: feelsLike(x, x.h + 0.5 >= s[0] && x.h + 0.5 < s[1]),
    fx: feelsRaw(x, x.h + 0.5 >= s[0] && x.h + 0.5 < s[1]),
    air: air ? (air.v[Math.round((x.ms - air.t) / 36e5)] ?? null) : null,
    uv: air && air.uv ? (air.uv[Math.round((x.ms - air.t) / 36e5)] ?? null) : null
  }));
  let i0 = all.findIndex(x => x.ms + 36e5 > ms);
  if (i0 < 0) return null;
  const H = all.slice(i0),
    now = H[0],
    dates = [nd];
  while (dates.length < 7) dates.push(nextDate(dates[dates.length - 1]));
  const P = partsFor(nd),
    curP = nh < 6 ? -1 : nh < 12 ? 0 : nh < P[1][3] ? 1 : 2;
  const days = dates.map((d, k) => {
    const a = all.filter(x => x.d == d);
    if (!a.length) return null;
    const dy = a.filter(x => x.h >= 7 && x.h < 20),
      nt = a.filter(x => x.h >= 20).concat(all.filter(x => x.d == nextDate(d) && x.h < 7));
    const live = k ? dy : dy.filter(x => x.ms + 36e5 > ms),
      w = k ? a : a.filter(x => x.ms + 36e5 > ms),
      ww = w.length ? w : a;
    return {
      d,
      snow: sumOf(w, 'snow'),
      rain: sumOf(w, 'rain'),
      hi: highest(a.map(x => x.t).concat(!k && src.seen ? src.seen.hi : [])),
      lo: lowest(a.map(x => x.t).concat(!k && src.seen ? src.seen.lo : [])),
      dew: highest(ww.map(x => x.dew)),
      wind: highest(ww.map(x => x.wind)),
      gust: highest(ww.map(x => x.gust)),
      dir: mostCommon(ww.map(x => x.dir)),
      uv: peakUvOf(k ? a : w),
      popD: live.length ? highest(live.map(x => x.pop)) : null,
      popN: nt.length ? highest(nt.map(x => x.pop)) : null,
      skyD: live.length ? average(live.map(x => x.sky)) : null,
      skyN: nt.length ? average(nt.map(x => x.sky)) : null,
      per: P.map((p, pi) => {
        const night = pi == 3,
          dd = night ? nextDate(d) : d,
          q = all.filter(
            x => x.d == dd && x.h >= p[2] && x.h < p[3] && (k || pi != curP || x.ms + 36e5 > ms)
          ),
          past = k == 0 && !night && nh >= p[3];
        if (!q.length) return past ? { past, empty: 1 } : null;
        const tx = (p[4] == 'high' ? highest : lowest)(q.map(x => x.t)),
          top = q.find(x => x.t === tx),
          nx = all[all.indexOf(q[q.length - 1]) + 1],
          hs = Array.from({ length: p[3] - p[2] }, (_, i) => all.find(x => x.d == dd && x.h == p[2] + i));
        return {
          past,
          t: tx == null ? null : Math.round(tx),
          tx,
          at: tx == null ? null : top.h,
          ln: [...hs, nx].map(x => (x ? x.t : null)),
          wind: highest(q.map(x => x.wind)),
          dir: mostCommon(q.map(x => x.dir)),
          sky: average(q.map(x => x.sky)),
          pop: highest(q.map(x => x.pop)),
          rain: sumOf(q, 'rain'),
          snow: sumOf(q, 'snow'),
          uv: night ? null : highest(q.map(x => x.uv)),
          night,
          dark: pi > 1
        };
      })
    };
  });
  const n24 = H.slice(0, 24),
    pk = n24.reduce((a, b) => (b.pop > a.pop ? b : a));
  const up = nh >= s[0] && nh < s[1],
    kind = pk.kind || (pk.t <= 33 ? 'snow' : 'rain'),
    at = pk === now ? 'this hour' : 'around ' + hourLabel(pk.h),
    K = kind[0].toUpperCase() + kind.slice(1);
  const say =
    pk.pop == null
      ? 'weather.gov gives no rain or snow chance right now.'
      : pk.pop >= 60
        ? `${K} ${/s$/.test(kind) ? 'are' : 'is'} likely, ${pk.pop}% ${at}.`
        : pk.pop >= 15
          ? `${/^(8|11|18)/.test(pk.pop) ? 'An' : 'A'} ${pk.pop}% chance of ${kind} ${at}.`
          : `Dry for the next 24 hours.`;
  const hiH = n24.reduce((a, b) => (b.t > a.t ? b : a)),
    loH = n24.reduce((a, b) => (b.t < a.t ? b : a));
  // right now: the temperature from the stations takes the forecast's place, and 'feels like' follows it. One
  // that is 25 degrees off the forecast is more likely a broken thermometer
  if (obs && Math.abs(obs.t - now.t) > 25) obs = null;
  const cur = obs ? { ...now, t: obs.t, hum: now.dew == null ? now.hum : humidityFrom(now.dew, obs.t) } : now;
  if (obs) {
    const u = now.h + 0.5 >= s[0] && now.h + 0.5 < s[1];
    cur.feels = feelsLike(cur, u);
    cur.fx = feelsRaw(cur, u);
  }
  const fl =
    cur.feels != null && Math.abs(cur.feels - cur.t) >= 3
      ? `, feels like ${degreesText(cur.fx, degreeSign())}`
      : '';
  return {
    src,
    amt,
    parts: P,
    H,
    n24,
    now,
    cur,
    obs: obs || null,
    nd,
    nh,
    sun: s,
    // the Moon for the wheel. If its sum fails the wheel goes without its Moon, never without its hours
    moonUp: (() => {
      try {
        return src.lat == null ? null : moonUpOf(ms, src);
      } catch {
        return null;
      }
    })(),
    days,
    curP,
    up,
    hiH,
    loH,
    line: `${tempBandOf(cur.t)[1]} now${fl}. ${say}`
  };
}
// inches of rain or snow over some hours: a sum of what is given; null when weather.gov gives none of them,
// and 'part' when it stops partway
const sumOf = (a, k) => {
  const g = a.filter(x => x[k] != null);
  return g.length ? { v: g.reduce((s, x) => s + x[k], 0), part: g.length < a.length } : null;
};
const snowAmountText = v =>
  v < 0.02 ? '0' : v < 0.1 ? 'trace' : v >= 9.95 ? String(Math.round(v)) : String(+v.toFixed(1));
const rainAmountText = v => (v < 0.005 ? '0' : v < 0.995 ? String(+v.toFixed(2)) : String(+v.toFixed(1)));
// how the hours of a part run, as a soft shape behind its number: up for a warm-up, down for a cool-down. The
// part under way keeps its whole shape, the hours gone by included, so a day has no step in it. lo and sp:
// the bottom of the picture and how many degrees tall it is
const tempSwing = d => {
  const a = d.per.flatMap(p => (p && p.ln) || []),
    l = lowest(a);
  return l == null ? [null, null] : [l, highest(a) - l];
};
// a temperature's color for that shape: its band's own, blending into the next band from 2.5 degrees before
// the line between the two to 2.5 after it
function blend(t) {
  const i = TEMP_BANDS.indexOf(tempBandOf(t)),
    up = TEMP_BANDS[i + 1],
    a = up ? up[0] - t : 9,
    b = i ? t - TEMP_BANDS[i][0] : 9,
    j = a <= b ? i + 1 : i - 1,
    k = Math.min(a, b);
  return k < 2.45
    ? [bandTextColor(TEMP_BANDS[i]), bandTextColor(TEMP_BANDS[j]), Math.round(50 - k * 20)]
    : [bandTextColor(TEMP_BANDS[i])];
}
const timeStamp = ms => {
  const q = inTimeZone(shownModel ? shownModel.src.tz : Intl.DateTimeFormat().resolvedOptions().timeZone)(ms),
    t = clockText(q.h + q.m / 60);
  return q.d == (shownModel ? shownModel.nd : q.d) ? t : `${shortDay(q.d)}, ${t}`;
};
