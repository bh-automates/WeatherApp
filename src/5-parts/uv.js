// ---- UV: one day's curve on 24 hours. Today while there is sun to come, then tomorrow ----
function uvCard(model) {
  if (!model.H.some(x => x.uv != null))
    return model.airErr
      ? foldSec(
          'uvd',
          'UV today',
          '<p class="cap">The UV forecast didn’t come through. It’s asked for again in a few minutes.</p>'
        )
      : '';
  const of = d =>
      [
        ...new Map(
          [...model.src.hours.map(x => ({ ...x, uv: uvAtHour(model, x) })), ...model.H].map(x => [x.ms, x])
        ).values()
      ].filter(x => x.d == d && x.uv != null && x.h + 1 > model.sun[0] && x.h <= model.sun[1]),
    left = of(model.nd).filter(x => x.ms + 36e5 > model.now.ms),
    now = left.length > 0 && (model.nh < 12 || highest(left.map(x => x.uv)) >= 0.5),
    tm = nextDate(model.nd),
    L = of(now ? model.nd : tm);
  if (L.length < 6) return '';
  const top0 = A => A.reduce((a, b) => (b.uv > a.uv ? b : a)),
    pk = top0(L),
    nx = now ? top0(left) : pk,
    gone = now && nx !== pk && pk.uv - nx.uv >= 0.5,
    b = uvBandOf(nx.uv),
    R = Math.round,
    hot = (now ? left : L).filter(x => x.uv >= 2.5),
    w = now ? 'today' : 'tomorrow',
    W = 350,
    Hh = 100,
    top = Math.max(pk.uv * 1.22, 4),
    n = L.length,
    X = i => (i / (n - 1)) * W,
    Y = v => Hh - (v / top) * (Hh - 6),
    at = (model.now.ms - L[0].ms) / 36e5 + model.nh - model.now.h,
    nowX = now && at > 0.3 && at < n - 1.3 ? X(at) : null,
    overPeak = Math.min(Math.max(X(L.indexOf(pk)), 12), W - 12),
    // the highest number stands beside the "now" line, never on it
    px =
      nowX == null || Math.abs(overPeak - nowX) > 11
        ? overPeak
        : nowX + (nowX + 13 > W - 12 || (overPeak < nowX && nowX - 13 >= 12) ? -13 : 13),
    // the line as points close enough together that a name cannot slip between two of them
    line = L.slice(1).flatMap((x, i) =>
      [0, 0.2, 0.4, 0.6, 0.8, 1].map(part => [X(i + part), Y(L[i].uv + (x.uv - L[i].uv) * part)])
    ),
    // a band's name is clear of the line, of the highest number and of the "now" line
    free = (x0, x1, y) =>
      !line.some(q => q[0] > x0 - 3 && q[0] < x1 + 3 && q[1] > y - 13 && q[1] < y + 5) &&
      !(px + 12 > x0 && px - 12 < x1 && Math.abs(Y(pk.uv) - 6 - y) < 14) &&
      !(nowX != null && nowX > x0 - 5 && nowX < x1 + 5),
    bands = uvBands(W, Hh, top, Y);
  const say = gone
      ? `<b>${b[1]} for the rest of today, up to ${R(nx.uv)}.</b> The highest was ${R(pk.uv)}, around ${hourLabel(pk.h)}.`
      : `<b>${b[1]} ${w}, up to ${R(nx.uv)} around ${hourLabel(nx.h)}.</b>`,
    do_ = hot.length
      ? ` ${b[2]}. UV is 3 or more ${now && hot[0] === model.now ? 'now, until' : `from ${hourLabel(hot[0].h)} to`} ${hourLabel(hot[hot.length - 1].h + 1)}.`
      : ` ${b[2]}.`;
  return foldSec(
    'uvd',
    now ? 'UV today' : 'UV tomorrow',
    `<p class="bsay">${say}${do_}</p><svg class="bch uvs" viewBox="0 0 ${W} ${Hh + 18}" role="img" ` +
      `aria-label="UV index ${w} by the hour, highest ${R(pk.uv)} ` +
      `around ${hourLabel(pk.h)}">${bands.map(b => b.box).join('')}${uvBandNamesInOneColumn(bands, W, free)}` +
      `${nowX == null ? '' : `<path class="nw" d="M${nowX.toFixed(1)} 6V${Hh}"/>`}<path ` +
      `class="ka li" d="M${L.map((x, i) => X(i).toFixed(1) + ' ' + Y(x.uv).toFixed(1)).join('L')}"/><text ` +
      `class="pk" x="${px.toFixed(1)}" ` +
      (`y="${(Y(pk.uv) - 6).toFixed(1)}">${R(pk.uv)}</text>` +
        L.map((x, i) =>
          x.h % 4 == 0 && X(i) > 14 && X(i) < W - 14
            ? `<text x="${X(i).toFixed(1)}" y="${Hh + 15}">${x.h == 12 ? 'Noon' : hourLabel(x.h)}</text>`
            : ''
        ).join('') +
        `</svg>`),
    `${b[1].toLowerCase()}, up to ${R(nx.uv)}`
  );
}
const uvAtHour = (model, x) =>
  model.uv ? (model.uv.v[Math.round((x.ms - model.uv.t) / 36e5)] ?? null) : null;
const uvBands = (W, Hh, top, Y) =>
  UV_BANDS.filter(b => b[0] - 0.5 < top).map((b, i) => {
    const y0 = Math.max(Y(UV_BANDS[i + 1] ? UV_BANDS[i + 1][0] - 0.5 : 99), 6),
      y1 = Y(b[0] ? b[0] - 0.5 : 0);
    return {
      n: b[1],
      y0,
      y1,
      box: `<rect class="ab0" x="0" y="${y0.toFixed(1)}" width="${W.toFixed(1)}" height="${(y1 - y0).toFixed(1)}" fill="${b[0] ? b[3] : '#8fd07f'}"/>`
    };
  });
