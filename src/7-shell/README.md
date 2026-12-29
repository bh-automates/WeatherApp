# 7 Shell: saved settings, refreshing, taps, start-up

- **Reads:** what is saved on the device, the clock, and what the reader taps.
- **Writes:** the saved settings (`state`), the forecast now on screen (`shownModel`), and the page itself.
- **Checked by:** the twelve tap checks, "damaged saved data", "a forecast that can't be drawn", "retries slow down" and "a second open uses the kept address" in `tools/check.py`.

The files run in number order while the page loads. `9-start.js` starts the app and stays last.

| File | What it does |
| --- | --- |
| `1-saved.js` | Reads what is saved into `state`, falls back to defaults for anything damaged, and saves it again |
| `2-refresh.js` | Decides when each service is asked again |
| `3-radar-player.js` | Loads radar and map pictures and plays the frames |
| `4-draw.js` | Draws the page, and shows a message with Try again if drawing fails |
| `5-taps.js` | Holds, drags, swipes and moving between tabs |
| `5-taps-on-buttons.js` | The table of what each button does, one row per kind of button, tried in order |
| `6-look.js` | Light or dark, full screen, and the small pop-up notes |
| `7-places.js` | Adding a place and using your location |
| `8-share-and-install.js` | The share picture, share codes, the install prompt and Check for update |
| `9-start.js` | One named function for each thing wired at start-up (keys, forms, taps, timers), then `startApp`, which runs them in order |
