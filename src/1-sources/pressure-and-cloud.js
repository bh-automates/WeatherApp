// ---- pressure and cloud ahead, from NOAA's computer models through Open-Meteo: sea-level pressure, cloud at
// three heights, and the rain or snow of the hour that follows.
// By the hour for a week, from the hour it is now. Asked for to a tenth of a degree. (Until December 2026
// this came from MET Norway, which asks apps not to call it straight from a browser) ----
async function fetchPressureAndCloud(place, ms) {
  return cleanPressureAndCloud(
    await getJson(
      `https://api.open-meteo.com/v1/forecast?latitude=${roundToTenth(place.lat)}&longitude=${roundToTenth(place.lon)}&hourly=pressure_msl,cloud_cover_low,cloud_cover_mid,cloud_cover_high,precipitation` +
        `&models=gfs_seamless&forecast_days=8&timezone=GMT`
    ),
    ms
  );
}
