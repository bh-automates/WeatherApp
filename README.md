# Weather
https://bh-automates.github.io/WeatherApp/

A weather page for your phone or computer, rebuilt from an Excel dashboard.

- **24 hours:** a tappable wheel of the next 24 hours, with today's morning, afternoon, evening and overnight under it
- **5 days:** highs, lows, chance of rain or snow and inches of snow, with 48-hour snow bars and curves
- **7 days:** every part of every day
- **Radar:** the real picture now, then a forecast picture for each of the next 6 hours
- **Sky:** the Moon tonight, its place in its orbit and the next five weeks, then the night sky over your place, turned to the way you face
- **Warnings:** a bar on every tab when the National Weather Service has one out for your place

Add `#radar`, `#sky`, `#5` or `#7` to the address to open that tab.

Forecasts come from the National Weather Service (weather.gov). Places in the United States only. Zip codes are looked up with zippopotam.us and town names with Open-Meteo. The places you add are remembered on your device. "Use my location" is rounded to about half a mile, kept on your device and sent only to weather.gov. Radar pictures, real and forecast (the HRRR model), come from Iowa State University's Mesonet, which sees which part of the map you load. The sky is worked out on your device.

Snow amounts are weather.gov's own, given every six hours. Some of its offices give a full week and some only about three days; a dash means no amount yet. Days run from midnight to midnight, and today counts only the hours left.

Temperatures use the original Excel adjustment (5% up, then clear sky, humidity and wind) unless you switch it off in Settings.

To change the app, edit the files in `src/`, then run `python3 build.py`.

The embedded font is Carlito, under the SIL Open Font License.
