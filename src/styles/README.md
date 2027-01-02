# Styles: how everything looks

Five files, joined in number order. The order decides which rule wins when two rules fit the same thing, so the
files keep their numbers and rules are not moved between them.

| File | What it styles |
| --- | --- |
| `1-wheel-days-and-base.css` | The page itself, the wheel, today, the 5 days, the 7 days, the charts |
| `2-moon-sky-radar-alerts.css` | The Moon, the night sky, radar and alerts |
| `3-activities-jobs-settings.css` | Activities, house jobs, Settings and its editors, the pop-up notes |
| `4-tour.css` | The welcome and the tour |
| `5-pressure-map-clouds.css` | Pressure, wind, UV, normals, the weather map and clouds |

## Changing how something looks

1. Find the class in the part's script file (`class="..."` in `src/5-parts` or `src/6-pages`).
2. Search the style files for that class. Change the rule that wins, or add one after it.
3. Prove what changed: `python3 tools/screens.py pictures before/` first, then again into `after/`, then
   `compare-pictures`. It lists exactly which of the 144 pictures differ.

## Where each part's rules are

The number is the style file, with how many of its rules belong to the part. The classes are the part's most used.

| Part (its script file) | Style files | Its main classes |
| --- | --- | --- |
| `about` | `3` (14), `5` (3) | `.ti` `.ab` `.mtop` `.skyv` `.say` |
| `activities` | `3` (18), `5` (13) | `.ga` `.gA` `.v7` `.grid` `.d5` |
| `air` | `3` (1) | `.ki` |
| `alerts` | `2` (15) | `.alert` `.al` `.w2` `.w1` `.w3` |
| the page itself | `1` (9) |  |
| `charts` | `1` (8) | `.ar0` `.kc` `.li` `.kd` `.cv` |
| `clouds` | `5` (64) | `.nt` `.skr` `.fs` `.skt` `.csc` |
| `five-days` | `1` (25), `3` (2), `5` (1) | `.c` `.bar` `.cols` `.rn` `.snw` |
| `house-jobs` | `3` (25) | `.la` `.jb` `.band` `.tick` `.undo` |
| `lake-ice` | `5` (29) | `.icj` `.lad` `.rg` `.lil` `.lic` `.liw` `.bad` |
| `moon` | `2` (36), `1` (1), `3` (1), `5` (1) | `.cal` `.moonv` `.mtop` `.orbit` `.nx` |
| `normals` | `5` (4) | `.nrm` `.td` `.nb0` `.nb1` |
| `now` | `3` (3) | `.say` `.adj` |
| `numbers` | `5` (6) | `.tl` `.tls` |
| `own-items` | `3` (45) | `.own` `.pk1` `.mk1` `.rb` `.aci` |
| `places` | `1` (6), `4` (1) | `.add` `.hi` `.wf` |
| `pressure` | `5` (8) | `.bar0` `.ln0` `.dots` `.kp` `.li` |
| `radar` | `2` (13), `5` (3) | `.leg` `.mt0` `.ln` `.miss` `.map` |
| `settings` | `1` (32), `3` (14), `2` (1) | `.be` `.ar1` `.tg` `.fin` `.bx` |
| `seven-days` | `5` (84), `1` (21), `3` (13) | `.grid` `.gA` `.dUV` `.shp` `.ga` `.dsw` `.g14` |
| shared by several parts | `1` (92), `3` (38), `2` (25), `5` (15) | `.cv` `.map` `.fs` `.sk` `.fr` |
| `sky-dome` | `2` (20), `5` (8) | `.fc` `.ups` `.dw` `.ccb` `.chips` |
| `tabs` | `1` (59), `2` (19), `5` (13), `3` (5) | `.ed` `.radv` `.my` `.edb` `.skyv` |
| `today` | `1` (33), `5` (28), `2` (2) | `.big4` `.p` `.T` `.m` `.hm` |
| `tour` | `4` (45), `5` (1) | `.ts` `.tn` `.wf` `.tour` `.si` |
| `uv` | `5` (3) | `.nw` `.uvs` `.bn` |
| `weather-map` | `5` (33) | `.satm` `.fk0` `.lay` `.hl0` `.dys` |
| `wheel` | `1` (28) | `.wheel` `.cor` `.wi` `.hit` `.mid` |
| `wind` | `5` (6) | `.wcp` `.gsh` `.kw` `.gst` `.wa` |

## Why this is not one file per part

It was tried on 28 December 2026. Sorting the 907 rules into a file for each part changes their order. The
pictures caught one difference, on the form for your own activity, and a search of the rules found others the
pictures cannot show, such as the outline a button gets from the keyboard. Until those states can be checked
too, the five files stay as they are.
