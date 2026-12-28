async function fetchNormals(place) {
  const key = placeKey(place),
    D = state.data[key],
    d = inTimeZone(D.tz)(nowMs()).d,
    md = d.slice(5),
    ask = (u, o) =>
      getJson(`https://data.rcc-acis.org/${u}?params=${encodeURIComponent(JSON.stringify(o))}`, 3e4, 2),
    el = D.el == null ? null : D.el * 3.28084;
  let L = (state.norm[key] || {}).st;
  if (!L) {
    const la = roundToTenth(place.lat),
      lo = roundToTenth(place.lon),
      w = 0.9 / Math.cos((la * Math.PI) / 180);
    L = cleanNormalStations(
      await ask('StnMeta', {
        bbox: [lo - w, la - 0.9, lo + w, la + 0.9].map(x => x.toFixed(1)).join(','),
        elems: [{ name: 'maxt' }],
        meta: ['name', 'll', 'elev', 'sids', 'valid_daterange']
      }),
      place,
      d,
      el
    );
  }
  for (let i = 0; i < L.length; i++) {
    const s = L[i],
      el2 = (n, x) => ['maxt', 'mint'].map(q => ({ name: q, interval: 'dly', ...x(q) })),
      n = cleanDailyNormals(
        await ask('StnData', { sid: s.s, date: d, elems: el2(0, () => ({ normal: '1' })), meta: ['name'] })
      );
    if (n.some(v => !Number.isFinite(v))) continue;
    const R = cleanRecords(
      await ask('StnData', {
        sid: s.s,
        sdate: 'por',
        edate: 'por',
        elems: el2(0, q => ({
          smry: [{ reduce: q == 'maxt' ? 'max' : 'min', add: 'date' }],
          smry_only: 1,
          groupby: ['year', md, md]
        })),
        meta: ['name']
      })
    );
    if (R.some(x => !Number.isFinite(x[0]))) continue;
    return {
      st: [s, ...L.filter(x => x != s)],
      v: { d, n: s.n, mi: s.mi, y: s.y, nh: Math.round(n[0]), nl: Math.round(n[1]), rh: R[0], rl: R[1] }
    };
  }
  return { st: L, v: { d, none: 1 } };
}
