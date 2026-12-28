// the weather map. A: fronts, highs and lows; B: which layer, 'fronts', 'clouds' or 'wind'; D: the days to
// pick from, i: the one picked
function weatherMap(model, at, W, H, o) {
  const { A, B, near, st, D, i, tz } = o,
    V = mapProjection(W, H, at, near),
    C = centers(A, V, at),
    fc = i > 0,
    ck = x => {
      const a = inTimeZone(tz)(x);
      return a.m ? clockText(a.h + a.m / 60) : hourLabel(a.h);
    },
    T = frontsAround(A, at),
    sat = !fc && B == 'clouds',
    wind = !fc && B == 'wind',
    n = model.now,
    lay = fc ? 'fronts' : B;
  const lines = !fc && !sat && st ? isobars(st.g, V, C.used) : '',
    body =
      `${lines}` +
      (wind ? (st ? windArrows(st.w, V, C.used) : '') : A.F.map(f => frontLine(f, V)).join('')) +
      `${wind || sat ? '' : cityDots(V, C.used, !near)}${C.s}${youDot(V, at)}`;
  const tag = fc
    ? `${D[i].n}${/morning|evening|afternoon|night/.test(A.part || '') ? ' ' + A.part : ''}, forecast`
    : sat
      ? `Clouds now, fronts at ${ck(A.ms)}`
      : wind
        ? 'Measured in the last hour or so'
        : `${ck(A.ms)}, drawn by forecasters`;
  const wait =
    !fc && !sat && !st
      ? o.stErr
        ? 'The airport readings didn’t come through, so ' +
          (wind ? 'there are no wind arrows right now.' : 'the pressure lines are missing.')
        : wind
          ? 'Getting the wind from every airport…'
          : 'Adding the pressure lines…'
      : '';
  const more = wind
    ? 'Air circles a low counterclockwise and a high clockwise, and it blows hardest where the pressure lines crowd together.'
    : sat
      ? 'White is cold, high cloud. Gray is low cloud or cold ground.'
      : fc
        ? 'Forecasters redraw this once or twice a day. It has no pressure numbers.'
        : 'Each thin line joins places with the same pressure. Where they crowd together, it’s windy.';
  return (
    `<section id="radar"><h2>Weather map</h2>${o.top}<p class="cap ` +
    `up">${wind && n.wind != null ? `Here now: ${n.dir ? n.dir + ' ' : ''}${n.wind} mph${n.gust > n.wind + 4 ? `, gusts to ${n.gust}` : ''}.` : T.f}</p>` +
    `<div class="map${sat ? ' satm' : ''}" ` +
    `style="width:${W}px;height:${H}px">${sat ? `<div class="fr on">${satellitePictureUrl(V)}<span class="miss"></span></div>` : ''}${wmTiles(V)}<svg ` +
    `viewBox="0 0 ${W} ${H}">${body}</svg><b class="tag">${tag}</b></div>${o.low}
  <div class="tms dys" ` +
    `role="group" ` +
    `aria-label="Day">${D.map((d, k) => `<button data-wday="${k}" class="${k == i ? 'on' : ''}">${d.n}</button>`).join('')}</div>
 ` +
    ` <div class="sg lay" role="group" ` +
    `aria-label="Show">${[
      ['fronts', 'Fronts'],
      ['clouds', 'Clouds'],
      ['wind', 'Wind']
    ]
      .map(
        ([k, n]) =>
          `<button data-wl="${k}" class="${lay == k ? 'on' : ''}" aria-pressed="${lay == k}"${fc && k != 'fronts' ? ' disabled' : ''}>${n}</button>`
      )
      .join('')}</div>
 ` +
    ` <p ` +
    (`class="arn">${T.c}</p>` +
      (wind
        ? `<div class="fk0">` +
          WIND_ARROW_BANDS.map(c => `<span><i class="${c[1]}"></i>${c[2]}</span>`).join('') +
          `</div>`
        : frontKey(new Set(A.F.map(f => f.k)))) +
      `<p `) +
    `class="cap">${wait || more}${fc ? ' Clouds and wind are for now only.' : ''}</p></section>`
  );
}
// ---- drawing ----
const mapProjection = (W, H, at, near) => {
  const span = near ? 21 : 61,
    zf = Math.log2((W * 360) / (span * 256)),
    z = Math.max(4, Math.min(near ? 7 : 6, Math.ceil(zf + 0.35))),
    s = 2 ** (zf - z),
    c = near ? mercatorXY(at.lat, at.lon, z) : mercatorXY(38.6, -96, z);
  return {
    W,
    H,
    z,
    s,
    c,
    near,
    k: W > 500 ? 1.4 : near ? 1.15 : 1,
    xy: ([a, o]) => {
      const q = mercatorXY(a, o, z);
      return [(q[0] - c[0]) * s + W / 2, (q[1] - c[1]) * s + H / 2];
    }
  };
};
const smoothP = (P, n = 7) => {
  const o = [];
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i - 1] || P[i],
      b = P[i],
      c = P[i + 1],
      d = P[i + 2] || c;
    for (let k = 0; k < n; k++) {
      const t = k / n,
        f = j =>
          0.5 *
          (2 * b[j] +
            (c[j] - a[j]) * t +
            (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t +
            (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3);
      o.push([f(0), f(1)]);
    }
  }
  o.push(P[P.length - 1]);
  return o;
};
const FRONT_CLASSES = { COLD: 'qc', WARM: 'qw', OCFNT: 'qo', TROF: 'qt' };
// a front with its teeth: triangles for cold air, half circles for warm, on the side it is moving toward,
// which is how the service orders its points
function frontLine(f, V) {
  let P = f.P.map(V.xy);
  const m = 30;
  if (!P.some(p => p[0] > -m && p[0] < V.W + m && p[1] > -m && p[1] < V.H + m)) return '';
  if (P.length < 40) P = smoothP(P);
  const d = 'M' + P.map(p => p.map(v => v.toFixed(1)).join()).join('L');
  if (f.k == 'TROF') return `<path class="fr0 qt" d="${d}"/>`;
  const G = 17 * V.k,
    R = 4.6 * V.k,
    mark = (x, y, a, tri, side, c) => {
      const co = Math.cos(a),
        s = Math.sin(a),
        pt = (u, v) =>
          [(x + u * co + v * s * side).toFixed(1), (y + u * s - v * co * side).toFixed(1)].join();
      return tri
        ? `<path class="${c}f" d="M${pt(-R, 0)}L${pt(0, R * 1.5)}L${pt(R, 0)}Z"/>`
        : `<path class="${c}f" d="M${pt(-R, 0)}A${R} ${R} 0 0 ${side > 0 ? 1 : 0} ${pt(R, 0)}Z"/>`;
    };
  let o =
      f.k == 'STNRY'
        ? `<path class="fr0 qc" d="${d}"/><path class="fr0 qw" d="${d}" stroke-dasharray="${G} ${G}" stroke-dashoffset="${G / 2}"/>`
        : `<path class="fr0 ${FRONT_CLASSES[f.k]}" d="${d}"/>`,
    acc = 0,
    n = 0;
  for (let i = 1; i < P.length; i++) {
    let [x0, y0] = P[i - 1];
    const [x1, y1] = P[i],
      a = Math.atan2(y1 - y0, x1 - x0);
    let L = Math.hypot(x1 - x0, y1 - y0);
    for (let st = (n ? G : G / 2) - acc; L >= st && n < 400; st = G) {
      x0 += Math.cos(a) * st;
      y0 += Math.sin(a) * st;
      L -= st;
      acc = 0;
      n++;
      o +=
        f.k == 'COLD'
          ? mark(x0, y0, a, 1, 1, 'qc')
          : f.k == 'WARM'
            ? mark(x0, y0, a, 0, 1, 'qw')
            : f.k == 'OCFNT'
              ? mark(x0, y0, a, n % 2, 1, 'qo')
              : mark(x0, y0, a, n % 2, n % 2 ? 1 : -1, n % 2 ? 'qc' : 'qw');
    }
    acc += L;
  }
  return o;
}
function centers(A, V, at) {
  const used = [],
    o = [],
    k = V.k,
    me = at && V.xy([at.lat, at.lon]);
  for (const [L, c] of [
    [A.L.slice().sort((a, b) => (a.p || 0) - (b.p || 0)), 'L'],
    [A.H.slice().sort((a, b) => (b.p || 0) - (a.p || 0)), 'H']
  ])
    for (const h of L) {
      const [x, y] = V.xy(h.ll);
      if (
        x < 13 ||
        x > V.W - 13 ||
        y < 16 ||
        y > V.H - 20 ||
        (y > V.H - 46 && x < 190) ||
        used.some(u => Math.hypot(u[0] - x, u[1] - y) < 26 * k)
      )
        continue;
      used.push([x, y]);
      o.push(
        `<g class="hl0 ${c == 'H' ? 'hh' : 'll'}"><text x="${x.toFixed(1)}" y="${(y + 7).toFixed(1)}" ` +
          (`font-size="${22 * k}">${c}</text>` +
            (h.p
              ? `<text x="${x.toFixed(1)}" y="${(y + 7 + 12.5 * k).toFixed(1)}" font-size="${11.5 * Math.min(k, 1.2)}">${pressureNumber(h.p)}</text>`
              : '') +
            `</g>`)
      );
    }
  if (me) used.push(me);
  return { s: o.join(''), used };
}
// lines of equal pressure by marching squares over the grid, joined end to end and eased
function isobars(Z, V, used) {
  const step = V.near ? 2 : 4,
    S = {};
  for (let j = 0; j < PRESSURE_GRID_ROWS - 1; j++)
    for (let i = 0; i < PRESSURE_GRID_COLUMNS - 1; i++) {
      const c = [Z[j][i], Z[j][i + 1], Z[j + 1][i + 1], Z[j + 1][i]];
      if (c.includes(null)) continue;
      const K = [
        [j, i],
        [j, i + 1],
        [j + 1, i + 1],
        [j + 1, i]
      ];
      for (let l = Math.ceil(Math.min(...c) / step) * step; l <= Math.max(...c); l += step) {
        const P = [];
        for (let e = 0; e < 4; e++) {
          const a = c[e],
            b = c[(e + 1) % 4];
          if (a < l != b < l) {
            const t = (l - a) / (b - a),
              A = K[e],
              B = K[(e + 1) % 4];
            P.push([22 + A[0] + (B[0] - A[0]) * t, -127 + A[1] + (B[1] - A[1]) * t]);
          }
        }
        for (let k = 0; k + 1 < P.length; k += 2) (S[l] = S[l] || []).push([P[k], P[k + 1]]);
      }
    }
  let o = '',
    tag = '';
  const put = used.concat(
      US_CITIES.slice(0, V.near ? 200 : 45).map(c => {
        const p = V.xy([c.lat, c.lon]);
        return [p[0], p[1] - 9];
      })
    ),
    key = p => p[0].toFixed(3) + ',' + p[1].toFixed(3);
  for (const l in S) {
    const ends = new Map(),
      L = S[l].map(s => ({ s, u: 0 }));
    for (const e of L)
      for (const p of e.s) {
        const k = key(p);
        ends.has(k) ? ends.get(k).push(e) : ends.set(k, [e]);
      }
    const grow = c => {
      for (;;) {
        const k = key(c[c.length - 1]),
          e = (ends.get(k) || []).find(e => !e.u);
        if (!e) return;
        e.u = 1;
        c.push(key(e.s[0]) == k ? e.s[1] : e.s[0]);
      }
    };
    for (const e of L) {
      if (e.u) continue;
      e.u = 1;
      let c = [e.s[0], e.s[1]];
      grow(c);
      c.reverse();
      grow(c);
      if (c.length < 5) continue;
      for (let r = 0; r < 2; r++)
        c = c.map((p, i) =>
          i && i < c.length - 1 ? [0, 1].map(j => (c[i - 1][j] + 2 * p[j] + c[i + 1][j]) / 4) : p
        );
      const q = c.map(V.xy);
      if (!q.some(p => p[0] > 0 && p[0] < V.W && p[1] > 0 && p[1] < V.H)) continue;
      o += 'M' + q.map(p => p.map(v => v.toFixed(1)).join()).join('L');
      const m =
        q.length > 12 &&
        [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8, 0.12, 0.88]
          .map(f => q[Math.floor(q.length * f)])
          .find(
            m =>
              m[0] > 20 &&
              m[0] < V.W - 20 &&
              m[1] > 14 &&
              m[1] < V.H - 12 &&
              !(m[1] > V.H - 44 && m[0] < 195) &&
              !put.some(u => Math.abs(u[0] - m[0]) < 36 && Math.abs(u[1] + 5 - m[1]) < 24)
          );
      if (m) {
        put.push(m);
        tag += `<text class="ibt" x="${m[0].toFixed(1)}" y="${(m[1] + 3.5).toFixed(1)}">${pressureNumber(+l)}</text>`;
      }
    }
  }
  return `<path class="ib0" d="${o}"/>${tag}`;
}
// measured wind, one arrow for each small square of the map
const WIND_ARROW_BANDS = [
  [0, 'wa0', 'Under 5'],
  [5, 'wa1', '5 to 11'],
  [12, 'wa2', '12 to 19'],
  [20, 'wa3', '20 to 29'],
  [30, 'wa4', '30 mph and up']
];
function windArrows(S, V, used) {
  const g = 23 * V.k * (V.near ? 1.15 : 1),
    C = {};
  for (const s of S) {
    const [x, y] = V.xy([s.a, s.o]);
    if (
      x < 6 ||
      x > V.W - 6 ||
      y < 6 ||
      y > V.H - 6 ||
      (y > V.H - 42 && x < 230) ||
      used.some(u => Math.abs(u[0] - x) < 17 * V.k && y > u[1] - 15 * V.k && y < u[1] + 24 * V.k)
    )
      continue;
    const k = Math.floor(x / g) + ',' + Math.floor(y / g),
      d = Math.hypot((x % g) - g / 2, (y % g) - g / 2);
    if (!C[k] || d < C[k].z) C[k] = { z: d, x, y, s: s.s, d: s.d };
  }
  return Object.values(C)
    .map(c =>
      c.s < 2
        ? `<circle class="wdt" cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="1.8"/>`
        : windArrow(
            c.d,
            c.x,
            c.y,
            (9 + Math.min(12, c.s * 0.45)) * Math.min(V.k, 1.25),
            WIND_ARROW_BANDS.reduce((a, b) => (c.s >= b[0] ? b : a))[1]
          )
    )
    .join('');
}
// what is around you, in words: the closest front, high and low
const FRONT_NAMES = { COLD: 'cold front', WARM: 'warm front', STNRY: 'stalled front', OCFNT: 'merged front' };
function frontsAround(A, place) {
  const far = d =>
      d < 25
        ? 'right over you'
        : `${d < 100 ? Math.max(25, Math.round(d / 25) * 25) : Math.round(d / 50) * 50} miles`,
    by = L =>
      L.map(h => ({ ...h, d: milesBetween(place.lat, place.lon, ...h.ll) })).sort((a, b) => a.d - b.d)[0],
    hours = by(A.H.filter(h => !h.p || h.p >= 1016)),
    L = by(A.L.filter(h => !h.p || h.p < 1018)),
    f = A.F.filter(x => x.k != 'TROF')
      .map(
        x =>
          (x.P.length < 40 ? smoothP(x.P) : x.P)
            .map(q => ({ k: x.k, q, d: milesBetween(place.lat, place.lon, ...q) }))
            .sort((a, b) => a.d - b.d)[0]
      )
      .sort((a, b) => a.d - b.d)[0];
  const one = (h, n) => {
    if (!h) return '';
    if (h.d < 60) return `A ${n} is right over you.`;
    const c = nearCity(h.ll);
    return `The closest ${n} is ${far(h.d)} ${bearingTo(place.lat, place.lon, ...h.ll)}${c ? `, near ${c}` : ''}.`;
  };
  return {
    f:
      !f || f.d >= 600
        ? 'No front within 600 miles of you.'
        : f.d < 25
          ? `A ${FRONT_NAMES[f.k]} is right over you.`
          : `A ${FRONT_NAMES[f.k]} is ${far(f.d)} ${bearingTo(place.lat, place.lon, ...f.q)} of you.`,
    c: [one(L, 'low'), one(hours, 'high')].filter(Boolean).join(' '),
    hi: hours,
    lo: L
  };
}
const frontKey = o => {
  const T = (x, y) => `<path class="qcf" d="M${x} ${y}l4.500-7 4.500 7Z"/>`,
    C = (x, y, u) => `<path class="qwf" d="M${x} ${y}a4.500 4.500 0 0 ${u} 9 0Z"/>`,
    l = (c, a, b, y) => `<path class="fr0 ${c}" d="M${a} ${y}H${b}"/>`,
    I = {
      COLD: l('qc', 0, 34, 9) + T(4, 9) + T(20, 9),
      WARM: l('qw', 0, 34, 9) + C(4, 9, 1) + C(20, 9, 1),
      STNRY: l('qc', 0, 17, 6) + l('qw', 17, 34, 6) + T(4, 6) + C(21, 6, 0),
      OCFNT: l('qo', 0, 34, 9) + T(4, 9).replace('qcf', 'qof') + C(20, 9, 1).replace('qwf', 'qof'),
      TROF: l('qt', 0, 34, 6)
    },
    N = {
      COLD: 'Colder air moving in',
      WARM: 'Warmer air moving in',
      STNRY: 'Stalled',
      OCFNT: 'Cold caught up with warm',
      TROF: 'Line of low pressure'
    };
  return `<div class="fk0">${Object.keys(N)
    .filter(k => o.has(k))
    .map(k => `<span><svg viewBox="0 0 34 12" aria-hidden="true">${I[k]}</svg>${N[k]}</span>`)
    .join('')}</div>`;
};
const cityDots = (V, skip, big) =>
  US_CITIES.slice(0, big ? 45 : 200)
    .map(c => {
      const p = V.xy([c.lat, c.lon]);
      return { n: c.n, x: p[0], y: p[1] };
    })
    .filter(
      c =>
        c.x > 28 &&
        c.x < V.W - 28 &&
        c.y > 20 &&
        c.y < V.H - 14 &&
        !(c.x < 200 && c.y > V.H - 44) &&
        Math.hypot(c.x - V.W / 2, c.y - V.H / 2) > (V.near ? 26 : 0) &&
        !skip.some(u => Math.abs(u[0] - c.x) < 44 && Math.abs(u[1] - c.y) < 30)
    )
    .reduce(
      (a, c) => (a.some(b => Math.abs(b.x - c.x) < 78 && Math.abs(b.y - c.y) < 26) ? a : a.concat(c)),
      []
    )
    .map(
      c =>
        `<circle class="cd" cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="2"/><text class="ct" ` +
        `x="${c.x.toFixed(1)}" y="${(c.y - 5).toFixed(1)}">${c.n}</text>`
    )
    .join('');
const wmTiles = V => mapTiles(V.W, V.H, V.c[0], V.c[1], V.z, V.s, 'c/tile.py/1.0.0/usstates', 'sta'),
  youDot = (V, at) => {
    const [x, y] = V.xy([at.lat, at.lon]);
    return `<circle class="you" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${V.near ? 6 : 5}"/>`;
  };
