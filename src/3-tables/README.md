# 3 Tables: bands, colours, words, lists, limits, defaults

- **Reads:** nothing.
- **Writes:** named tables, and the small functions that look a value up in them or check a table a reader saved.
- **Checked by:** "bands change, save and reset" and "damaged saved data" in `tools/check.py`.

Top-level names are written in full here and in every stage (`DEFAULT_TEMP_BANDS`, `WIND_STARTS`, `HOURS_AHEAD`). A number or word that decides a colour, a step, a label or a limit belongs here, once. Files are joined in
name order, so a table built from another table must sort after it (`icons.js` after `activities.js` and `house-jobs.js`).

| File | What it holds |
| --- | --- |
| `bands.js` | Temperature, wind, cloud, UV and air bands, their colours, and how a value finds its band |
| `words.js` | Compass points and day names |
| `limits.js` | How old a reading may be, how far ahead to look, and similar limits |
| `parts.js` | The list of parts and tabs, the charts and how they group |
| `icons.js` | Every icon |
| `activities.js` | The ready-made activities and their limits |
| `app-link.js` | The app's address, for sharing it, and that address as a finished QR code. `python3 tools/qr.py` writes the QR code |
| `lake-ice.js` | Every number the lake ice estimate uses and why, the ladder of what the ice has to carry, and its small print |
| `coast.js` | Tides and surf: how near a tide station has to be, the words for wave sizes, the beach warnings it names, how low the sun stands at sunrise |
| `statuses.js` | The local statuses under Best times outside: their names, the wind ladder of On the water, the heat levels, the bucket of Dry ground, and their small print |
| `house-jobs.js` | The ready-made house and yard jobs and their limits |
| `own-items.js` | The rules and the ready-made library for a reader's own activities and jobs |
| `sky.js` | Stars, constellations, planets, Moon phase names and the Moon's explanations |
| `clouds.js` | Cloud kinds and their words |
| `cities.js` | Cities shown on the maps, and state names |
| `services.js` | The services credited in About |
| `version.js` | The app's version, one line. `build.py --publish` writes it; never edit it by hand |
