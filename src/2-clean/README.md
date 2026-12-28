# 2 Clean: turn each answer into plain records

- **Reads:** a service's raw answer.
- **Writes:** plain records with units the rest of the app uses. What cannot be read is dropped here.
- **Checked by:** "odd answers" and "damaged saved data" in `tools/check.py`.

| File | What it makes |
| --- | --- |
| `forecast.js` | One record per hour from weather.gov's forecast, and the check that a saved forecast is whole |
| `alerts.js` | A list of alerts with their level and their sections |
| `observations.js` | Cloud layers out of a station's report |
| `radar.js` | Radar pixels with the noise removed |
| `snow.js` | One snow reading chosen from the nearby stations |
| `weather-map.js` | Fronts read from the coded bulletin |
