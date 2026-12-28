// inches at a time, and the deepest in the days before it. Measured where there are stations, carried on by
// the forecast's change
function groundAt(g, ms, back) {
  const F = t => (g.v ? (g.v[Math.round((t - g.t) / 36e5)] ?? null) : null),
    ref = g.s ? g.s0 + g.s.last * 864e5 : 0,
    base = g.s ? g.s.v[g.s.last] : null,
    f0 = g.s ? F(ref) : null;
  const at = t => {
    if (!g.s) return F(t);
    if (t <= ref) return g.s.v[Math.max(0, Math.round((t - g.s0) / 864e5))];
    const f = F(t);
    if (f == null || f0 == null) return base;
    return f >= f0 ? base + f - f0 : f0 > 0 ? (base * f) / f0 : base;
  };
  const now = at(ms);
  if (now == null) return null;
  let top = now;
  for (let k = 1; k <= back * 4; k++) {
    const v = at(ms - k * 216e5);
    if (v > top) top = v;
  }
  return { now, top };
}
const snowSay = (g, ms, back) => {
  const x = g && groundAt(g, ms, back);
  return !x
    ? ''
    : x.top < 0.5
      ? `No snow on the ground near you${g.s ? ', by the nearest weather stations' : ', by a computer estimate'}.`
      : `Near you: about ${x.now < 0.5 ? 'no snow' : Math.round(x.now) + ' in'} now, ${Math.round(x.top)} in ` +
        `at its deepest in the last ${back} ` +
        `days${g.s ? `, measured at ${g.s.n} weather station${g.s.n > 1 ? 's' : ''}` : ', by a computer estimate'}.`;
};
