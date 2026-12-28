async function fetchNormals(p) {
  const k = placeKey(p),
    D = state.data[k],
    d = inTimeZone(D.tz)(nowMs()).d,
    md = d.slice(5),
    ask = (u, o) =>
      getJson(`https://data.rcc-acis.org/${u}?params=${encodeURIComponent(JSON.stringify(o))}`, 3e4, 2),
    el = D.el == null ? null : D.el * 3.28084;
  let L = (state.norm[k] || {}).st;
  if (!L) {
    const la = roundToTenth(p.lat),
      lo = roundToTenth(p.lon),
      w = 0.9 / Math.cos((la * Math.PI) / 180);
    L = (
      (
        await ask('StnMeta', {
          bbox: [lo - w, la - 0.9, lo + w, la + 0.9].map(x => x.toFixed(1)).join(','),
          elems: [{ name: 'maxt' }],
          meta: ['name', 'll', 'elev', 'sids', 'valid_daterange']
        })
      ).meta || []
    )
      .filter(
        m =>
          m.ll &&
          m.valid_daterange &&
          m.valid_daterange[0][0] &&
          +d.slice(0, 4) - +m.valid_daterange[0][0].slice(0, 4) >= 50 &&
          Date.parse(d) - Date.parse(m.valid_daterange[0][1]) < 120 * 864e5 &&
          (el == null || m.elev == null || Math.abs(m.elev - el) <= 700)
      )
      .map(m => ({
        s: m.sids[0],
        n: stnName(m.name),
        mi: Math.round(milesBetween(p.lat, p.lon, m.ll[1], m.ll[0])),
        y: +m.valid_daterange[0][0].slice(0, 4)
      }))
      .filter(m => m.mi <= 60)
      .sort((a, b) => a.mi - b.mi)
      .slice(0, 5);
  }
  for (let i = 0; i < L.length; i++) {
    const s = L[i],
      el2 = (n, x) => ['maxt', 'mint'].map(q => ({ name: q, interval: 'dly', ...x(q) })),
      n = (
        await ask('StnData', { sid: s.s, date: d, elems: el2(0, () => ({ normal: '1' })), meta: ['name'] })
      ).data[0]
        .slice(1)
        .map(v => parseFloat(v));
    if (n.some(v => !Number.isFinite(v))) continue;
    const r = (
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
      ).smry.map(x => {
        while (Array.isArray(x && x[0])) x = x[0];
        return x || [];
      }),
      R = r.map(x => [parseFloat(x[0]), +String(x[1]).slice(0, 4)]);
    if (R.some(x => !Number.isFinite(x[0]))) continue;
    return {
      st: [s, ...L.filter(x => x != s)],
      v: { d, n: s.n, mi: s.mi, y: s.y, nh: Math.round(n[0]), nl: Math.round(n[1]), rh: R[0], rl: R[1] }
    };
  }
  return { st: L, v: { d, none: 1 } };
}
