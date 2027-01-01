const activityRules = (o, k) => ({ ...ACTIVITIES.find(a => a.k == k), ...o.lim[k] });
// 'show' is the one switch for all of them. The single switches and limits are kept while it is off
const activitiesShown = o =>
  o.show === false ? [] : ACTIVITIES.filter(a => !o.off.includes(a.k)).map(a => activityRules(o, a.k));
// how high the sun is 10, 30 and 50 minutes into an hour, and how much moonlight there is. Worked out once
// for each hour
const sunHeightsIn = (model, x) =>
    x.alt || (x.alt = [6e5, 18e5, 3e6].map(m => sunAltAz(x.ms + m, model.src))),
  moonUpIn = (model, x) =>
    x.lit ??
    (x.lit = moonAltAz(x.ms + 18e5, model.src).alt > 0 ? Math.round(moonPhase(x.ms + 18e5).lit * 100) : 0);
const lightOk = (model, a, x) => {
  const s = sunHeightsIn(model, x);
  return (
    a.lit == 'any' ||
    (a.lit == 'gold'
      ? s.some(v => v >= -4 && v <= 6)
      : a.lit == 'night'
        ? s.every(v => v < -12)
        : s[1] > -0.83 && (a.lit != 'work' || (x.h >= 8 && x.h < 20)))
  );
};
const stoppingAlerts = (L, ms) =>
  L.filter(a => STORM_ALERT_WORDS.test(a.event) || ROUGH_WATER_ALERT_WORDS.test(a.event)).map(a => ({
    from: a.from || 0,
    to: a.ends || Math.max(a.off || 0, ms + 864e5),
    wet: !STORM_ALERT_WORDS.test(a.event)
  }));
function dryMap(model) {
  if (model.dm) return model.dm;
  const hours = model.src.hours,
    now = model.H[0].ms,
    n = hours.length,
    bad = x => x.rain >= 0.01 || x.snow >= 0.02 || (x.ms >= now && (x.pop == null || x.pop > 30)),
    next = i => hours[i + 1].ms - hours[i].ms < 54e5,
    S = Array(n).fill(0),
    U = Array(n).fill(0),
    R = [];
  for (let i = 1; i < n; i++) S[i] = next(i - 1) && !bad(hours[i - 1]) ? S[i - 1] + 1 : 0;
  for (let i = n - 2; i >= 0; i--) U[i] = next(i) && !bad(hours[i + 1]) ? U[i + 1] + 1 : 0;
  // when each spell of real rain starts. Past the hours that have amounts, a 60% chance counts
  let last = -9,
    sum = 0,
    at = 0;
  hours.forEach((x, i) => {
    const w = x.rain >= 0.008,
      g = x.rain == null && x.t > 33 && x.pop >= 60;
    if (!w && !g) return;
    if (i - last > 6) {
      sum = 0;
      at = x.ms;
    }
    last = i;
    const was = sum;
    sum += g ? RAINY : x.rain;
    if (was < RAINY && sum >= RAINY) R.push(at);
  });
  const ix = new Map(hours.map((x, i) => [x.ms, i]));
  return (model.dm = { S, U, R, ix });
}
function dryEnough(model, a, x) {
  const D = dryMap(model),
    i = D.ix.get(x.ms);
  return (
    i != null &&
    !(D.S[i] < (a.db || 0)) &&
    !(D.U[i] < (a.da || 0)) &&
    (!a.soon || D.R.some(t => t > x.ms && t <= x.ms + a.soon * 864e5))
  );
}
function hourFits(model, a, x, air = 100) {
  if (
    model.stop &&
    model.stop.some(s => x.ms + 36e5 > s.from && x.ms < s.to && (!s.wet || a.no == WATER_CAVEAT))
  )
    return false;
  const f = x.fx ?? x.t,
    snowing = a.snow != null && (x.kind == 'snow' || (!x.kind && x.t <= 33));
  if (x.wind == null || x.pop == null || f == null || x.kind == 'storms') return false;
  if (
    f < a.f[0] ||
    f > a.f[1] ||
    x.wind < a.w[0] ||
    x.wind > a.w[1] ||
    (a.g != null && x.gust > a.g) ||
    (x.pop > a.p && !snowing) ||
    (a.dew != null && x.dew > a.dew) ||
    (a.sky && (x.sky == null || x.sky < a.sky[0] || x.sky > a.sky[1])) ||
    x.air > Math.min(air, a.air ?? 500) ||
    !lightOk(model, a, x) ||
    ((a.db || a.da || a.soon) && !dryEnough(model, a, x))
  )
    return false;
  if (a.moon != null && moonUpIn(model, x) > a.moon) return false;
  if (a.snow != null) {
    const g = model.gnd && groundAt(model.gnd, x.ms, a.back);
    if (!g || g.now < a.snow || g.now < g.top * (1 - a.melt / 100)) return false;
  }
  // on a coast: only where tides and surf has something to say, within the activity's own wave heights, and
  // never while the weather service has a beach warning out
  if (a.coast) {
    const wave = model.coast ? model.coast.waveAt[x.ms] : null;
    if (wave == null || model.coast.beach.length || wave < a.wave[0] || wave > a.wave[1]) return false;
  }
  // on open water: not while the lakes are iced, and only as far as the wind ladder of On the water allows
  if (a.water && !(model.water && model.water.rungs)) return false;
  // on the ice: only once the lake ice estimate has reached the inches asked for, with no thaw holding it back,
  // and never on a day from a forecast thaw on, because the estimate is today's and a thaw will set it back
  if (
    a.ice != null &&
    !(
      model.lake &&
      model.lake.state == 'reached' &&
      model.lake.inches >= a.ice &&
      !(model.lake.thawAhead && x.d >= model.lake.thawAhead)
    )
  )
    return false;
  return true;
}
// what an activity needs to know that the forecasts don't reach at some hour, though they do earlier on
const missingFor = (model, a, x) =>
  model.has.air && x.air == null
    ? 'air quality'
    : a.g != null && model.has.gust && x.gust == null
      ? 'gusts'
      : a.snow != null &&
          model.gnd &&
          (model.gnd.v
            ? model.gnd.v[Math.round((x.ms - model.gnd.t) / 36e5)] == null
            : x.ms > model.now.ms + 864e5)
        ? 'snow'
        : '';
