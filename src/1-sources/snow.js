async function fetchSnow(place, ms) {
  const la = +(+place.lat).toFixed(2),
    lo = +(+place.lon).toFixed(2),
    D = k => new Date(ms + k * 864e5).toISOString().slice(0, 10),
    w = 0.2 / Math.cos((la * Math.PI) / 180),
    q = {
      bbox: [lo - w, la - 0.2, lo + w, la + 0.2].map(x => x.toFixed(2)).join(','),
      sdate: D(-6),
      edate: D(0),
      elems: [{ name: 'snwd' }],
      meta: ['ll']
    };
  const [m, s] = await Promise.all([
    getJson(
      `https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&hourly=snow_depth&models=ecmwf_ifs025&past_days=6&forecast_days=7&timezone=GMT`
    ).catch(() => null),
    getJson(
      'https://data.rcc-acis.org/MultiStnData?params=' + encodeURIComponent(JSON.stringify(q)),
      45e3,
      1
    ).catch(() => null)
  ]);
  return cleanSnow(m, s, place, D(-6));
}
