const hourAxis = (H, W, Hh, y0 = 6) =>
  H.map((x, i) =>
    x.h % 12 == 0 && i > 3 && i < HOURS_AHEAD - 3
      ? `<path class="gl" d="M${(i / (H.length - 1)) * W} ${y0}V${Hh}"/><text ` +
        `x="${(i / (H.length - 1)) * W}" y="${Hh + 14}">${x.h ? 'Noon' : shortDay(x.d)}</text>`
      : ''
  ).join('');
const airHead = H => {
  const n = H[0];
  return n && n.air != null
    ? `<span><b class="ki">${n.air}</b> now, ${airBandOf(n.air)[1].toLowerCase()}</span>`
    : '';
};
const peakAirHour = H => H.reduce((a, x, i) => (x.air != null && (a < 0 || x.air > H[a].air) ? i : a), -1);
// a line over the index's own bands; hours without a number are marked as not given, and no answer at all is
// said out loud
function airCurve(model, W = 360, Hh = 84) {
  const hours = model.H.slice(0, HOURS_AHEAD),
    p = peakAirHour(hours);
  if (p < 0)
    return model.airErr ? '<div class="cv"><h3>Air quality<span>no answer right now</span></h3></div>' : '';
  const n = hours.length,
    top = Math.max(122, hours[p].air * 1.18),
    X = i => (i / Math.max(n - 1, 1)) * W,
    Y = v => Hh - (v / top) * (Hh - 6),
    f = v => v.toFixed(1),
    runs = [];
  let r = null;
  hours.forEach((x, i) => {
    if (x.air == null) r = null;
    else {
      if (!r) runs.push((r = []));
      r.push([X(i), Y(x.air)]);
    }
  });
  const last = hours.reduce((a, x, i) => (x.air == null ? a : i), 0),
    end = last < n - 1 ? X(last) : W,
    px = Math.max(Math.min(X(p), end - 14), 14),
    up = Y(hours[p].air) - 6,
    py = up < 15 ? Y(hours[p].air) + 16 : up,
    P = runs.flat();
  const B = AIR_BANDS.map((b, i) => ({
    n: b[1],
    c: b[2],
    a: i ? b[0] - 1 : 0,
    z: AIR_BANDS[i + 1] ? AIR_BANDS[i + 1][0] - 1 : 500
  }))
    .filter(b => b.a < top)
    .map(b => ({ ...b, y0: Math.max(Y(b.z), 6), y1: Y(b.a) }));
  // each band's name goes in whichever corner of it the line and the number leave free
  const free = (x0, x1, y) =>
    !P.some(q => q[0] > x0 - 3 && q[0] < x1 + 3 && q[1] > y - 13 && q[1] < y + 5) &&
    !(px + 14 > x0 && px - 14 < x1 && Math.abs(py - y) < 14);
  const name = b => {
    const w = b.n.length * 6 + 4;
    if (b.y1 - b.y0 < 13) return '';
    const at = [
      [4, b.y0 + 11],
      [4, b.y1 - 3.5],
      [end - w - 4, b.y0 + 11],
      [end - w - 4, b.y1 - 3.5]
    ];
    if (!b.a) at.unshift(at.splice(1, 1)[0]);
    const s = at.find(q => free(q[0], q[0] + w, q[1]));
    return s ? `<text class="bn" x="${f(s[0])}" y="${f(s[1])}">${b.n}</text>` : '';
  };
  return (
    `<div class="cv"><h3>Air quality${airHead(hours)}</h3><svg viewBox="0 0 ${W} ${Hh + 18}" role="img" ` +
    `aria-label="Air quality, next ${HOURS_AHEAD} hours, ` +
    (`highest ${hours[p].air}, ${airBandOf(hours[p].air)[1].toLowerCase()}">` +
      B.map(
        b =>
          `<rect class="ab0" x="0" y="${f(b.y0)}" width="${f(end)}" height="${f(b.y1 - b.y0)}" fill="${b.c}"/>`
      ).join('') +
      `` +
      (W - end < 12
        ? ''
        : `<rect class="nay" x="${f(end)}" y="6" width="${f(W - end)}" height="${Hh - 6}" rx="4"/>` +
          (W - end < 80 ? '' : `<text x="${f((end + W) / 2)}" y="${f(Hh / 2 + 8)}">Not given yet</text>`)) +
      `${hourAxis(hours, W, Hh)}${B.map(name).join('')}` +
      runs.map(q => `<path class="ka li" d="M${q.map(z => z.map(f).join(' ')).join('L')}"/>`).join('') +
      `<text `) +
    `class="pk" x="${f(px)}" y="${f(py)}">${hours[p].air}</text></svg></div>`
  );
}
