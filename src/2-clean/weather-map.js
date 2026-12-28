// the Weather Prediction Center's analysis, drawn by its forecasters every three hours and sent as text:
// pressures in millibars, places in tenths of a degree
const latLonFromCode = s =>
  s.length >= 6 ? [+s.slice(0, 3) / 10, -s.slice(3) / 10] : [+s.slice(0, 2), -s.slice(2)];
function readFrontsBulletin(t, issued) {
  const v = t.match(/VALID (\d\d)(\d\d)(\d\d)Z/);
  if (!v) return null;
  const y = new Date(issued).getUTCFullYear() - (v[1] == '12' && new Date(issued).getUTCMonth() == 0 ? 1 : 0),
    R = [];
  for (const l of t.slice(t.indexOf('VALID')).split(/\r?\n/)) {
    if (/^[A-Z]/.test(l)) R.push(l.trim());
    else if (/^\s*\d/.test(l) && R.length) R[R.length - 1] += ' ' + l.trim();
  }
  const hl = k => {
    const a = (R.find(x => x.startsWith(k)) || '').split(/\s+/).slice(1),
      o = [];
    for (let i = 0; i + 1 < a.length; i += 2)
      if (/^\d{3,4}$/.test(a[i]) && /^\d{4,7}$/.test(a[i + 1]))
        o.push({ p: +a[i], ll: latLonFromCode(a[i + 1]) });
    return o;
  };
  const o = {
    ms: Date.UTC(y, v[1] - 1, +v[2], +v[3]),
    H: hl('HIGHS'),
    L: hl('LOWS'),
    F: R.filter(x => /^(COLD|WARM|STNRY|OCFNT|TROF)/.test(x))
      .map(x => {
        const a = x.split(/\s+/);
        return {
          k: a[0],
          P: a
            .slice(1)
            .filter(s => /^\d{4,7}$/.test(s))
            .map(latLonFromCode)
        };
      })
      .filter(f => f.P.length > 1)
  };
  return o.H.length + o.L.length ? o : null;
}
// the next days, from the same office's national forecast chart. No pressures on these
const frontKind = s =>
  /cold/i.test(s)
    ? 'COLD'
    : /warm/i.test(s)
      ? 'WARM'
      : /station/i.test(s)
        ? 'STNRY'
        : /occl/i.test(s)
          ? 'OCFNT'
          : 'TROF';
