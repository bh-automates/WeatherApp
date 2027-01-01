// ---- tides and surf worked out for now: which way the tide is going, the next high and low, the waves and the
// water, the beach warnings in force, and each of the next days for the 5 days tab. null for a place that is
// not on a coast, or whose tides have run out ----
function coastOf(record, now, tz, alerts) {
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
        m: new Date(t.ms).getUTCMinutes()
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
    // the waves hour by hour, for the activities that go by them
    waveAt: Object.fromEntries(surf.map(x => [x.ms, x.wave]))
  };
}
