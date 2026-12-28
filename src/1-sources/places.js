let placesFound = [];
async function findPlaces(q) {
  if (/^\d{5}$/.test(q)) {
    // zip codes come from the app's own list, one small file for each first digit: the other four digits,
    // then the place in hundredths of a degree
    const r = await fetch(`zips/${q[0]}.bin`);
    if (!r.ok) throw new Error(r.status);
    const D = new DataView(await r.arrayBuffer()),
      n = +q.slice(1);
    for (let i = 0; i < D.byteLength; i += 6)
      if (D.getUint16(i) == n)
        return [{ zip: q, name: '', lat: D.getInt16(i + 2) / 100, lon: D.getInt16(i + 4) / 100 }];
    throw Object.assign(new Error('no zip'), { stop: 1 });
  }
  const [town, st] = q.split(',').map(x => x.trim()),
    r = await getJson(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(town)}&count=20&language=en&format=json&countryCode=US`
    );
  return (r.results || [])
    .filter(
      x =>
        /^PPL/.test(x.feature_code) &&
        (!st ||
          x.admin1.toLowerCase().startsWith(st.toLowerCase()) ||
          STATE_NAMES[st.toUpperCase()] == x.admin1)
    )
    .slice(0, 5)
    .map(x => ({
      zip: '',
      name: `${x.name}, ${Object.keys(STATE_NAMES).find(k => STATE_NAMES[k] == x.admin1) || x.admin1}`,
      county: x.admin2 || '',
      lat: x.latitude,
      lon: x.longitude
    }));
}
