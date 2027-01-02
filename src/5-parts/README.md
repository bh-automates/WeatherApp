# 5 Parts: draw one thing on screen each

- **Reads:** the dataset (stage 4), passed in as `model`, and tables (stage 3).
- **Writes:** the drawing of one part, as text the page shows. A part asks no service and saves nothing.
- **Checked by:** "every tab has something on it", "every tab opens whole at every hour of the day" the six 7-day / 14-day checks and "on My page the 7 days keep every box inside its cell" in `tools/check.py`.
  How a part looks at three screen sizes, light and dark, is checked by eye from pictures.

The share picture and the tour are built from these same parts. Each part's look is in `src/styles/`.

| File | What it draws |
| --- | --- |
| `shared.js` | Small pieces many parts use: droplet, flake, arrows, sky icon, fold header, rain and snow amounts |
| `wheel.js` | The 24-hour wheel, with the sun at the end of its hand and the Moon's line and picture round its edge |
| `today.js` | Today in four parts, and the heat map |
| `five-days.js` | The 5 days |
| `seven-days.js` | The 7 days by time of day, the 7-day / 14-day switch in its corner, and the 14 plain days |
| `charts.js` | The hour-by-hour curves and bars |
| `now.js` | The line about the temperature now |
| `alerts.js` | The alert bar and the alert sheet |
| `activities.js` | Best times outside |
| `app-link.js` | Settings, Share this app: the QR code on its white tile, the address, the one button and the install steps |
| `lake-ice.js` | Lake ice: its one line, the ladder, the last 30 days and the reasons |
| `coast.js` | Tides and surf (the tide curve, waves, water, warnings) and the tide as one line over 96 hours on the 5 days tab, with times on the tides in daylight |
| `statuses.js` | On the water, Heat and Dry ground: each one's line, ladder or scale, chart and reasons, and the two-tap "Turn this off" that lake ice uses too |
| `house-jobs.js` | Around the house |
| `air.js` | Air quality |
| `uv.js` | UV |
| `wind.js` | Wind |
| `pressure.js` | Pressure |
| `normals.js` | Normal and record temperatures |
| `numbers.js` | The numbers card |
| `clouds.js` | Clouds |
| `moon.js` | The Moon, and the small Moon on the wheel |
| `sky-dome.js` | The night sky |
| `radar.js` | Radar |
| `weather-map.js` | The weather map |
