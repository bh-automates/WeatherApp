# Weather app: the map

A weather page for one or more places: a 24-hour wheel, 5 days, 7 days, radar, the sky and a page of your own.
It is one web page with no server. The browser asks free weather services, keeps the answers on the device and
draws everything itself. GitHub Pages serves it from the top of this repo.

## Where everything lives

The code is in `src/`, in the order the data moves. Each folder has one job and a `README.md` that lists its files.

| Folder | Its one job | In workbook terms |
| --- | --- | --- |
| `src/1-sources/` | Ask each weather service | Data tables |
| `src/2-clean/` | Turn each answer into plain records | Cleaning steps |
| `src/3-tables/` | Bands, colours, words, lists, limits, defaults | Mapping and colour tables |
| `src/4-model/` | Build the one forecast every tab reads | The master tab |
| `src/5-parts/` | Draw one thing on screen each | Graph setup |
| `src/6-pages/` | Tabs, Settings, About, the tour | The dashboard |
| `src/7-shell/` | Saved settings, refreshing, taps, start-up | No equivalent |
| `src/styles/` | How everything looks | Formatting |
| `src/assets/` | Fonts, the Moon's face, the tour picture, the offline helper | |
| `tools/`, `docs/` | The saved checks and the screen comparison; how the app came to be | |
| Top of the repo | What GitHub Pages serves. Built, never edited by hand | |

## Where to go for a change

| To change | Go to |
| --- | --- |
| A band, colour, word, list or limit | `3-tables` |
| How a number is worked out | `4-model` |
| How one part looks | `5-parts`, and its rules in `styles` |
| What a tab, Settings or About holds | `6-pages` |
| What is saved, when it refreshes | `7-shell`. What a button does is a row in `7-shell/5-taps-on-buttons.js` |
| A new service | `1-sources` and `2-clean`. Read its terms first. Then add it to `ALLOWED` in `tools/check.py`, to `3-tables/services.js` and to the README |

## How the page is put together

- `build.py` joins the stage folders in number order, and the files inside each in name order, into one script.
- Order only matters while the page loads: a table built from another sorts after it, and `7-shell/9-start.js` stays last.
- Never edit `index.html`, `sw.js`, `manifest.webmanifest` or `version.json` at the top of the repo. Change `src/` and build.
- The version (a date and a letter, shown in Settings) is one line in `src/3-tables/version.js`. `build.py --publish` writes it by itself when the page has changed. Never edit it by hand.
- Write code to be read: short lines, full names, a comment that says why. Format with `npx prettier --write "src/[1-7]-*/*.js"`. Nothing shrinks it for the page.

## Commands

| Command | What it does |
| --- | --- |
| `python3 build.py` | Builds a draft into `dist/site`. Changes nothing live |
| `python3 build.py --publish` | Builds, gives the page a new version if it has changed, then copies it to the top of the repo |
| `python3 build.py --check` | Says whether the published files match `src/` |
| `python3 tools/check.py` | Runs every check in a real browser with made-up services (about 4 minutes) |
| `python3 tools/screens.py` | Records all 48 screens, or takes 144 pictures, and compares two sets: proof of what a change did and did not touch |

For any change: pull, change `src/`, build a draft and look at it, publish, run the checks, commit with one plain sentence that
says what changed for the reader, push to `main`, and wait for GitHub's run of the same checks.

## Known leftovers

- Inside functions only the forecast (`model`), the place, the hours and the place's key have full names; other names are short.
- `styles` is five files in a fixed order, not one per part. `src/styles/README.md` says where each part's rules are, and why.
