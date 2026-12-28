async function checkAlerts() {
  const p = here(),
    k = p && id(p);
  if (!p || SNAP || asking == k) return;
  asking = k;
  const o = S.al[k] || { L: [], at: 0 },
    slow = setTimeout(() => {
      alLate = k;
      draw();
    }, LATE);
  try {
    S.al[k] = {
      L: alertList(
        await get(
          `https://api.weather.gov/alerts/active?point=${+(+p.lat).toFixed(4)},${+(+p.lon).toFixed(4)}`
        )
      ),
      at: Date.now()
    };
  } catch (e) {
    S.al[k] = { ...o, err: 1, ef: (o.err ? o.ef || 1 : 0) + 1, et: Date.now() };
  }
  clearTimeout(slow);
  if (alLate == k) alLate = '';
  if (asking == k) asking = '';
  if (S.places.some(x => id(x) == k)) save();
  else delete S.al[k];
  draw();
}
