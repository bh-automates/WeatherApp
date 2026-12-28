// a failed request is tried again after a moment. A "too many requests" answer (429) waits as long as the
// service asks, at least 5 seconds: weather.gov's limit clears in about that long
const getJson = async (u, ms = 15e3, tries = 3) => {
  for (let i = 0; ; i++) {
    const c = new AbortController(),
      t = setTimeout(() => c.abort(), ms);
    let wait = 700 * (i + 1);
    try {
      const r = await fetch(u, { signal: c.signal });
      if (r.ok) return await r.json();
      if (r.status == 404) throw Object.assign(new Error('not found'), { stop: 1 });
      if (r.status == 429) wait = Math.min(Math.max((+r.headers.get('retry-after') || 0) * 1e3, 5e3), 15e3);
      throw new Error(r.status);
    } catch (e) {
      if (e.stop || i >= tries - 1) throw e;
      await new Promise(z => setTimeout(z, wait));
    } finally {
      clearTimeout(t);
    }
  }
};
// ---- when a service keeps failing, the app asks it less often: the forecast after 1, 2, 5 and then every 10
// minutes, warnings after 1, 2 and then every 4.5.
// A tap on refresh, another place or coming back online asks at once ----
const forecastFailure = { k: '', n: 0, at: 0 },
  isBackingOff = (n, at, W) => n > 0 && nowMs() - at < W[Math.min(n, W.length) - 1] * 6e4 - 5e3;
// the weather stations near a place: asked for once, and shared by the parts that need them
const stationLookups = {},
  stationsNear = place =>
    stationLookups[placeKey(place)] ||
    (stationLookups[placeKey(place)] = getJson(
      `https://api.weather.gov/points/${(+place.lat).toFixed(4)},${(+place.lon).toFixed(4)}/stations`
    )
      .then(j =>
        j.features.map(f => ({
          id: f.properties.stationIdentifier,
          mi: f.properties.distance.value / 1609.34,
          el: (f.properties.elevation || {}).value ?? null
        }))
      )
      .catch(e => {
        delete stationLookups[placeKey(place)];
        throw e;
      }));
