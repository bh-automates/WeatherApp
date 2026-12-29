// ---- the days after weather.gov's week, from computer models through Open-Meteo: each day's high, its low
// and its highest chance of rain or snow. The days are the place's own days, so they line up with the week.
// Two more days than the 14 are asked for, so a copy from yesterday still reaches day 14. Asked for to a
// tenth of a degree ----
async function fetchSecondWeek(place) {
  const forecast = state.data[placeKey(place)],
    timeZone = encodeURIComponent((forecast && forecast.tz) || 'auto');
  return cleanSecondWeek(
    await getJson(
      `https://api.open-meteo.com/v1/forecast?latitude=${roundToTenth(place.lat)}` +
        `&longitude=${roundToTenth(place.lon)}` +
        `&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max` +
        `&temperature_unit=fahrenheit&forecast_days=${SECOND_WEEK_DAYS_ASKED}&timezone=${timeZone}`
    )
  );
}
