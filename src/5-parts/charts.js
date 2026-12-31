// ---- what every 96-hour chart shares: a scale down its left edge, and numbers beside marked points ----
// the drawing of a chart starts right of the strip that holds its scale
const chartBodyOpen = `<g transform="translate(${CHART_GUTTER} 0)">`;
// round values between two ends, as few as read well in the height there is. `least` is the smallest step
// that makes sense for the kind of number
function roundValues(low, high, height, least = 1) {
  const most = Math.min(4, Math.max(2, Math.floor(height / 15) + 1)),
    count = step => Math.floor(high / step + 1e-9) - Math.ceil(low / step - 1e-9) + 1,
    step = [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 25, 50, 100, 200].find(s => s >= least && count(s) <= most),
    values = [];
  for (let n = Math.ceil(low / step - 1e-9); n * step <= high + 1e-9; n++) values.push(n * step);
  return values;
}
// the scale: each value written at the left edge, with a faint line across. It is a quick check of how high a
// line is, not a grid, so its lines are the faintest on the chart. A chart whose bands already show the
// levels gets the numbers alone
const chartScale = (values, Y, W, say, lines = true) =>
  values
    .map(
      v =>
        (lines ? `<path class="sl" d="M${CHART_GUTTER} ${Y(v).toFixed(1)}H${W}"/>` : '') +
        `<text class="sv" x="${CHART_GUTTER - 5}" y="${(Y(v) + 4).toFixed(1)}">${say(v)}</text>`
    )
    .join('');
