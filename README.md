# Weather
https://bh-automates.github.io/WeatherApp/

A weather page for your phone or computer, rebuilt from an Excel dashboard.

- **First screen:** a tour of the screens, by swipe or with the arrows, with the box for your place under it (later in Settings, under About this app)
- **24 hours:** a tappable wheel of the next 24 hours, with today's morning, afternoon, evening and overnight under it. On top, the best times outside today, tomorrow and this weekend, and the jobs around the house that the weather calls for, to tick off
- **5 days:** highs, lows, chance and inches of rain and snow, and an icon for each activity that fits the day (a dashed edge means a forecast it needs stops before then), with the next 96 hours of air quality, rain, snow, temperature and wind as lines and bars
- **7 days:** every part of every day, with small icons at the end for what fits it
- **Radar:** the real picture now, then a forecast picture for each of the next 6 hours
- **Sky:** the Moon tonight, its place in its orbit and the next five weeks, then the night sky over your place, turned to the way you face
- **My page:** every part in one scroll, in your own order
- **Warnings:** a bar on every tab when the National Weather Service has one out for your place, or when the air quality forecast goes over 100

Sections with an arrow fold, all in the same way, and stay as you leave them. The i at the top right of each page says what its parts mean.

Hold "Edit this page" for 2 seconds to turn parts on or off, and on My page to move them. Settings can hide those buttons (Edit is then beside each tab's name there) and move My page to the first tab. Settings holds light or dark, rain and snow amounts, the activities and their limits, the house jobs and theirs, the temperature words, colors and starting degrees, and which tabs show. These choices are remembered on your device.

Add `#radar`, `#sky`, `#my`, `#5` or `#7` to the address to open that tab.

Forecasts come from the National Weather Service (weather.gov). Places in the United States only. Zip codes are looked up in a list that comes with the app (`zips/`, one small file for each first digit) and town names with Open-Meteo. The places you add are remembered on your device. "Use my location" is rounded to about half a mile and kept on your device. It goes to weather.gov, rounded to about 7 miles to Open-Meteo for the air quality, and in cold weather to Open-Meteo and the Regional Climate Centers for the snow on the ground (switch Skiing off to stop that). Radar pictures, real and forecast (the HRRR model), come from Iowa State University's Mesonet, which sees which part of the map you load. The sky is worked out on your device.

The inches under each percent on the 24 hours tab are for that part of the day. Rain and snow amounts come from weather.gov, usually for six hours at a time. Its water amount counts melted snow, so the app takes the snow back out (ten inches of snow to one of water) to show the rain. Some of its offices give a full week and some only about three days; a dash means no amount yet. Days run from midnight to midnight, and today counts only the hours left.

The big number in the middle of the wheel is measured: the newest reading from the closest weather.gov station within 12 miles, no more than 90 minutes old and at about the same height as your place. The line under the wheel says when and how far away. Without such a reading the number is the forecast for this hour, and the line says so. Everything else is the forecast. Temperatures are weather.gov's own. "Feels like" is worked out in `src/core.js`: the wind chill formula up to 50 degrees (wind over 3 mph), easing to 3 off by 80 in wind over 7 mph; up to 5 on for daytime sun over freezing, less with cloud; and humidity from 50 degrees, becoming the National Weather Service heat index at 80.

The best times outside are the longest stretch of each day that meets the Walking limits, and the weekend line compares Saturday, Sunday and the days before. The seven jobs are in `src/plan.js`: salt before at least 1 inch of snow or freezing rain, clearing it afterward, a dripping faucet at 5 degrees or below, mowing before rain, skipping the sprinklers after a quarter inch, tying things down for gusts of 35 mph, and painting on a mild day with two dry days before it and one after. Settings can turn each one off and change those limits, and one switch there hides the whole list on every screen and keeps those choices. A job you tick off stays away until that spell of weather is over, on this device only.

**Add your own.** Settings > Activities and Settings > House and yard jobs both have two buttons. "Duplicate one" copies something already on your list, with its limits, for you to change. "Add more" opens one pop-up for jobs and activities: Make your own on top, then a ready-made list (`src/own.js`), each with its rule in a line, to add as it is or change first. A job of your own can wait for a stretch of good weather (with dry hours before or after it, or rain to follow), go with rain, snow, wind, cold, heat or thunderstorms (before, during, after, or hold off), or watch for a dry spell. The pop-up says what a setting would do with this week's forecast. Up to 30 of each, kept on your device.

**Share them.** "Share" makes a link and a code that hold only the names, icons and limits you pick: no place, nothing else. The other device shows what is in it and asks before adding anything, keeps what is already there, and accepts only known fields within their limits. An app installed on an iPhone home screen does not open links, so paste the code there under Add more.

The ten activities and their starting limits are in `src/doing.js`, and each person can change them in Settings. One switch there hides all the icons on every screen and keeps those choices. Every limit has to hold for a few hours in a row. All need daylight except stargazing, which needs full dark, little cloud and little moonlight. Thunderstorms, official storm warnings and air quality over 100 rule everything out. Skiing needs at least 4 inches on the ground with no more than half of the deepest snow of the last 5 days gone. The inches are the middle reading of the five nearest weather stations within 16 miles (from the Regional Climate Centers' ACIS service), carried forward with the change Open-Meteo forecasts, or Open-Meteo's estimate alone where no station measures. Nothing here knows about waves, water temperature, ice, trails or lifts.

Air quality is the U.S. index, 0 to 500, from the Copernicus Atmosphere Monitoring Service (CAMS) through [Open-Meteo](https://open-meteo.com/) (CC BY 4.0, free for non-commercial use): one number for each area about 28 miles wide, so it can miss smoke from something close by.

The app opens from the copy on your device, with your last forecast and its age, while the new one loads. A new version of the app is fetched at the same time and shows the next time you open it.

To change the app, edit the files in `src/`, then run `python3 build.py`.

The embedded font is Carlito, under the SIL Open Font License.
