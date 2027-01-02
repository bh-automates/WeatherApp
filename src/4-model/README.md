# 4 Model: build the one forecast every tab reads

- **Reads:** clean records (stage 2) and tables (stage 3).
- **Writes:** `buildModel()` in `forecast.js` builds the one dataset. The one on screen is kept in `shownModel`, and functions take it as `model`. The other files add to it or answer questions about it.
- **Checked by:** "every tab has something on it" and "every tab opens whole at every hour of the day" in `tools/check.py`.

Nothing here draws. A formula belongs here, not in a part.

| File | What it works out |
| --- | --- |
| `forecast.js` | The dataset itself: hours, days, parts of the day, feels-like, sun times, sums |
| `now.js` | The temperature now, corrected by what nearby stations measured |
| `astronomy.js` | Where the Sun, Moon, planets and stars are, and when the Moon is up over the next 24 hours |
| `activities.js` | Which hours suit each activity |
| `lake-ice.js` | How thick the lake ice has grown by estimate, whether a thaw holds it back, and which rung of the ladder it has reached |
| `coast.js` | Tides and surf for now: the next high and low, the waves and water, beach warnings in force, which tides fall in daylight, the nights to shade, and each day's waves for the 5 days tab |
| `statuses.js` | On the water (what the wind allows, and until when), Heat (the hours at each level), Dry ground (how full the bucket is) |
| `house-jobs.js` | Which house and yard jobs are due, and when |
| `own-items.js` | The same for a reader's own activities and jobs, and the sentences that describe them |
| `pressure.js` | Pressure now and its trend |
| `clouds.js` | Which clouds are overhead |
| `air.js` | When the air is unhealthy |
| `snow.js` | Snow on the ground |
| `second-week.js` | Days 8 to 14, and the 14 rows of the 14-day table |
| `ice.js` | The app's own guess at ice |
| `geo.js` | Distance and direction between two points, and the nearest city |
