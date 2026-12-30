const amountRow = (k, s) => {
  const A = AMOUNT_KINDS[k],
    on = s && s.v >= A.min,
    t = on && A.say(s.v);
  return `<div class="${A.row}${on ? ' on' : ''}">${on ? A.ic(13) + t + (s.part ? '+' : '') + (t == 'trace' ? '' : ' in') : !s || s.part ? '–' : '0 in'}</div>`;
};
// when nothing is coming, one line says so and how far the amounts reach. Snow is only named when it is cold
// enough to wonder
const noAmountNote = (D, ks) => {
  const cold = lowest(D.map(x => x.lo)) <= 40,
    L = ks.filter(k => D[0][k] && !D[0][k].part && (k == 'rain' || cold));
  if (!L.length) return '';
  let n = 0;
  while (n < D.length && L.every(k => D[n][k] && !D[n][k].part)) n++;
  return (
    `<p class="nosnow">${AMOUNT_KINDS[L[L.length - 1]].ic(14)}0 inches of ${L.join(' or ')} ` +
    `expected ${n == 1 ? 'today' : 'through ' + shortDay(D[n - 1].d)}</p>`
  );
};
// a day as a hill inside its bar, midnight to midnight, on the bars' own scale: its top is the bar's top (the
// high) and its foot the day's low. up(t): how many pixels tall a temperature is
// Hours come in whole degrees, so the steps are softened first. An hour nobody has, like the early ones on a
// place just added, stays level with the first that is known
function drawHill(model, x, up, h, fill) {
  const L = Array(25).fill(null);
  (model.src.early || []).forEach(([k, t]) => {
    if (x.d == model.nd) L[k] = t;
  });
  model.src.hours.forEach(q => {
    if (q.t == null) return;
    if (q.d == x.d) L[q.h] = q.t;
    else if (q.h == 0 && q.d == nextDate(x.d)) L[24] = q.t;
  });
  const K = L.map((t, k) => (t == null ? null : [k, t])).filter(Boolean);
  if (K.length < 3) return '';
  let V = K.map(q => q[1]);
  for (let r = 0; r < 2; r++) V = V.map((v, i) => ((V[i - 1] ?? v) + 2 * v + (V[i + 1] ?? v)) / 4);
  const a = lowest(V),
    w = highest(V) - a,
    y = v => h - up(w < 0.01 ? x.hi : x.lo + ((v - a) / w) * (x.hi - x.lo)),
    P = K.map(([k], i) => [(k / 24) * 100, y(V[i])]),
    z = P[P.length - 1];
  if (P[0][0] > 0) P.unshift([0, P[0][1]]);
  if (z[0] < 100) P.push([100, z[1]]);
  return (
    `<svg class="hil" viewBox="0 0 100 ${h}" preserveAspectRatio="none" aria-hidden="true"><path ` +
    `fill="${fill}" d="M0 ${h}L${P.map(q => q.map(n => n.toFixed(1)).join(' ')).join('L')}L100 ${h}Z"/>` +
    `</svg>`
  );
}
// the sky of a day and of its night, as two icons under Day and Night: the average cloud cover of the same
// hours as the chance of rain above them
const skyPair = x => {
  const one = (s, night) => (s == null ? '<span class="none">–</span>' : skyIcon(s, night, 22));
  return `<div class="sky2">${one(x.skyD, false)}${one(x.skyN, true)}</div>`;
};
function drawFiveDays(model, under = '') {
  // under: what goes right below the days
  const D = model.days.slice(0, 5).filter(Boolean),
    want = AMOUNT_KEYS.filter(k => model.amt[k]),
    K = want.filter(k => D.some(x => x[k] && x[k].v >= AMOUNT_KINDS[k].min)),
    ns = K.length ? '' : noAmountNote(D, want),
    hi = highest(D.map(x => x.hi)),
    lo = lowest(D.map(x => x.lo)),
    sp = Math.max(hi - lo, 1),
    sun = D.some(x => x.uv != null);
  return (
    `<section id="five"><h2>5 days</h2><div ` +
    (`class="cols">` +
      D.map((x, i) => {
        const b = tempBandOf(x.hi),
          up = t => 69 + ((t - lo) / sp) * 62,
          h = Math.round(up(x.hi));
        return (
          `<div class="c"><b>${i ? shortDay(x.d) : 'Today'}</b><div class="barw"><div class="bar" ` +
          `style="height:${h}px;background:${b[2]};color:${barInkOnColor(b[2])}">${drawHill(model, x, up, h, deeperShade(b[2]))}<strong>${degreesText(x.hi)}</strong>${foot(x, b[2])}</div>` +
          `</div>` +
          (sun ? (x.uv == null ? '<span class="uvt no">–</span>' : uvTag(x.uv)) : '') +
          (`
   <div class="rn"><i class="r${rainChanceLevel(x.popD || 0)}">` +
            `<em>Day</em>${x.popD == null ? '–' : x.popD + '%'}</i><i class="r${rainChanceLevel(x.popN || 0)}">` +
            `<em>Night</em>${x.popN == null ? '–' : x.popN + '%'}</i>` +
            `</div>${K.map(k => amountRow(k, x[k])).join('')}${skyPair(x)}
   ` +
            `<small>${arrowIcon(x.dir, x.wind, 14)}${valueText(x.wind)}`) +
          (x.gust >= x.wind + 10 && x.gust >= 20 ? `<u> to ${x.gust}</u>` : '') +
          `</small></div>`
        );
      }).join('') +
      `</div>${under}${ns}</section>`)
  );
}