// the stretches of good hours. A night belongs to the day it starts on
const nightOfDay = x =>
  x.h < 12 ? new Date(+new Date(x.d + 'T12:00Z') - 864e5).toISOString().slice(0, 10) : x.d;
function goodWindows(model, a, air, n = HOURS_AHEAD, sure) {
  const R = [];
  model.H.slice(0, n).forEach((x, i) => {
    if (!hourFits(model, a, x, air) || (sure && missingFor(model, a, x))) return;
    const d = a.lit == 'night' ? nightOfDay(x) : x.d,
      l = R[R.length - 1];
    if (l && l.e == i && l.d == d) l.e = i + 1;
    else R.push({ a: i, e: i + 1, d, h: x.h });
  });
  return R.filter(r => r.e - r.a >= a.r || (r.a == 0 && a.r < 3));
}
const windowText = r => {
  const a = hourLabel(r.h, 1),
    b = hourLabel((r.h + r.e - r.a) % 24, 1);
  return r.a == 0 ? 'to ' + b : (a.slice(-1) == b.slice(-1) && r.e - r.a < 12 ? a.slice(0, -1) : a) + '–' + b;
};
// what fits each day ahead: [activity, its best stretch, the forecast that stops short of it]. Hours that are
// known come first
const longSpan = r => {
  const b = hourLabel((r.h + r.e - r.a) % 24);
  return r.a == 0 ? 'now to ' + b : hourLabel(r.h) + ' to ' + b;
};
function dayActs(model, o) {
  const A = activitiesShown(o),
    n = model.H.length,
    top = q => q.sort((x, y) => (y.a == 0) - (x.a == 0) || y.e - y.a - (x.e - x.a))[0];
  model.has = { air: model.H.some(x => x.air != null), gust: model.H.some(x => x.gust != null) };
  const W = A.map(a => [a, goodWindows(model, a, o.air, n, 1), goodWindows(model, a, o.air, n)]),
    mine = (q, d) => q.filter(r => r.d == d || (r.a == 0 && d == model.nd));
  return model.days.map(x =>
    !x
      ? []
      : W.map(([a, s, l]) => {
          const r = top(mine(s, x.d));
          if (r) return [a, r, ''];
          const m = top(mine(l, x.d));
          return (
            m && [
              a,
              m,
              [
                ...new Set(
                  model.H.slice(m.a, m.e)
                    .map(h => missingFor(model, a, h))
                    .filter(Boolean)
                )
              ].join(' and ')
            ]
          );
        }).filter(Boolean)
  );
}
