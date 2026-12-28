// ---- how today compares ----
function normCard(model) {
  const N = model.norm;
  if (!N || N.none || N.d != model.nd) return '';
  const hi = Math.max(model.days[0] ? model.days[0].hi : model.cur.t, model.cur.t),
    d = hi - N.nh,
    T = v => degreesText(v),
    x0 = Math.min(N.rl[0], N.nl) - 4,
    x1 = Math.max(N.rh[0], hi) + 4,
    X = v => 12 + ((v - x0) / (x1 - x0)) * 326,
    rec =
      hi >= N.rh[0]
        ? `That would ${hi > N.rh[0] ? 'break' : 'tie'} the record.`
        : N.rh[0] - hi <= 3
          ? `The record is only ${SHOW_CELSIUS ? 'a degree or two' : N.rh[0] - hi + '°'} away.`
          : '',
    dd = SHOW_CELSIUS ? Math.round(d / 1.8) : d;
  const say =
      Math.abs(d) < 3 ? 'About normal' : `${Math.abs(dd)}° ${d > 0 ? 'warmer' : 'colder'} than normal`,
    mo =
      'January February March April May June July August September October November December'.split(' ')[
        +model.nd.slice(5, 7) - 1
      ] +
      ' ' +
      +model.nd.slice(8);
  // the three labels under the bar keep clear of each other
  let a = Math.max(30, X(N.rl[0])),
    b = X((N.nl + N.nh) / 2),
    c = Math.min(320, X(N.rh[0]));
  b = Math.min(Math.max(b, a + 72), c - 72);
  const lab = (x, t, s) =>
      `<text x="${x.toFixed(1)}" y="82">${t}</text><text x="${x.toFixed(1)}" y="97">${s}</text>`,
    tick = (v, k = '') => `<path class="${k}" d="M${X(v).toFixed(1)} 41V63"/>`,
    tx = Math.min(326, Math.max(24, X(hi)));
  return foldSec(
    'norm',
    'How today compares',
    `<p class="bsay"><b>${say}</b> for ${mo}, going by today’s high of ${T(hi)}. ${rec}</p><svg ` +
      `class="bch nrm" viewBox="0 0 350 104" role="img" aria-label="Today’s high ${T(hi)}. ` +
      `Normal ${T(N.nl)} to ${T(N.nh)}. Records ${T(N.rl[0])} in ${N.rl[1]} and ${T(N.rh[0])} ` +
      `in ${N.rh[1]}."><rect class="nb0" x="10" y="47" width="330" height="10" rx="5"/><rect class="nb1" ` +
      `x="${X(N.nl).toFixed(1)}" y="47" width="${(X(N.nh) - X(N.nl)).toFixed(1)}" ` +
      `height="10"/>${tick(N.rl[0])}${tick(N.rh[0])}${tick(hi, 'td')}<text class="pk" x="${tx.toFixed(1)}" ` +
      `y="16">${T(hi)}</text><text x="${tx.toFixed(1)}" ` +
      (`y="32">today</text>${lab(a, T(N.rl[0]), 'record ' + N.rl[1])}` +
        lab(b, `${shownDegrees(N.nl)} to ${T(N.nh)}`, 'normal') +
        `${lab(c, T(N.rh[0]), 'record ' + N.rh[1])}</svg>`),
    say.toLowerCase()
  );
}
