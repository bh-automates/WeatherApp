// ---- pressure and cloud ahead, from NOAA's computer models through Open-Meteo: sea-level pressure, cloud at
// three heights, and the rain or snow of the hour that follows.
// By the hour for a week, from the hour it is now. Asked for to a tenth of a degree. (Until December 2026
// this came from MET Norway, which asks apps not to call it straight from a browser) ----
async function fetchPressureAndCloud(p, ms) {
  const h = (
      await getJson(
        `https://api.open-meteo.com/v1/forecast?latitude=${roundToTenth(p.lat)}&longitude=${roundToTenth(p.lon)}&hourly=pressure_msl,cloud_cover_low,cloud_cover_mid,cloud_cover_high,precipitation` +
          `&models=gfs_seamless&forecast_days=8&timezone=GMT`
      )
    ).hourly,
    T = h.time.map(x => Date.parse(x + 'Z'));
  let i0 = 0;
  while (i0 + 1 < T.length && T[i0 + 1] <= ms) i0++;
  const t = T[i0],
    o = { t, h: [], p: [], lo: [], md: [], hi: [], r: [] };
  if (!(t > 0)) throw new Error('no times');
  for (let i = i0; i < T.length; i++) {
    o.h.push(Math.round((T[i] - t) / 36e5));
    o.p.push(h.pressure_msl[i] ?? null);
    o.lo.push(h.cloud_cover_low[i] ?? null);
    o.md.push(h.cloud_cover_mid[i] ?? null);
    o.hi.push(h.cloud_cover_high[i] ?? null);
    o.r.push(h.precipitation[i + 1] ?? 0);
  }
  if (!o.p.some(v => v != null)) throw new Error('no pressure');
  return o;
}