// a dot and a number at marked points of a chart's lines: a high, a low. Each number goes beside its dot in
// the first place where nothing else is written: above the dot when its line is the upper one there, below
// when it is the lower one, so two numbers never sit in the opposite order to their lines. A number that
// has to move is never dropped. `floor` is how low a number may stand, and `points` is every point of every
// line, to keep numbers off the lines where there is a choice
function markNumbers(marks, W, floor, points) {
  const taken = [];
  return marks
    .map(mark => {
      const size = mark.second ? 12.5 : 14.5,
        w = mark.text.length * size * 0.56 + 4,
        h = size,
        above = [
          [0, -7],
          [w / 2 + 4, -6],
          [-w / 2 - 4, -6],
          [w / 2 + 12, -6],
          [-w / 2 - 12, -6]
        ],
        below = [
          [0, h + 1],
          [w / 2 + 4, h + 1],
          [-w / 2 - 4, h + 1],
          [w / 2 + 12, h + 2],
          [-w / 2 - 12, h + 2]
        ],
        beside = [
          [w / 2 + 6, 5],
          [-w / 2 - 6, 5]
        ];
      let best = null;
      (mark.onTop ? [...above, ...beside, ...below] : [...below, ...beside, ...above]).forEach(
        ([dx, dy], turn) => {
          const x = Math.min(Math.max(mark.x + dx, w / 2), W - w / 2),
            y = mark.y + dy,
            box = [x - w / 2, y - h + 2, x + w / 2, y + 1];
          let cost = turn * 2 + Math.abs(x - mark.x - dx) * 0.5;
          // a number may reach a few pixels over the top of a short chart, where the heading leaves room. It
          // stops a pixel short of the floor, because the day names are written right under it
          if (box[1] < -6 || box[3] > floor - 1) cost += 500;
          taken.forEach(t => {
            if (box[0] < t[2] + 2 && box[2] > t[0] - 2 && box[1] < t[3] + 1 && box[3] > t[1] - 1)
              cost += 1000;
          });
          points.forEach(q => {
            if (q[0] > box[0] - 1 && q[0] < box[2] + 1 && q[1] > box[1] - 1 && q[1] < box[3] + 1) cost += 1.2;
          });
          if (!best || cost < best.cost) best = { cost, x, y, box };
        }
      );
      taken.push(best.box);
      return (
        `<circle class="dt ${mark.line}" cx="${mark.x.toFixed(1)}" cy="${mark.y.toFixed(1)}" r="3.3"/>` +
        `<text class="mv ${mark.second ? 'm2' : 'm1'}" x="${best.x.toFixed(1)}" y="${best.y.toFixed(1)}">${mark.text}</text>`
      );
    })
    .join('');
}
// the hour in the middle of the first stretch where a line holds one value, for a flat top or bottom
const middleOfStretch = (hours, key, value) => {
  const first = hours.findIndex(x => x[key] === value);
  let last = first;
  while (last + 1 < hours.length && hours[last + 1][key] === value) last++;
  return Math.round((first + last) / 2);
};
// one or two lines on one scale (temperature with dew point, rain chance with cloud): the scale down the
// left, and the high and the low of each line marked with its number
function drawCurve(model, t, ks, unit, lab, W = 360, Hh = 84) {
  const hours = model.H.slice(0, HOURS_AHEAD),
    main = ks[0][0],
    all = ks.flatMap(k => hours.map(x => x[k[0]]));
  if (highest(hours.map(x => x[main])) == null) return '';
  Hh = Math.max(Hh, CHART_MIN_HEIGHT) + CHART_MARKS_ROOM;
  let lo = unit == '%' ? 0 : lowest(all),
    hi = unit == '%' ? 100 : highest(all);
  if (unit == ' mph') lo = 0;
  const wide = W - CHART_GUTTER,
    X = i => (i / Math.max(hours.length - 1, 1)) * wide,
    up = 20,
    foot = Hh - CHART_MARKS_ROOM + 3,
    Y = v => up + (1 - (v - lo) / (hi - lo || 1)) * (foot - 4 - up),
    say = v => (unit == '°' ? degreesText(v) : Math.round(v) + unit);
  // round values in what is shown, so a Celsius scale is round in Celsius
  const inCelsius = unit == '°' && SHOW_CELSIUS,
    scale =
      unit == '%'
        ? [0, 50, 100]
        : roundValues(inCelsius ? toCelsius(lo) : lo, inCelsius ? toCelsius(hi) : hi, foot - 4 - up).map(v =>
            inCelsius ? v * 1.8 + 32 : v
          );
  const runs = k => {
      const r = [];
      let c = null;
      hours.forEach((x, i) => {
        if (x[k] == null) c = null;
        else {
          if (!c) r.push((c = []));
          c.push([X(i), Y(x[k])]);
        }
      });
      return r;
    },
    ln = r => 'M' + r.map(p => p.map(n => n.toFixed(1)).join(' ')).join('L');
  const marks = [],
    ends = [];
  ks.forEach((k, nth) => {
    const values = hours.map(x => x[k[0]]).filter(v => v != null);
    if (!values.length) return;
    const top = highest(values),
      bottom = lowest(values);
    ends.push([bottom, top]);
    (top == bottom ? [top] : [top, bottom]).forEach(v => {
      const i = middleOfStretch(hours, k[0], v),
        others = ks
          .filter(o => o != k)
          .map(o => hours[i][o[0]])
          .filter(o => o != null);
      marks.push({
        x: X(i),
        y: Y(v),
        text: say(v),
        line: k[1],
        second: nth > 0,
        onTop: others.length ? others.every(o => v >= o) : v == top
      });
    });
  });
  return (
    `<div class="cv"><h3>${t}<span>${lab}</span></h3><svg viewBox="0 0 ${W} ${Hh + 18}" role="img" ` +
    `aria-label="${t}, next ${HOURS_AHEAD} hours, from ${say(ends[0][0])} to ${say(ends[0][1])}">` +
    chartScale(scale, Y, W, say) +
    chartBodyOpen +
    hourAxis(hours, wide, Hh, up - 8, foot) +
    runs(main)
      .map(
        r =>
          `<path class="${ks[0][1]} ar0" d="${ln(r)}L${r[r.length - 1][0].toFixed(1)} ${foot}L${r[0][0].toFixed(1)} ${foot}Z"/>`
      )
      .join('') +
    ks
      .map(k =>
        runs(k[0])
          .map(r => `<path class="${k[1]} li" d="${ln(r)}"/>`)
          .join('')
      )
      .reverse()
      .join('') +
    markNumbers(
      marks,
      wide,
      Hh,
      ks.flatMap(k => runs(k[0]).flat())
    ) +
    `</g></svg></div>`
  );
}
function amtBars(model, k, W = 360, Hh = 84) {
  const whole = W;
  W -= CHART_GUTTER;
  const A = AMOUNT_KINDS[k],
    bk = k[0] + 'b',
    hours = model.H.slice(0, HOURS_AHEAD),
    B = [];
  hours.forEach((x, i) => {
    if (x[k] == null) return;
    const l = B[B.length - 1];
    if (l && l.id === x[bk] && l.b == i) ((l.v += x[k]), (l.b = i + 1));
    else B.push({ id: x[bk], a: i, b: i + 1, v: x[k] });
  });
  const tot = B.reduce((s, b) => s + b.v, 0),
    T = A.say(tot);
  if (tot < A.min) return '';
  const more = hours.some(x => x[k] == null) ? '+' : '';
  const X = i => (i / Math.max(hours.length - 1, 1)) * W,
    kn = hours.reduce((a, x, i) => (x[k] == null ? a : i + 1), 0),
    xk = kn < hours.length ? X(kn) : W,
    top = Math.max(...B.map(b => b.v), k == 'snow' ? 1 : 0.1);
  return (
    `<div class="cv"><h3>${A.name}<span><b ` +
    `class="${A.txt}">${T}${more} ${T == 'trace' ? 'of snow' : T == '1' ? 'inch' : 'inches'}</b> in ` +
    `all</span></h3><svg viewBox="0 0 ${whole} ${Hh + 18}" role="img" aria-label="${A.name}, ` +
    `next ${HOURS_AHEAD} hours: ${T} inches in all${more ? `, not all given yet` : ``}">${chartBodyOpen}${hourAxis(hours, W, Hh)}<path ` +
    `class="gl" ` +
    (`d="M0 ${Hh}H${xk.toFixed(1)}"/>` +
      (W - xk < 12
        ? ''
        : `<rect class="nay" x="${xk.toFixed(1)}" y="6" width="${(W - xk).toFixed(1)}" height="${Hh - 6}" rx="4"/>` +
          (W - xk < 80
            ? ''
            : `<text x="${((xk + W) / 2).toFixed(1)}" y="${(Hh / 2 + 8).toFixed(1)}">Not given yet</text>`)) +
      `` +
      B.filter(b => b.v >= A.min)
        .map(b => {
          const x0 = X(b.a) + 1,
            x1 = Math.min(X(b.b), W) - 1,
            h = Math.max((b.v / top) * (Hh - 20), 2);
          return (
            `<rect class="${A.box}" x="${x0.toFixed(1)}" y="${(Hh - h).toFixed(1)}" width="${(x1 - x0).toFixed(1)}" height="${h.toFixed(1)}" rx="2"/>` +
            (x1 - x0 < (k == 'rain' ? 17 : 13)
              ? ''
              : `<text class="pk bv" x="` +
                Math.min(Math.max((x0 + x1) / 2, 12), W - 12).toFixed(1) +
                `" y="${(Hh - h - 4).toFixed(1)}">` +
                (x1 - x0 < 26 ? A.say(b.v).replace(/^0\./, '.') : A.say(b.v)) +
                `</text>`)
          );
        })
        .join('') +
      `</g></svg>`) +
    `</div>`
  );
}
function chartGroupSummary(model, g, ids) {
  const hours = model.H.slice(0, HOURS_AHEAD),
    top = f => hours.reduce((a, x) => (f(x) != null && (!a || f(x) > f(a)) ? x : a), null),
    dw = x => (x.d == model.nd ? 'today' : shortDay(x.d).slice(0, 3)),
    big = (t, on) => (on ? `<b>${t}</b>` : t),
    NA = 'no answer right now';
  if (g == 'gtemp') {
    const T = hours.map(x => x.t).filter(v => v != null);
    return T.length
      ? `${degreesText(Math.min(...T)).replace('°', '')} to ${degreesText(Math.max(...T))}`
      : '';
  }
  if (g == 'gwet') {
    const p = top(x => x.pop),
      k = ['snow', 'rain'].find(k => {
        const z = model.amt[k] && sumOf(hours, k);
        return z && z.v >= AMOUNT_KINDS[k].min;
      });
    if (k) {
      const z = sumOf(hours, k),
        n = AMOUNT_KINDS[k].say(z.v),
        w = top(x => x[k]);
      return big(
        `${n == 'trace' ? 'a trace' : n + (z.part ? '+' : '') + ' in'} of ${k} ${dw(w)}`,
        (k == 'snow' && z.v >= 1) || (p && p.pop >= 50)
      );
    }
    return !p ? '' : p.pop >= 15 ? big(`${p.pop}% ${dw(p)}`, p.pop >= 50) : 'dry';
  }
  if (g == 'gwind') {
    const f = x => (x.wind == null ? null : Math.max(x.wind, x.gust ?? x.wind)),
      w = top(f);
    return w
      ? big(
          `${w.gust > w.wind ? 'gusts to' : 'up to'} ${f(w)}${w.gust > w.wind ? '' : ' mph'} ${dw(w)}`,
          f(w) >= 35
        )
      : '';
  }
  if (g == 'gsun') {
    const u = ids.includes('uv') && top(x => x.uv),
      a = ids.includes('air') && top(x => x.air),
      o = [
        u && (u.uv < 2.5 ? 'UV low' : big(`UV ${Math.round(u.uv)} ${dw(u)}`, u.uv >= 7.5)),
        a && big(`air ${Math.round(a.air)} ${dw(a)}`, a.air > 100)
      ]
        .filter(Boolean)
        .join(', ');
    return o || NA;
  }
  const z = pressOf(model);
  if (!z || z.F.length < 6) return NA;
  const V = hours.map((x, i) => [x, i ? z.at(x.ms) : z.now[1]]).filter(p => p[1] != null),
    lo = V.reduce((a, b) => (b[1] < a[1] ? b : a)),
    hi = V.reduce((a, b) => (b[1] > a[1] ? b : a)),
    dn = z.now[1] - lo[1],
    up = hi[1] - z.now[1];
  return Math.max(dn, up) < 4 ? 'steady' : dn >= up ? `lowest ${dw(lo[0])}` : `highest ${dw(hi[0])}`;
}
function drawCurves(model, W, Hh, Hs, ids = CHART_KEYS, folds = 0) {
  const am = ids.includes('amt')
      ? AMOUNT_KEYS.filter(k => model.amt[k])
          .map(k => amtBars(model, k, W, Hs || Hh))
          .join('')
      : '',
    z = [W, (am && Hs) || Hh],
    C = {
      air: () => airCurve(model, ...z),
      uv: () => uvCurve(model, ...z),
      amt: () => am,
      pop: () =>
        drawCurve(
          model,
          'Rain, snow and cloud',
          [
            ['pop', 'kr'],
            ['sky', 'kc']
          ],
          '%',
          '<b class="kr">rain or snow</b>, <b class="kc">cloud</b>',
          ...z
        ),
      temp: () =>
        drawCurve(
          model,
          'Temperature',
          [
            ['t', 'kt'],
            ['dew', 'kd']
          ],
          '°',
          '<b class="kt">temperature</b>, <b class="kd">dew point</b>',
          ...z
        ),
      wind: () => windCurve(model, ...z),
      press: () => pressCurve(model, ...z)
    };
  let o = '';
  if (!folds) o = ids.map(k => C[k]()).join('');
  else
    for (let i = 0; i < ids.length;) {
      const g = CHART_GROUPS.find(g => g[2].includes(ids[i])),
        r = [];
      while (i < ids.length && g[2].includes(ids[i])) r.push(ids[i++]);
      let b = r.map(k => C[k]()).join('');
      if (!b) continue;
      const t = g[0] == 'gsun' && r.length < 2 ? (r[0] == 'uv' ? 'UV index' : 'Air quality') : g[1];
      if (b.split('<h3>').length == 2) b = b.replace(`<h3>${t}<span>`, '<h3><span>');
      o += foldSec(g[0], t, b, chartGroupSummary(model, g[0], r));
    }
  return o && `<section id="ahead"><h2>Next ${HOURS_AHEAD} hours</h2>${o}</section>`;
}
