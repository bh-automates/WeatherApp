// ---- tides and surf worked out for now: which way the tide is going, the next high and low, the waves and the
// water, the beach warnings in force, and each of the next days for the 5 days tab. null for a place that is
// not on a coast, or whose tides have run out ----
// the stretches between two moments when the sun is down at a place, as [start, end] pairs. The sun is looked at
// every ten minutes, and sunrise or sunset is put on a straight line between two looks
function nightsBetween(from, to, at) {
  const step = 6e5,
    nights = [];
  let before = null,
    start = null;
  for (let ms = from; ms <= to; ms += step) {
    const above = sunAltAz(ms, at) - COAST.sunUp;
    if (before == null) start = above < 0 ? from : null;
    else if (before < 0 != above < 0) {
      const crossing = ms - step + (step * before) / (before - above);
      if (above < 0) start = crossing;
      else nights.push([start, crossing]);
    }
    before = above;
  }
  if (before < 0) nights.push([start, to]);
  return nights;
}
function coastOf(record, now, tz, alerts, place) {
  if (
    !record ||
    record.none ||
    !record.station ||
    !Array.isArray(record.tides) ||
    !Array.isArray(record.surf)
  )
    return null;
  const there = inTimeZone(tz),
    tides = record.tides
      .filter(t => t && t.ms > 0 && t.v != null)
      .map(t => ({
        ms: t.ms,
        v: t.v,
        hi: !!t.hi,
        d: there(t.ms).d,
        h: there(t.ms).h,
        m: new Date(t.ms).getUTCMinutes(),
        up: !place || sunAltAz(t.ms, place) > COAST.sunUp // in daylight: the 5 days tab writes the time on these
      })),
    at = tides.findIndex(t => t.ms > now),
    surf = record.surf.filter(x => x && x.ms > 0 && x.wave != null);
  if (at < 1 || !surf.length) return null;
  const today = there(now).d,
    hour = surf.filter(x => x.ms <= now).pop() || surf[0],
    size = w => SURF_SIZES.reduce((a, s) => (w >= s.from ? s : a)),
    beach = (alerts || []).filter(a => COAST.alerts.test(a.event)),
    days = [];
  for (let d = today; days.length < COAST.surfDays; d = nextDate(d)) {
    const waves = surf.filter(x => there(x.ms).d == d && x.ms + 36e5 > now).map(x => x.wave);
    days.push({ d, tides: tides.filter(t => t.d == d), wave: waves.length ? highest(waves) : null });
  }
  return {
    station: record.station,
    tides,
    prev: tides[at - 1],
    next: tides[at],
    after: tides[at + 1] || null,
    start: now - (there(now).h * 60 + new Date(now).getUTCMinutes()) * 6e4 - (now % 6e4), // the start of today there
    wave: hour.wave,
    period: hour.period,
    from: hour.dir == null ? '' : COMPASS_POINTS[Math.round(hour.dir / 22.5) % 16],
    sea: hour.sea,
    size: size(hour.wave),
    beach,
    bad: beach.length > 0 || !!size(hour.wave).bad,
    days,
    // the nights of the hours the 5 days tab charts, to shade on its tide line
    nights: place ? nightsBetween(now - (now % 36e5) - 36e5, now + (HOURS_AHEAD + 1) * 36e5, place) : [],
    // the waves hour by hour, for the activities that go by them
    waveAt: Object.fromEntries(surf.map(x => [x.ms, x.wave]))
  };
}
