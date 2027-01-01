# 2 Clean: turn each answer into plain records

- **Reads:** a service's raw answer.
- **Writes:** plain records with units the rest of the app uses. What cannot be read is dropped here.
- **Checked by:** "odd answers" and "damaged saved data" in `tools/check.py`.

| File | What it makes |
| --- | --- |
| `forecast.js` | One record per hour from weather.gov's forecast, and the check that a saved forecast is whole |
| `alerts.js` | A list of alerts with their level and their sections |
| `observations.js` | Station readings now and earlier today, a station's report, and its cloud layers |
| `radar.js` | Radar pixels with the noise removed |
| `snow.js` | One snow reading chosen from the nearby stations, and the snow record |
| `air.js` | The air quality index and UV by the hour |
| `pressure-and-cloud.js` | Pressure, cloud at three heights and precipitation by the hour |
| `second-week.js` | One record per day after the week: its date, high, low and chance of rain or snow |
| `lake-ice.js` | One record per day: its date, average temperature and snowfall. Fewer than 30 days is treated as no answer |
| `coast.js` | The waves hour by hour, the nearest tide station within reach, and each high and low tide |
| `storm-outlook.js` | The highest storm risk over the place |
| `normals.js` | Long-record stations nearby, and a station's normals and records for the date |
| `places.js` | Towns from the place search |
| `weather-map.js` | Fronts from the coded bulletin and the forecast charts, airport winds, and the pressure grid worked out from the airports |
