// the daily temperatures, snowfall, rain and evaporation of the last three months and the week ahead: for the
// lake ice estimate, the water temperature of On the water, and Dry ground.
// From Open-Meteo, which the app already asks for pressure, cloud and snow depth. One small answer, in
// Fahrenheit and inches, by the place's own days
async function fetchLakeDays(place) {
  return cleanLakeDays(
    await getJson(
      `https://api.open-meteo.com/v1/forecast?latitude=${roundToTenth(place.lat)}&longitude=${roundToTenth(place.lon)}` +
        `&daily=temperature_2m_max,temperature_2m_min,temperature_2m_mean,snowfall_sum,precipitation_sum,et0_fao_evapotranspiration&past_days=${LAKE_ICE.daysBack}` +
        `&forecast_days=7&temperature_unit=fahrenheit&precipitation_unit=inch&timezone=auto`
    )
  );
}
