# 1 Sources: ask each weather service

- **Reads:** the place (latitude and longitude) and the clock.
- **Writes:** each service's answer, kept on the device under that place.
- **Checked by:** "services down", "odd answers", "retries slow down" and "only talks to the services in ALLOWED" in `tools/check.py`.

Requests for data go through `getJson()` in `ask.js`. Two fetch on their own: the place search in `places.js` and the
radar picture in `5-parts/radar.js`. A new service also goes into `ALLOWED` in `tools/check.py`,
`3-tables/services.js` and the README, after reading its terms.

| File | What it asks |
| --- | --- |
| `ask.js` | The one shared request function, the rule that slows retries in an outage, and the shared lookup of nearby stations |
| `forecast.js` | weather.gov: where the place is, then its hour-by-hour forecast |
| `alerts.js` | weather.gov: alerts for the place |
| `observations.js` | weather.gov stations: what was measured now and earlier today |
| `pressure-and-cloud.js` | Open-Meteo: pressure, cloud layers and precipitation from NOAA's models |
| `air.js` | Open-Meteo: air quality and UV |
| `second-week.js` | Open-Meteo: each day's high, low and chance of rain or snow for the days after weather.gov's week |
| `lake-ice.js` | Open-Meteo: each day's average temperature and snowfall for the last 92 days and the week ahead, for the lake ice estimate |
| `coast.js` | Tides and surf for a coast place: Open-Meteo's marine forecast first, then NOAA's list of tide stations (once for a place) and its tide predictions |
| `snow.js` | Snow on the ground, from nearby stations (ACIS) and Open-Meteo |
| `normals.js` | ACIS: normal and record temperatures |
| `storm-outlook.js` | NOAA's storm outlook, with its level names |
| `radar.js` | Iowa State mesonet: when the newest radar picture and radar forecast were made |
| `weather-map.js` | Fronts, the pressure grid, airports and the satellite picture |
| `places.js` | Open-Meteo: finds a town or zip code |

Each file here asks, and hands the answer to its tidying function in `2-clean`. One still tidies its own answer: the zip code lookup in `places.js`, which reads a small file that comes with the app.
