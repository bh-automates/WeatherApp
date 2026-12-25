# Weather
https://bh-automates.github.io/WeatherApp/

A weather page for your phone or computer, rebuilt from an Excel dashboard.

- **24 hours:** a tappable wheel of the next 24 hours, with today's morning, afternoon, evening and overnight under it
- **5 days:** highs, lows, chance and inches of rain and snow, with 48-hour bars and curves
- **7 days:** every part of every day
- **Radar:** the real picture now, then a forecast picture for each of the next 6 hours
- **Sky:** the Moon tonight, its place in its orbit and the next five weeks, then the night sky over your place, turned to the way you face
- **My page:** every part in one scroll, in your own order
- **Warnings:** a bar on every tab when the National Weather Service has one out for your place

Tap "Edit this page" to turn parts on or off, and on My page to move them. Settings holds light or dark, rain and snow amounts, the temperature words, colors and starting degrees, and which tabs show. These choices are remembered on your device.

Add `#radar`, `#sky`, `#my`, `#5` or `#7` to the address to open that tab.

Forecasts come from the National Weather Service (weather.gov). Places in the United States only. Zip codes are looked up with zippopotam.us and town names with Open-Meteo. The places you add are remembered on your device. "Use my location" is rounded to about half a mile, kept on your device and sent only to weather.gov. Radar pictures, real and forecast (the HRRR model), come from Iowa State University's Mesonet, which sees which part of the map you load. The sky is worked out on your device.

The inches under each percent on the 24 hours tab are for that part of the day. Rain and snow amounts come from weather.gov, usually for six hours at a time. Its water amount counts melted snow, so the app takes the snow back out (ten inches of snow to one of water) to show the rain. Some of its offices give a full week and some only about three days; a dash means no amount yet. Days run from midnight to midnight, and today counts only the hours left.

Temperatures are weather.gov's own. "Feels like" is worked out in `src/core.js`: the wind chill formula up to 50 degrees (wind over 3 mph), easing to 3 off by 80 in wind over 7 mph; up to 5 on for daytime sun over freezing, less with cloud; and humidity from 50 degrees, becoming the National Weather Service heat index at 80.

To change the app, edit the files in `src/`, then run `python3 build.py`.

The embedded font is Carlito, under the SIL Open Font License.
