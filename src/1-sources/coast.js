// ---- tides and surf for a coast place, in one go: Open-Meteo's marine forecast, then NOAA's tide predictions.
// A place with no waves near it is not on a coast and is not asked about again for a week. The list of tide
// stations is 2 MB, so it is asked for once for a place, and only for a place that has waves ----
async function fetchCoast(place, now) {
  const kept = state.coast[placeKey(place)] || {},
    surf = cleanSurf(
      await getJson(
        `https://marine-api.open-meteo.com/v1/marine?latitude=${place.lat.toFixed(2)}&longitude=${place.lon.toFixed(2)}` +
          `&hourly=wave_height,wave_period,wave_direction,sea_surface_temperature&length_unit=imperial` +
          `&temperature_unit=fahrenheit&forecast_days=${COAST.surfDays}&timeformat=unixtime`
      )
    );
  if (!surf.length) return { none: true };
  const station =
    kept.station ||
    nearestTideStation(
      await getJson(
        'https://api.tidesandcurrents.noaa.gov/mdapi/prod/webapi/stations.json?type=tidepredictions'
      ),
      place
    );
  if (!station) return { none: true };
  const from = new Date(now - 864e5).toISOString().slice(0, 10).replace(/-/g, '');
  return {
    station,
    surf,
    tides: cleanTides(
      await getJson(
        `https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?product=predictions&application=WeatherApp` +
          `&begin_date=${from}&range=${24 * COAST.tideDays}&datum=MLLW&station=${station.id}&time_zone=gmt&units=english` +
          `&interval=hilo&format=json`
      )
    )
  };
}
