// snow on the ground: what stations and volunteers nearby measured each morning, and a computer forecast of
// how it changes from there
const inchesFromReport = v => (/^T/.test(v) ? 0 : /^\d/.test(v) ? parseFloat(v) : null);
function stationsFrom(j, p) {
  // the middle one of the five nearest that have measured in the last three days; a missed day keeps the
  // reading before it
  const C = (j.data || [])
    .filter(s => s.meta && s.meta.ll)
    .map(s => ({
      mi: Math.hypot((s.meta.ll[0] - p.lon) * Math.cos((p.lat * Math.PI) / 180), s.meta.ll[1] - p.lat) * 69,
      v: s.data.map(d => inchesFromReport(String(Array.isArray(d) ? d[0] : d)))
    }))
    .filter(s => s.mi <= 16 && s.v.slice(-3).some(x => x != null))
    .sort((a, b) => a.mi - b.mi)
    .slice(0, 5);
  if (!C.length) return null;
  const last = Math.max(...C.map(s => s.v.reduce((a, x, i) => (x == null ? a : i), 0)));
  C.forEach(s => {
    let k = null;
    s.v = s.v.map(x => (x == null ? k : (k = x)));
  });
  return {
    n: C.length,
    last,
    v: C[0].v.map((_, i) => {
      const a = C.map(s => s.v[i])
        .filter(x => x != null)
        .sort((x, y) => x - y);
      return a.length ? (a[(a.length - 1) >> 1] + a[a.length >> 1]) / 2 : null;
    })
  };
}
