// weather.gov gives each place the address of its forecast. That address is asked for once and kept for a week, which halves the requests for a forecast.
// It is asked for again when weather.gov no longer knows it, can't be read, or has failed three times in a row
async function load(p) {
  const k = id(p),
    ask = async () => {
      const pt = (await get(`https://api.weather.gov/points/${(+p.lat).toFixed(4)},${(+p.lon).toFixed(4)}`))
          .properties,
        c = pt.relativeLocation && pt.relativeLocation.properties;
      return (S.grid[k] = {
        u: pt.forecastGridData,
        tz: pt.timeZone,
        city: c ? `${c.city}, ${c.state}` : '',
        at: Date.now()
      });
    };
  let g = S.grid[k],
    grid,
    fresh;
  const kept =
    !!g &&
    typeof g.u == 'string' &&
    g.u.startsWith('https://api.weather.gov/gridpoints/') &&
    typeof g.tz == 'string' &&
    Date.now() - g.at < 7 * 864e5;
  if (!kept) g = await ask();
  try {
    grid = await get(g.u);
  } catch (e) {
    if (!kept) throw e;
    if (!e.stop) {
      if (fail.k == k && fail.n > 1) delete S.grid[k];
      throw e;
    }
    delete S.grid[k];
    g = await ask();
    grid = await get(g.u);
  }
  try {
    fresh = hoursFrom(grid, g.tz);
  } catch (e) {
    delete S.grid[k];
    throw e;
  }
  const tz = g.tz;
  if (!fresh.length) {
    delete S.grid[k];
    throw new Error('empty');
  }
  // keep the last two days that weather.gov has already dropped, from the last copy on this device: today’s earlier hours, and snow that has just ended
  const old = S.data[id(p)],
    first = fresh[0].ms,
    keep = old ? old.hours.filter(x => x.ms < first && x.ms > Date.now() - 48 * 36e5) : [];
  return {
    hours: keep.concat(fresh),
    f0: first,
    el: ((grid.properties || {}).elevation || {}).value ?? null,
    tz,
    lat: +p.lat,
    lon: +p.lon,
    at: Date.now(),
    city: g.city || ''
  };
}