// ---- where a band's name goes: the first place in its band where nothing else is drawn ----
const uvBandNameWidth = band => band.n.length * 6 + 4;
const uvBandNameHasRoom = band => band.y1 - band.y0 >= 13;
const uvBandNamePlaces = width => {
  const places = [];
  for (let x = 4; x < width; x += Math.max(width / 12, 1)) places.push(x);
  return places;
};
// along the bottom of the band first. A band tall enough has a second row along its top, for a day when the
// line runs along the bottom of it (a winter day, when UV stays under 1)
const uvBandNameRows = band => [band.y1 - 3.5, ...(band.y1 - band.y0 >= 21 ? [band.y0 + 11.5] : [])];
const uvBandNameAt = (band, x, y = band.y1 - 3.5) =>
  `<text class="bn" x="${x.toFixed(1)}" y="${y.toFixed(1)}">${band.n}</text>`;
// one name: the first free place from the left, or no name when its band is full
function uvBandName(band, width, free) {
  if (!uvBandNameHasRoom(band)) return '';
  const wide = uvBandNameWidth(band);
  for (const y of uvBandNameRows(band)) {
    const x = uvBandNamePlaces(width - wide).find(x => free(x, x + wide, y));
    if (x != null) return uvBandNameAt(band, x, y);
  }
  return '';
}
// all the names under each other when one place is free for every one of them, otherwise each where it fits
function uvBandNamesInOneColumn(bands, width, free) {
  const named = bands.filter(uvBandNameHasRoom),
    widest = Math.max(0, ...named.map(uvBandNameWidth)),
    x = uvBandNamePlaces(width - widest).find(x =>
      named.every(band => free(x, x + uvBandNameWidth(band), band.y1 - 3.5))
    );
  return named.map(band => (x == null ? uvBandName(band, width, free) : uvBandNameAt(band, x))).join('');
}
// the same over the next 96 hours, on 5 days, with each day's highest
function uvCurve(model, W = 360, Hh = 84) {
  const whole = W;
  W -= CHART_GUTTER;
  const hours = model.H.slice(0, HOURS_AHEAD),
    n = hours.length,
    V = hours.map(x => x.uv);
  if (!V.some(v => v != null))
    return model.airErr ? '<div class="cv"><h3>UV index<span>no answer right now</span></h3></div>' : '';
  const f = v => v.toFixed(1),
    hi = highest(V),
    top = Math.max(hi * (Hh < 60 ? 1.6 : 1.32), 4),
    X = i => (i / Math.max(n - 1, 1)) * W,
    Y = v => Hh - (v / top) * (Hh - 6),
    last = V.reduce((a, v, i) => (v == null ? a : i), 0),
    end = last < n - 1 ? X(last) : W,
    P = V.map((v, i) => (v == null ? null : [X(i), Y(v)])).filter(Boolean);
  const D = [...new Set(hours.map(x => x.d))]
      .map(d => hours.map((x, i) => ({ x, i })).filter(a => a.x.d == d && a.x.uv != null))
      .map(L => (L.length ? L.reduce((a, b) => (b.x.uv > a.x.uv ? b : a)) : null))
      .filter((a, k) => a && a.x.uv >= 0.5 && (k ? a.i < n - 1 || a.x.h >= 12 : 1))
      .map(a => [Math.min(Math.max(X(a.i), 12), end - 12), Y(a.x.uv) - 5, Math.round(a.x.uv)]),
    d0 = model.days[0] && model.days[0].uv,
    today =
      d0 >= 0.5
        ? `up to ${Math.round(d0)} today, ${uvBandOf(d0)[1].toLowerCase()}`
        : model.days[1] && model.days[1].uv != null
          ? `up to ${Math.round(model.days[1].uv)} tomorrow, ${uvBandOf(model.days[1].uv)[1].toLowerCase()}`
          : '';
  const free = (x0, x1, y) =>
      !P.some(q => q[0] > x0 - 3 && q[0] < x1 + 3 && q[1] > y - 13 && q[1] < y + 5) &&
      !D.some(q => q[0] + 12 > x0 && q[0] - 12 < x1 && Math.abs(q[1] - y) < 14),
    name = b => uvBandName(b, end, free),
    B = uvBands(end, Hh, top, Y),
    // the scale: the index where each band starts, written beside the band's lower edge
    starts = B.map(b => [UV_BANDS.find(u => u[1] == b.n)[0], b.y1]).filter(s => s[0]);
  return (
    `<div class="cv"><h3>UV index<span>${today}</span></h3><svg viewBox="0 0 ${whole} ${Hh + 18}" role="img" ` +
    `aria-label="UV index, next ${HOURS_AHEAD} hours, ` +
    (`highest ${Math.round(hi)}, ${uvBandOf(hi)[1].toLowerCase()}">` +
      chartScale(
        starts.map(s => s[0]),
        v => starts.find(s => s[0] == v)[1],
        whole,
        v => v,
        false
      ) +
      `${chartBodyOpen}${B.map(b => b.box).join('')}` +
      (W - end < 12
        ? ''
        : `<rect class="nay" x="${f(end)}" y="6" width="${f(W - end)}" height="${Hh - 6}" rx="4"/>`) +
      `${hourAxis(hours, W, Hh)}${B.map(name).join('')}<path `) +
    `class="ka li" ` +
    `d="M${P.map(p => p.map(f).join(' ')).join('L')}"/>${D.map(q => `<text class="pk" x="${f(q[0])}" y="${f(q[1])}">${q[2]}</text>`).join('')}</g></svg>` +
    `</div>`
  );
}
