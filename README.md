# Weather
https://bh-automates.github.io/WeatherApp/

A weather page for your phone or computer, rebuilt from an Excel dashboard.

- **24 hours:** a tappable wheel of the next 24 hours, with today's morning, afternoon, evening and overnight under it
- **5 days:** highs, lows, chance of rain or snow, and 48-hour curves
- **7 days:** every part of every day

Forecasts come from the National Weather Service (weather.gov). Places in the United States only. Zip codes are looked up with zippopotam.us and town names with Open-Meteo. The places you add are remembered on your device. "Use my location" is rounded to about half a mile, kept on your device and sent only to weather.gov.

Temperatures use the original Excel adjustment (5% up, then clear sky, humidity and wind) unless you switch it off in Settings.

To change the app, edit the files in `src/`, then run `python3 build.py`.

The embedded font is Carlito, under the SIL Open Font License.
