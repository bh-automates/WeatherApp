// ---- wind over the next 96 hours: the steady wind, gusts as the shaded part above it, and which way it
// blows every six hours ----
const windArrow = (d, x, y, l, c = '') => {
  const a = ((d + 180) * Math.PI) / 180,
    dx = (Math.sin(a) * l) / 2,
    dy = (-Math.cos(a) * l) / 2,
    h = Math.max(3.2, l * 0.34),
    q = t => [x + dx - Math.sin(a + t) * h, y + dy + Math.cos(a + t) * h].map(v => v.toFixed(1)).join(' '),
    e = (x + dx).toFixed(1) + ' ' + (y + dy).toFixed(1);
  return `<path class="wa ${c}" d="M${(x - dx).toFixed(1)} ${(y - dy).toFixed(1)}L${e}M${q(0.52)}L${e}L${q(-0.52)}"/>`;
};
function windCurve(model, W = 360, Hh = 84) {
  const whole = W;
  W -= CHART_GUTTER;
  const hours = model.H.slice(0, HOURS_AHEAD),
    n = hours.length,
    G = hours.map(x => (x.wind == null ? null : Math.max(x.wind, x.gust ?? x.wind)));
  if (highest(G) == null) return '';
  const p = G.reduce((a, v, i) => (v != null && (G[a] == null || v > G[a]) ? i : a), 0),
    up = Hh < 50 ? 14 : 20,
    top = Math.max(highest(G), 15),
    X = i => (i / Math.max(n - 1, 1)) * W,
    Y = v => up + (1 - v / top) * (Hh - up),
    runs = [];
  let c = null;
  hours.forEach((x, i) => {
    if (x.wind == null) c = null;
    else {
      if (!c) runs.push((c = []));
      c.push(i);
    }
  });
  const ln = (r, f) => r.map(i => X(i).toFixed(1) + ' ' + Y(f(i)).toFixed(1)).join('L'),
    x = hours[p],
    gu = G[p] > x.wind,
    // the calmest hour of the steady wind, marked beside the strongest gust
    calm = hours.reduce(
      (a, h, i) => (h.wind != null && (hours[a].wind == null || h.wind < hours[a].wind) ? i : a),
      0
    );
  return (
    `<div class="cv"><h3>Wind<span><b class="kw">steady</b>, gusts shaded</span></h3><svg viewBox="0 ` +
    `0 ${whole} ${Hh + 37}" role="img" aria-label="Wind, next ${HOURS_AHEAD} hours, up to ${x.wind} mph with ` +
    `gusts ` +
    (`to ${G[p]}">${chartScale(roundValues(0, top, Hh - up, 5), Y, whole, v => v)}${chartBodyOpen}${hourAxis(hours, W, Hh)}` +
      runs
        .map(
          r =>
            `<path class="gsh" d="M${ln(r, i => G[i])}L${ln(r.slice().reverse(), i => hours[i].wind)}Z"/><path ` +
            `class="kw gst" d="M${ln(r, i => G[i])}"/><path class="kw li" d="M${ln(r, i => hours[i].wind)}"/>`
        )
        .join('') +
      markNumbers(
        [
          { x: X(p), y: Y(G[p]), text: G[p] + ' mph', line: 'kw', onTop: true },
          ...(hours[calm].wind < G[p]
            ? [
                {
                  x: X(calm),
                  y: Y(hours[calm].wind),
                  text: String(hours[calm].wind),
                  line: 'kw',
                  second: true
                }
              ]
            : [])
        ],
        W,
        Hh,
        runs.flatMap(r =>
          r.flatMap(i => [
            [X(i), Y(G[i])],
            [X(i), Y(hours[i].wind)]
          ])
        )
      )) +
    `${hours.map((x, i) => (i % 6 == 3 && x.dir && x.wind ? windArrow(COMPASS_DEGREES[x.dir], X(i), Hh + 28, 15) : '')).join('')}</g></svg>` +
    `<p class="cap ` +
    `wcp">Strongest ${p ? `around ${hourLabel(x.h)} ${x.d == model.nd ? 'today' : shortDay(x.d).slice(0, 3)}` : 'now'}: ${x.wind} ` +
    `mph${gu ? ` with gusts to ${G[p]}` : ''}${x.dir ? `, from the ${x.dir}` : ''}.</p></div>`
  );
}
