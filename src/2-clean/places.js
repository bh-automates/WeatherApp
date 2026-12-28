// up to five towns from the search, kept when the state matches what was typed (st), each with its state's letters
function cleanPlaces(r, st) {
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
