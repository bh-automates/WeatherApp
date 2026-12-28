# 6 Pages: tabs, Settings, About, the tour

- **Reads:** parts (stage 5) and what is saved (stage 7).
- **Writes:** whole screens made of parts.
- **Checked by:** "every tab has something on it" and "bands change, save and reset" in `tools/check.py`.

| File | What it arranges |
| --- | --- |
| `tabs.js` | Which parts each tab shows. `view` builds a screen in steps, with one layout function for each screen shape (`phoneView`, `sideView`, `deskView`), one for each tab on each shape (`phone24Hours`, `sideRadar`, `deskSky` and so on) and one for My page |
| `settings.js` | The Settings sheet, its editors, and the functions that apply a change made there |
| `own-items.js` | The pages for adding your own activities and jobs |
| `places.js` | The add-a-place form |
| `about.js` | The i on each part, and Sources |
| `tour.js` | The welcome and the tour |
