// ---- the three local statuses worked out from the forecast and the past days: on the water, heat, dry ground.
// Each gives null when it has nothing to say for this place today ----

// stretches of a list where a test holds, as [first index, index after the last]
const stretchesOf = (list, test) => {
  const out = [];
  list.forEach((x, i) => {
    if (!test(x, i)) return;
    if (out.length && out[out.length - 1][1] == i) out[out.length - 1][1] = i + 1;
    else out.push([i, i + 1]);
  });
  return out;
};

// on the water: for each rung of the ladder, whether the wind allows it now and until when. `record` is the
// past days kept for the lake ice estimate, `today` the place's date
function onWaterOf(model, record, today) {
  const known = !!(record && Array.isArray(record.days) && record.days.some(x => x.d == today));
  // while the lake ice estimate has something to say, it speaks instead. With no past days to go by, any
  // cold hour in the forecast keeps this quiet
  const ice = known ? lakeIceOf(record, today) : null;
  if (known ? ice && ice.season : model.H.some(x => x.t <= ON_WATER.warmEnough)) return null;
  const dayOf = d =>
    model.H.filter(x => x.d == d && x.h >= ON_WATER.from && x.h < ON_WATER.to && x.wind != null);
  let hours = dayOf(today),
    tomorrow = false;
  if (hours.length < 2) {
    hours = dayOf(nextDate(today));
    tomorrow = true;
  }
  if (hours.length < 2) return null;
  const storm = x => x.kind == 'storms',
    gustOf = x => x.gust ?? x.wind,
    rungs = ON_WATER_RUNGS.map(r => {
      const ok = hours.map(x => !storm(x) && x.wind < r.wind && gustOf(x) < r.gust),
        first = stretchesOf(ok, v => v)[0];
      return {
        ...r,
        now: ok[0],
        from: first ? hours[first[0]].h : null,
        until: first && first[1] < hours.length ? hours[first[1]].h : null
      };
    }),
    storms = stretchesOf(hours, storm)[0],
    peak = hours.reduce((a, x) => (gustOf(x) > gustOf(a) ? x : a)),
    past = known ? record.days.filter(x => x.d <= today).slice(-ON_WATER.waterDays) : [],
    water =
      past.length == ON_WATER.waterDays ? Math.round(past.reduce((s, x) => s + x.t, 0) / past.length) : null;
  return {
    tomorrow,
    hours: hours.map(x => ({ h: x.h, wind: x.wind, gust: gustOf(x), storm: storm(x) })),
    rungs,
    easiest: rungs.findIndex(r => r.now),
    storm: storms && {
      from: hours[storms[0]].h,
      to: hours[storms[1] - 1].h + 1,
      pop: highest(hours.slice(storms[0], storms[1]).map(x => x.pop))
    },
    peak: { h: peak.h, gust: gustOf(peak), dir: peak.dir || '' },
    water,
    cold: water != null && water < ON_WATER.cold
  };
}

// heat: the next day hour by hour against the weather service's heat index levels. It uses the weather
// service's own "feels like", which is the heat index when it is hot, and the temperature where that is missing
function heatOf(model) {
  const feel = x => x.gov ?? x.t,
    hours = model.H.slice(0, HEAT.hours)
      .filter(x => feel(x) != null)
      .map(x => ({ h: x.h, d: x.d, f: feel(x) }));
  if (hours.length < 12) return null;
  const top = highest(hours.map(x => x.f));
  if (top < HEAT.showsFrom) return null;
  const levelOf = f => HEAT_LEVELS.reduce((a, L, i) => (f >= L.from ? i : a), -1),
    at = levelOf(top),
    peak = hours.find(x => x.f == top),
    awake = stretchesOf(hours, x => x.f < HEAT.showsFrom && x.h >= HEAT.wakeFrom && x.h < HEAT.wakeTo),
    // the next stretch of waking hours under the heat, which is the one to plan around
    cool = awake[0] || null,
    night = hours.filter(x => x.h >= 21 || x.h < 7).map(x => x.f),
    next = model.H.slice(HEAT.hours, 2 * HEAT.hours)
      .map(feel)
      .filter(v => v != null);
  return {
    hours,
    top,
    peak,
    at,
    bad: at >= 2,
    // the hours at the day's own level or above, as one stretch: "dangerous heat, 10 AM to 9 PM"
    worst: stretchesOf(hours, x => levelOf(x.f) >= Math.max(at, 1))[0],
    levels: HEAT_LEVELS.map((L, i) => ({ ...L, spans: stretchesOf(hours, x => levelOf(x.f) == i) })),
    cool,
    night: night.length ? lowest(night) : null,
    next: next.length >= 12 ? highest(next) : null
  };
}

// dry ground: the bucket run over every past day on record, then what the last weeks and the days ahead hold
function dryGroundOf(record, today) {
  const days = record && Array.isArray(record.days) ? record.days : [],
    at = days.findIndex(x => x.d == today);
  if (at < DRY_GROUND.shown - 1) return null;
  const past = days.slice(0, at + 1),
    shown = past.slice(-DRY_GROUND.shown),
    mean = a => a.reduce((s, x) => s + x.t, 0) / a.length,
    total = (a, k) => a.reduce((s, x) => s + (x[k] || 0), 0);
  if (shown.some(x => x.rain == null || x.et0 == null)) return null;
  // frozen or cold ground is not the growing season
  if (mean(past.slice(-7)) < DRY_GROUND.warmWeek || past.slice(-14).some(x => x.t <= 32)) return null;
  let held = DRY_GROUND.holds / 2;
  for (const x of past) {
    if (x.rain == null || x.et0 == null) continue;
    held = Math.min(DRY_GROUND.holds, held + x.rain);
    held -= x.et0 * (held / DRY_GROUND.holds);
  }
  const full = held / DRY_GROUND.holds,
    step = DRY_GROUND_STEPS.find(s => full >= s.from),
    soak = past.map(x => x.rain >= DRY_GROUND.soaking).lastIndexOf(true),
    ahead = days.slice(at + 1).find(x => x.rain >= DRY_GROUND.soaking);
  return {
    step: step.k,
    tell: !!step.tell,
    full,
    held,
    rainBack: total(past.slice(-DRY_GROUND.lookBack), 'rain'),
    rainWeek: total(past.slice(-7), 'rain'),
    dryingWeek: total(past.slice(-7), 'et0'),
    rain3: total(past.slice(-3), 'rain'),
    soakAgo: soak < 0 ? null : past.length - 1 - soak,
    ahead: ahead ? { d: ahead.d, rain: ahead.rain } : null,
    shown: shown.map(x => ({ d: x.d, rain: x.rain, et0: x.et0 }))
  };
}
