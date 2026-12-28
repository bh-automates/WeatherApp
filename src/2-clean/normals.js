// the stations near a place with at least 50 years of temperatures, still reporting, and at about its height:
// the five nearest within 60 miles
function cleanNormalStations(answer, place, d, el) {
  return (answer.meta || [])
    .filter(
      m =>
        m.ll &&
        m.valid_daterange &&
        m.valid_daterange[0][0] &&
        +d.slice(0, 4) - +m.valid_daterange[0][0].slice(0, 4) >= 50 &&
        Date.parse(d) - Date.parse(m.valid_daterange[0][1]) < 120 * 864e5 &&
        (el == null || m.elev == null || Math.abs(m.elev - el) <= 700)
    )
    .map(m => ({
      s: m.sids[0],
      n: stnName(m.name),
      mi: Math.round(milesBetween(place.lat, place.lon, m.ll[1], m.ll[0])),
      y: +m.valid_daterange[0][0].slice(0, 4)
    }))
    .filter(m => m.mi <= 60)
    .sort((a, b) => a.mi - b.mi)
    .slice(0, 5);
}
// a station's normal high and low for the date
const cleanDailyNormals = answer => answer.data[0].slice(1).map(v => parseFloat(v));
// a station's record high and low for the date, each with its year
function cleanRecords(answer) {
  const r = answer.smry.map(x => {
    while (Array.isArray(x && x[0])) x = x[0];
    return x || [];
  });
  return r.map(x => [parseFloat(x[0]), +String(x[1]).slice(0, 4)]);
}
