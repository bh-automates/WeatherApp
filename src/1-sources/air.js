// ---- the air and the snow on the ground come from other services, each on its own, so neither can hold up
// the forecast ----
const roundToTenth = v => +(+v).toFixed(1);
// the U.S. air quality index by the hour, about four days ahead, for a square about 28 miles wide. Asked for
// to a tenth of a degree
async function fetchAir(place) {
  return cleanAir(
    await getJson(
      `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${roundToTenth(place.lat)}&longitude=${roundToTenth(place.lon)}&hourly=us_aqi,uv_index` +
        `&forecast_days=7&timezone=GMT`
    )
  );
}
