// ---- the air and the snow on the ground come from other services, each on its own, so neither can hold up
// the forecast ----
const roundToTenth = v => +(+v).toFixed(1);
// the U.S. air quality index by the hour, about four days ahead, for a square about 28 miles wide. Asked for
// to a tenth of a degree
async function fetchAir(p) {
  const h = (
      await getJson(
        `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${roundToTenth(p.lat)}&longitude=${roundToTenth(p.lon)}&hourly=us_aqi,uv_index` +
          `&forecast_days=7&timezone=GMT`
      )
    ).hourly,
    t = Date.parse(h.time[0] + 'Z');
  if (!t || !h.us_aqi.some(x => x != null)) throw new Error('no air');
  return {
    t,
    v: h.us_aqi.map(x => (x == null ? null : Math.round(x))),
    uv: (h.uv_index || []).map(x => (x == null ? null : +x.toFixed(1)))
  };
}
