async function fetchAlerts() {
  const p = placeNow(),
    k = p && placeKey(p);
  if (!p || PREVIEW_SNAPSHOT || asking == k) return;
  asking = k;
  const o = state.al[k] || { L: [], at: 0 },
    slow = setTimeout(() => {
      alLate = k;
      draw();
    }, LATE_AFTER_MS);
  try {
    state.al[k] = {
      L: alertList(
        await getJson(
          `https://api.weather.gov/alerts/active?point=${+(+p.lat).toFixed(4)},${+(+p.lon).toFixed(4)}`
        )
      ),
      at: Date.now()
    };
  } catch (e) {
    state.al[k] = { ...o, err: 1, ef: (o.err ? o.ef || 1 : 0) + 1, et: Date.now() };
  }
  clearTimeout(slow);
  if (alLate == k) alLate = '';
  if (asking == k) asking = '';
  if (state.places.some(x => placeKey(x) == k)) saveState();
  else delete state.al[k];
  draw();
}
