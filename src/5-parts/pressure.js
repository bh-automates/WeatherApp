const baroWay = d =>
  `<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path ` +
  `d="${Math.abs(d) < 0.7 ? 'M3 12h17M14 6l6 6-6 6' : d > 0 ? 'M5 18 18 6M9 6h9v9' : 'M5 6l13 12M18 9v9H9'}"/>` +
  `</svg>`;
function baroCard(model) {
  const z = pressOf(model);
  if (!z)
    return model.metErr && model.stnErr
      ? foldSec(
          'baro',
          'Air pressure',
          '<p class="cap">The pressure readings didn’t come through. They’re asked for again in a few minutes.</p>'
        )
      : '';
  const W = 350,
    H = 96,
    t0 = z.has ? Math.max(z.P[0][0], z.now[0] - 6 * 36e5) : z.now[0],
    t1 = z.F.length ? z.now[0] + 864e5 : z.now[0],
    past = z.P.filter(p => p[0] >= t0),
    next = [z.now, ...z.F.filter(p => p[0] <= t1)],
    all = [...past, ...next].map(p => p[1]),
    mid = (lowest(all) + highest(all)) / 2,
    half = Math.max((highest(all) - lowest(all)) / 2 + 1, 2.5),
    X = t => ((t - t0) / Math.max(t1 - t0, 1)) * W,
    Y = v => H / 2 + 8 - ((v - mid) / half) * (H / 2 - 14),
    L = a => 'M' + a.map(p => X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('L');
  const hours = [...new Map([...model.src.hours, ...model.H].map(x => [x.ms, x])).values()].filter(
      x => x.h % 12 == 0 && x.ms > t0 && x.ms < t1
    ),
    nx = X(z.now[0]),
    ny = Y(z.now[1]),
    pk = next.reduce((a, b) => (Math.abs(b[1] - z.now[1]) > Math.abs(a[1] - z.now[1]) ? b : a)),
    q = inTimeZone(model.src.tz)(z.now[0]),
    far = Math.abs(X(pk[0]) - nx) > 62 && Math.abs(pk[1] - z.now[1]) >= 1;
  const svg =
    past.length + next.length < 4
      ? ''
      : `<svg class="bch" viewBox="0 0 ${W} ${H + 20}" role="img" aria-label="Air pressure over the last ` +
        `hours and the next ` +
        (`24">` +
          hours
            .map(
              x =>
                `<path class="gl" d="M${X(x.ms).toFixed(1)} 4V${H}"/>` +
                (X(x.ms) > 16 && X(x.ms) < W - 16
                  ? `<text x="${X(x.ms).toFixed(1)}" y="${H + 15}">${x.h ? 'Noon' : shortDay(x.d)}</text>`
                  : '')
            )
            .join('') +
          `` +
          (past.length > 1 ? `<path class="ln0" d="${L(past)}"/>` : '') +
          `` +
          (next.length > 1 ? `<path class="ln0 dots" d="${L(next)}"/>` : '') +
          `<circle `) +
        `cx="${nx.toFixed(1)}" cy="${ny.toFixed(1)}" r="5"/><text class="pk" ` +
        `x="${Math.min(W - 16, Math.max(16, nx)).toFixed(1)}" ` +
        (`y="` +
          ((far && pk[1] > z.now[1]) || ny < 24 ? ny + 20 : ny - 11).toFixed(1) +
          `">Now</text>` +
          (far
            ? `<text class="pk" x="${Math.min(W - 18, X(pk[0])).toFixed(1)}" y="` +
              (pk[1] > z.now[1] ? Y(pk[1]) - 7 : Y(pk[1]) + 17).toFixed(1) +
              `">${pressureNumber(pk[1])}</text>`
            : '') +
          `</svg>`);
  return foldSec(
    'baro',
    'Air pressure',
    `<div class="bar0"><b>${pressureNumber(z.now[1])}</b>` +
      `<small>${SHOW_CELSIUS ? 'millibars' : `inches<br>${Math.round(z.now[1])} mb`}</small>${z.word ? `<span>${baroWay(z.d3)}${z.word}</span>` : ''}</div>` +
      `<p class="bsay">${baroSay(z)}</p>${svg}<p ` +
      (`class="cap">` +
        (z.has
          ? `Measured at ${clockText(q.h + q.m / 60)}, ${distanceText(model.stn.mi)} away.` +
            (z.F.length ? ' The dots are a computer forecast.' : ' The forecast line didn’t come through.')
          : 'A computer forecast. No station nearby has a fresh reading.') +
        `</p>`),
    pressureText(z.now[1]) + (z.word ? ', ' + z.word.toLowerCase() : '')
  );
}
// the same over the next 96 hours, on 5 days. Small wiggles stay small: the chart always spans at least 10
// millibars
function pressCurve(model, W = 360, Hh = 84) {
  const whole = W;
  W -= CHART_GUTTER;
  const z = pressOf(model);
  if (!z || z.F.length < 6)
    return model.metErr ? '<div class="cv"><h3>Air pressure<span>no answer right now</span></h3></div>' : '';
  const hours = model.H.slice(0, HOURS_AHEAD),
    n = hours.length,
    P = hours.map((x, i) => (i ? z.at(x.ms) : z.now[1])),
    K = P.map((v, i) => [i, v]).filter(p => p[1] != null),
    v = K.map(p => p[1]),
    mid = (highest(v) + lowest(v)) / 2,
    half = Math.max((highest(v) - lowest(v)) / 2, 5),
    up = Hh < 50 ? 14 : 20,
    X = i => (i / Math.max(n - 1, 1)) * W,
    Y = a => up + ((mid + half - a) / (2 * half)) * (Hh - up - 12),
    hi = K.reduce((a, b) => (b[1] > a[1] ? b : a)),
    lo = K.reduce((a, b) => (b[1] < a[1] ? b : a)),
    end = X(K[K.length - 1][0]),
    // the scale is round in what is shown: inches of mercury, or millibars beside Celsius
    shown = mb => (SHOW_CELSIUS ? mb : mb * 0.02953),
    scale = roundValues(shown(mid - half), shown(mid + half), Hh - up - 12, SHOW_CELSIUS ? 1 : 0.05).map(v =>
      SHOW_CELSIUS ? v : v / 0.02953
    ),
    mark = (p, onTop) => ({ x: X(p[0]), y: Y(p[1]), text: pressureNumber(p[1]), line: 'kp', onTop });
  return (
    `<div class="cv"><h3>Air pressure<span>${pressureText(z.now[1])} ` +
    `now${z.word ? ', ' + z.word.toLowerCase() : ''}</span></h3><svg viewBox="0 0 ${whole} ${Hh + 18}" ` +
    `role="img" aria-label="Air pressure, next ${HOURS_AHEAD} hours, from ${pressureText(lo[1])} ` +
    (`to ${pressureText(hi[1])}">${chartScale(scale, Y, whole, pressureNumber)}${chartBodyOpen}` +
      (W - end < 12
        ? ''
        : `<rect class="nay" x="${end.toFixed(1)}" y="6" width="${(W - end).toFixed(1)}" height="${Hh - 6}" rx="4"/>`) +
      `${hourAxis(hours, W, Hh)}<path `) +
    `class="kp li" ` +
    `d="M${K.map(p => X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('L')}"/>${markNumbers(
      [mark(hi, true), ...(hi[1] - lo[1] >= 1.5 ? [mark(lo, false)] : [])],
      W,
      Hh + 1,
      K.map(p => [X(p[0]), Y(p[1])])
    )}</g></svg>` +
    `</div>`
  );
}
