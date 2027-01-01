// ---- tidy the marine forecast, the list of tide stations and the tide predictions ----
// a number, or null for anything else. NOAA writes its numbers as text
const coastNumber = v => (v == null || v === '' || !isFinite(+v) ? null : +v);
// one record an hour: wave height in feet, seconds between waves, where they come from, water temperature.
// Hours with no wave height are dropped, so a place far from the sea gives an empty list
function cleanSurf(j) {
  const h = (j && j.hourly) || {},
    time = Array.isArray(h.time) ? h.time : [],
    of = (k, i) => coastNumber((h[k] || [])[i]);
  return time
    .map((t, i) => ({
      ms: t * 1000,
      wave: of('wave_height', i),
      period: of('wave_period', i),
      dir: of('wave_direction', i),
      sea: of('sea_surface_temperature', i)
    }))
    .filter(x => x.ms > 0 && x.wave != null && x.wave >= 0);
}
// the tide station nearest the place, when one is within reach: its number, name and distance in miles
function nearestTideStation(j, place) {
  const miles = s => {
    const across = (s.lng - place.lon) * Math.cos((((s.lat + place.lat) / 2) * Math.PI) / 180),
      up = s.lat - place.lat;
    return Math.sqrt(across * across + up * up) * 69.09;
  };
  let best = null;
  for (const s of (j && Array.isArray(j.stations) ? j.stations : []).filter(
    s => s && s.id && coastNumber(s.lat) != null && coastNumber(s.lng) != null
  )) {
    const mi = miles(s);
    if (!best || mi < best.mi) best = { id: String(s.id), name: String(s.name || 'tide station'), mi };
  }
  return best && best.mi <= COAST.within ? { ...best, mi: +best.mi.toFixed(1) } : null;
}
// each high and low: when (NOAA gives Greenwich time here), how high in feet above the average low, and which
function cleanTides(j) {
  const out = (j && Array.isArray(j.predictions) ? j.predictions : [])
    .map(p => {
      const m = /^(\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d)/.exec((p && p.t) || '');
      return (
        m && { ms: Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5]), v: coastNumber(p.v), hi: p.type == 'H' }
      );
    })
    .filter(t => t && t.v != null);
  if (out.length < 4) throw new Error('tides: no predictions');
  return out;
}
