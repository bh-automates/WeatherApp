// pressure and cloud ahead as one record, hour by hour from the hour it is now (ms): pressure, cloud at three
// heights, and the rain or snow of the hour that follows
function cleanPressureAndCloud(answer, ms) {
  const h = answer.hourly,
    T = h.time.map(x => Date.parse(x + 'Z'));
  let i0 = 0;
  while (i0 + 1 < T.length && T[i0 + 1] <= ms) i0++;
  const t = T[i0],
    o = { t, h: [], p: [], lo: [], md: [], hi: [], r: [] };
  if (!(t > 0)) throw new Error('no times');
  for (let i = i0; i < T.length; i++) {
    o.h.push(Math.round((T[i] - t) / 36e5));
    o.p.push(h.pressure_msl[i] ?? null);
    o.lo.push(h.cloud_cover_low[i] ?? null);
    o.md.push(h.cloud_cover_mid[i] ?? null);
    o.hi.push(h.cloud_cover_high[i] ?? null);
    o.r.push(h.precipitation[i + 1] ?? 0);
  }
  if (!o.p.some(v => v != null)) throw new Error('no pressure');
  return o;
}
