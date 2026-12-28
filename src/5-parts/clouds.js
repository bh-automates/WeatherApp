// ---- drawings of the ten kinds of cloud, built from many small rounded lumps, soft patches and hair-thin
// streaks. The same cloud always looks the same ----
const seededRandom = s => () => (s = (s * 16807) % 2147483647) / 2147483647,
  oneDecimal = v => +v.toFixed(1);
const cloudBall = (x, y, r) =>
  `M${oneDecimal(x - r)} ${oneDecimal(y)}a${oneDecimal(r)} ${oneDecimal(r)} 0 1 1 ${oneDecimal(2 * r)} ` +
  `0a${oneDecimal(r)} ${oneDecimal(r)} 0 1 1 ${oneDecimal(-2 * r)} 0`;
// a heap with a flat bottom: x, b: its left end and bottom; w, h: its size; n: lumps along the top
function cloudHeap(r, id, x, b, w, h, n, tone = '', end = 0) {
  const T = [],
    m = 0.36 + 0.28 * r();
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n,
      e = i % (n - 1) ? Math.max(0, 1 - Math.abs(t - m) / (t < m ? m : 1 - m)) ** 0.62 : end,
      R = Math.min((w / n) * (i % (n - 1) ? 0.62 + 0.42 * r() : end ? 0.72 : 0.6), h * 0.46);
    T.push([
      x + R + (w - 2 * R) * (n > 1 ? i / (n - 1) : 0.5),
      b - R - (h - 2 * R) * Math.min(1, e * (0.82 + 0.24 * r())),
      R
    ]);
  }
  const F = [];
  for (let i = 0; i < n - 1; i++) {
    const p = T[i],
      q = T[i + 1],
      R = (p[2] + q[2]) * 0.46,
      y = (p[1] + q[1]) / 2;
    F.push([(p[0] + q[0]) / 2 + R * (r() - 0.5) * 0.5, Math.min(b - R, y + (b - y) * (0.36 + 0.2 * r())), R]);
  }
  const body =
    `M${oneDecimal(T[0][0])} ${oneDecimal(b)}L${T.map(p => oneDecimal(p[0]) + ' ' + oneDecimal(p[1])).join('L')}L${oneDecimal(T[n - 1][0])} ${oneDecimal(b)}Z` +
    T.concat(F)
      .map(p => cloudBall(...p))
      .join('');
  return (
    `<path d="${body}" fill="url(#${id}b${tone})"/>` +
    T.concat(F)
      .map(
        p =>
          `<circle cx="${oneDecimal(p[0] - p[2] * 0.08)}" cy="${oneDecimal(p[1] - p[2] * 0.1)}" r="${oneDecimal(p[2] * 0.88)}" fill="url(#${id}h${tone})"/>`
      )
      .join('')
  );
}
const cloudSoft = (id, x, y, rx, ry, g = 's') =>
  `<ellipse cx="${oneDecimal(x)}" cy="${oneDecimal(y)}" rx="${oneDecimal(rx)}" ry="${oneDecimal(ry)}" fill="url(#${id}${g})"/>`;
// a wisp of ice: a tuft with hairs that trail away and bend down
function cloudWisp(r, x, y, w, h) {
  let o = '';
  for (let i = 0; i < 9; i++) {
    const t = i / 8,
      x0 = x + w * (0.62 + 0.3 * r()),
      y0 = y + h * (0.1 + 0.5 * t),
      x1 = x + w * 0.1 * r(),
      y1 = y0 + h * (0.25 + 0.3 * r());
    o +=
      `<path class="cw" ` +
      `style="stroke-width:${oneDecimal(0.7 + 1.5 * r())};opacity:${oneDecimal(0.35 + 0.5 * r())}" ` +
      `d="M${oneDecimal(x0 + w * 0.1)} ${oneDecimal(y0 - h * (0.12 + 0.1 * r()))}q${oneDecimal(-w * 0.04)} ${oneDecimal(-h * 0.14)} ${oneDecimal(-w * 0.12)} ${oneDecimal(h * 0.06)}Q${oneDecimal(x + w * 0.4)} ${oneDecimal(y0 + h * 0.04)} ${oneDecimal(x1)} ${oneDecimal(y1)}"/>`;
  }
  return o;
}
// one kind over a box: x, y, w, h; c: percent of the box it covers; id: the start of its colors' names
function cloudArt(k, x, y, w, h, c, id, sn) {
  const pic = h > 60,
    r = seededRandom(55433 + k.charCodeAt(0) * 131 + k.charCodeAt(1)),
    full = c >= 93,
    W = full ? w + 24 : (w * c) / 100,
    X = full ? x - 12 : x + (w - W) * r(),
    b = y + h;
  // where the pieces go: n places in a row, and the share of them that is filled
  const spots = (n, m = n) => {
    const A = [...Array(n).keys()]
      .map(i => [pic ? Math.abs(i - (n - 1) / 2) + r() * n * 0.45 : r(), i])
      .sort((a, b) => a[0] - b[0])
      .slice(0, m)
      .map(a => a[1]);
    return A.sort((a, b) => a - b);
  };
  const sheet = (g, m, ry, dy = 0) => {
    let o = '';
    const n = Math.max(pic ? 6 : 3, Math.round(W / 34));
    for (let j = 0; j < m; j++)
      for (let i = 0; i < n; i++)
        o += cloudSoft(
          id,
          X + (W * (i + 0.5)) / n + (r() - 0.5) * 12,
          y + dy + ((h - dy) * (j + 0.5)) / m + (r() - 0.5) * h * 0.12,
          (W / n) * ((pic ? 1.7 : 1) + 0.35 * r()),
          ry * (0.8 + 0.4 * r()),
          g
        );
    return o;
  };
  if (k == 'ci') {
    if (pic)
      return (
        cloudWisp(r, x + 4, y + h * 0.06, w * 0.62, h * 0.5) +
        cloudWisp(r, x + w * 0.3, y + h * 0.3, w * 0.66, h * 0.5) +
        (c > 50 ? cloudWisp(r, x + w * 0.42, y - h * 0.1, w * 0.5, h * 0.4) : '')
      );
    const n = Math.max(2, Math.round(w / 52)),
      m = Math.max(1, Math.round((n * c) / 75));
    return spots(n, Math.min(n, m))
      .map(i => cloudWisp(r, x + (w * i) / n - 4, y + h * (0.02 + 0.3 * r()), (w / n) * 1.15, h * 0.72))
      .join('');
  }
  if (k == 'cs') {
    let o = sheet('v', 2, h * 0.42);
    for (let i = 0; i < Math.round(W / (pic ? 6 : 15)); i++) {
      const a = X + W * r() * 0.86,
        l = W * (0.12 + 0.2 * r()),
        q = y + h * (0.12 + 0.76 * r());
      o +=
        `<path class="cw" ` +
        `style="stroke-width:${oneDecimal(0.5 + r())};opacity:${oneDecimal((pic ? 0.3 : 0.15) + 0.3 * r())}" ` +
        `d="M${oneDecimal(a)} ${oneDecimal(q)}q${oneDecimal(l / 2)} ${oneDecimal(-h * 0.1)} ${oneDecimal(l)} ${oneDecimal(-h * 0.04)}"/>`;
    }
    return o;
  }
  if (k == 'as') {
    let o = sheet('g', 2, h * 0.44);
    if (pic)
      for (let j = 0; j < 5; j++)
        for (let i = 0; i < 3; i++)
          o += cloudSoft(
            id,
            x + (w * (i + 0.2 + 0.6 * r())) / 3,
            y + h * (0.12 + 0.18 * j) + (r() - 0.5) * 5,
            w * (0.2 + 0.12 * r()),
            h * (0.035 + 0.03 * r()),
            j % 2 ? 's' : 'd'
          );
    for (let i = 0; i < Math.round(W / 20); i++) {
      const a = X + W * r() * 0.8,
        l = W * (0.14 + 0.22 * r()),
        q = y + h * (0.2 + 0.65 * r());
      o += cloudSoft(id, a + l / 2, q, l / 2, h * (0.05 + 0.06 * r()), i % 4 ? 'd' : 'v');
    }
    return o;
  }
  if (k == 'st') {
    let o = !full
      ? sheet('g', 2, h * 0.3)
      : `<rect x="${oneDecimal(X)}" y="${oneDecimal(y)}" width="${oneDecimal(W)}" ` +
        `height="${oneDecimal(h * 0.86)}" rx="${oneDecimal(h * 0.1)}" fill="url(#${id}bd)"/>`;
    const n = Math.max(4, Math.round(W / 26));
    for (let i = 0; i < n; i++)
      o += cloudSoft(id, X + (W * (i + 0.5)) / n, y + h * (0.16 + 0.1 * r()), (W / n) * 1.3, h * 0.2, 'g');
    for (let i = 0; i < n; i++)
      o += cloudSoft(
        id,
        X + (W * (i + 0.5)) / n + (r() - 0.5) * 10,
        y + h * (0.56 + 0.14 * r()),
        (W / n) * (1 + 0.7 * r()),
        h * (0.15 + 0.12 * r()),
        'd'
      );
    return o;
  }
  if (k == 'ns') {
    let o = '';
    const n = Math.round(w / 11);
    for (let i = 0; i < n; i++) {
      const a = x + (w * (i + r())) / n,
        q = y + h * (0.56 + 0.16 * r());
      o += sn
        ? [0, 0.16, 0.31]
            .map(
              d =>
                `<circle class="csn" cx="${oneDecimal(a + h * 0.12 * r())}" cy="${oneDecimal(q + h * (d + 0.04 * r()))}" r="${oneDecimal(0.9 + 0.6 * r())}"/>`
            )
            .join('')
        : `<path class="crn" d="M${oneDecimal(a)} ${oneDecimal(q)}l${oneDecimal(-h * 0.07)} ${oneDecimal(h * (0.18 + 0.16 * r()))}"/>`;
    }
    const m = Math.max(4, Math.round(w / 30));
    o +=
      `<rect x="${oneDecimal(x - 12)}" y="${oneDecimal(y - (pic ? 14 : 4))}" width="${oneDecimal(w + 24)}" ` +
      `height="${oneDecimal(h * (pic ? 0.86 : 0.74))}" fill="url(#${id}bk)"/>`;
    for (let j = 0; j < 2; j++)
      for (let i = 0; i <= m; i++)
        o += cloudSoft(
          id,
          x + (w * i) / m + (r() - 0.5) * 14,
          y + h * (j ? 0.5 + 0.1 * r() : 0.02 + 0.1 * r()),
          (w / m) * (0.8 + 0.5 * r()),
          h * (j ? 0.15 + 0.1 * r() : 0.12),
          j ? 'k' : 'd'
        );
    return o;
  }
  if (k == 'fg') {
    let o = '';
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 4; i++)
        o += cloudSoft(
          id,
          x + (w * (i + 0.5)) / 4 + (r() - 0.5) * w * 0.16,
          y + h * (0.2 + 0.18 * j) + (r() - 0.5) * h * 0.06,
          w * (0.2 + 0.14 * r()),
          h * (0.11 + 0.05 * r()),
          j % 2 ? 'v' : 'g'
        );
    return o;
  }
  if (k == 'cb') {
    const m = x + w * 0.5,
      t = y + h * 0.1,
      u = Math.min(w * 0.9, h * 1.25),
      a = m - u * 0.46,
      z = m + u * 0.54;
    let o = '';
    const n = 9;
    for (let i = 0; i < n; i++)
      o +=
        `<path class="crn" ` +
        `d="M${oneDecimal(m - u * 0.24 + (u * 0.48 * i) / (n - 1))} ${oneDecimal(b - h * 0.2)}l${oneDecimal(-h * 0.03)} ${oneDecimal(h * 0.17)}"/>`;
    o +=
      `<path ` +
      `d="M${oneDecimal(a)} ${oneDecimal(t + h * 0.03)}Q${oneDecimal(m - u * 0.2)} ${oneDecimal(t - h * 0.08)} ${oneDecimal(m)} ${oneDecimal(t - h * 0.07)}Q${oneDecimal(m + u * 0.3)} ${oneDecimal(t - h * 0.07)} ${oneDecimal(z)} ${oneDecimal(t + h * 0.05)}Q${oneDecimal(m + u * 0.3)} ${oneDecimal(t + h * 0.15)} ${oneDecimal(m + u * 0.15)} ${oneDecimal(t + h * 0.3)}H${oneDecimal(m - u * 0.15)}Q${oneDecimal(m - u * 0.22)} ${oneDecimal(t + h * 0.13)} ${oneDecimal(a)} ${oneDecimal(t + h * 0.03)}Z" ` +
      `fill="url(#${id}b)"/>`;
    for (const [q, ww, hh] of [
      [0.46, 0.36, 0.3],
      [0.62, 0.46, 0.3],
      [0.82, 0.62, 0.32]
    ])
      o += cloudHeap(r, id, m - (u * ww) / 2, y + h * q, u * ww, h * hh, q > 0.8 ? 7 : 5, q > 0.8 ? 'k' : '');
    return (
      o +
      (`<path class="cbt" ` +
        `d="M${oneDecimal(m + u * 0.05)} ${oneDecimal(b - h * 0.19)}l${oneDecimal(-h * 0.045)} ${oneDecimal(h * 0.08)}h${oneDecimal(h * 0.045)}l${oneDecimal(-h * 0.035)} ${oneDecimal(h * 0.09)}"/>`)
    );
  }
  if (k == 'ac') {
    let o = '';
    for (const [j, [f, p]] of (pic
      ? [
          [0.24, 25],
          [0.45, 21],
          [0.63, 16],
          [0.78, 12]
        ]
      : [
          [0.42, 31],
          [0.98, 31]
        ]
    ).entries()) {
      const n = Math.ceil(w / p) + (pic ? j % 2 : 1),
        q = pic ? (w - n * p) / 2 : (j % 2) * p * 0.45 - p * 0.5;
      for (const i of spots(n, Math.max(1, Math.round(((n * c) / 100) * 1.05))))
        o += cloudHeap(
          r,
          id,
          x + q + i * p + (r() - 0.5) * 3,
          y + h * f + (r() - 0.5) * 2.4,
          p * (0.84 + 0.2 * r()),
          p * (0.46 + 0.12 * r()),
          4,
          '',
          0.42
        );
    }
    return o;
  }
  if (k == 'sc') {
    let o = '';
    const R = pic ? 4 : 2;
    for (let j = 0; j < R; j++) {
      const p = pic ? [52, 44, 34, 24][j] : 56,
        n = pic ? Math.ceil(w / p) : Math.ceil(w / p) + 1,
        q = pic ? (w - n * p) / 2 : -p * 0.5 + (j % 2) * p * 0.4;
      for (const i of spots(n, Math.max(1, Math.round((n * c) / 100 + (pic ? 0.35 : 0)))))
        o += cloudHeap(
          r,
          id,
          x + q + i * p + (r() - 0.5) * p * 0.3 - p * 0.08,
          y + h * (pic ? [0.36, 0.62, 0.8, 0.93][j] : 0.62 + 0.36 * j) + (r() - 0.5) * 3,
          p * (1.12 + 0.3 * r()),
          p * (0.32 + 0.14 * r()),
          5 + Math.round(2 * r()),
          'd'
        );
    }
    return o;
  }
  // cumulus: a few heaps of different sizes
  if (pic)
    return [
      [0.62, 0.36, 0.34],
      [0.02, 0.5, 0.42],
      [0.5, 0.68, 0.3],
      [0.2, 0.95, 0.66]
    ]
      .filter((q, i) => c >= [45, 0, 30, 0][i])
      .map(q => cloudHeap(r, id, x + w * q[0], y + h * q[1], w * q[2], w * q[2] * 0.62, q[2] > 0.6 ? 8 : 5))
      .join('');
  const n = Math.max(3, Math.round(w / 60)),
    m = Math.max(1, Math.min(n, Math.round((n * c) / 60)));
  return spots(n, m)
    .map(i => {
      const q = (w / n) * 1.02 * (0.72 + 0.28 * r());
      return cloudHeap(r, id, x + (w * i) / n + (w / n - q) / 2, b - 2, q, Math.min(h * 0.96, q * 0.66), 6);
    })
    .join('');
}
// the colors of one drawing. Day and night share the shapes
const cloudInk = id => {
  const lin = (n, ...s) =>
      `<linearGradient id="${id}${n}" x1="0" y1="0" x2="0" ` +
      `y2="1">${s.map(([o, c, a = 1]) => `<stop offset="${o}" class="${c}"${a < 1 ? ` stop-opacity="${a}"` : ''}/>`).join('')}</linearGradient>`,
    rad = (n, x, y, ...s) =>
      `<radialGradient id="${id}${n}" cx="${x}" cy="${y}" r=".5" fx="${x}" ` +
      `fy="${y}">${s.map(([o, c, a]) => `<stop offset="${o}" class="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`;
  return (
    `<defs>${lin('b', [0, 'g1'], [0.5, 'g2'], [1, 'g3'])}` +
    lin('bd', [0, 'g3', 0], [0.22, 'g3', 0.9], [0.55, 'g3', 1], [0.8, 'g4', 0.8], [1, 'g4', 0]) +
    `` +
    lin('bk', [0, 'g4', 0], [0.16, 'g4', 0.95], [0.6, 'g5', 1], [0.8, 'g5', 0.75], [1, 'g5', 0]) +
    `` +
    rad('h', 0.44, 0.4, [0, 'g1', 0.95], [0.55, 'g1', 0.5], [1, 'g1', 0]) +
    `` +
    rad('hd', 0.44, 0.38, [0, 'g1', 0.8], [0.55, 'g2', 0.45], [1, 'g2', 0]) +
    `` +
    rad('hk', 0.44, 0.38, [0, 'g3', 0.75], [1, 'g3', 0]) +
    `` +
    rad('u', 0.5, 0.5, [0, 'g0', 0.95], [0.35, 'g0', 0.7], [1, 'g0', 0]) +
    `` +
    rad('s', 0.5, 0.5, [0, 'g1', 0.8], [0.6, 'g1', 0.4], [1, 'g1', 0]) +
    `` +
    rad('v', 0.5, 0.5, [0, 'g1', 0.42], [0.6, 'g1', 0.26], [1, 'g1', 0]) +
    `` +
    rad('g', 0.5, 0.5, [0, 'g3', 0.95], [0.6, 'g3', 0.6], [1, 'g3', 0]) +
    `` +
    rad('d', 0.5, 0.5, [0, 'g4', 0.8], [0.6, 'g4', 0.45], [1, 'g4', 0]) +
    `` +
    rad('k', 0.5, 0.5, [0, 'g5', 0.95], [0.6, 'g5', 0.6], [1, 'g5', 0]) +
    `</defs>`
  );
};
const cloudSet = (R, id, pic) =>
  ['high', 'mid', 'low', 'all']
    .map(b =>
      R.S.filter(s => s.b == b)
        .map(s => {
          const [y, h] = pic
            ? CLOUD_PICTURE_SPOTS[s.k] || [10, 76]
            : s.k == 'ns' && b == 'low'
              ? [112, 146]
              : CLOUD_BOXES[b];
          return cloudArt(s.k, 0, y, pic ? 100 : 350, h, s.c, id, R.sn);
        })
        .join('')
    )
    .join('');
// clouds over the whole-sky view, over the stars and under their names. Straight up is the middle, so clouds
// are biggest there and smaller toward the edge. They turn with the sky but stay upright
function domeClouds(R, face, id, mini) {
  if (!R || !R.S.length) return '';
  const C = 200,
    Q = 184,
    G = 137.508;
  const layer = s => {
    const r = seededRandom(9001 + s.k.charCodeAt(0) * 97 + s.k.charCodeAt(1) * 31),
      sheet = {
        cs: ['v', 'v', 0.8],
        as: ['g', 'd', 0.86],
        st: ['g', 'd', 0.9],
        ns: ['d', 'k', 0.92],
        fg: ['g', 'v', 0.85]
      }[s.k],
      a0 = 360 * r(),
      n = Math.round(
        (sheet ? 26 : { ac: 78, sc: 38, cu: 22, ci: 20, cb: 16 }[s.k]) * (mini ? (sheet ? 0.7 : 0.5) : 1)
      ),
      big = mini ? 1.4 : 1;
    // points spread evenly over the sky, filled bank by bank, so a half-covered sky has clear parts too
    const P = Array.from({ length: n }, (_, i) => {
      const d = Math.sqrt((i + 0.5) / n) * (0.94 + 0.08 * r()),
        az = i * G + (r() - 0.5) * 24,
        x = d * sinDeg(az),
        y = d * cosDeg(az);
      return {
        d,
        az,
        q: Math.sin(2.6 * x + 1.7 * y + a0) + 0.7 * Math.sin(3.9 * y - 2.2 * x + 2 * a0) + 0.55 * r()
      };
    })
      .sort((a, b) => b.q - a.q)
      .slice(0, Math.max(1, Math.round(n * Math.min(1, s.c / 93))))
      .map(p => {
        const a = p.az - face + 180;
        return {
          x: C - Q * p.d * sinDeg(a),
          y: C - Q * p.d * cosDeg(a),
          z: (1.08 - 0.62 * p.d ** 1.6) * big
        };
      })
      .sort((a, b) => b.z - a.z);
    if (sheet) {
      const [g, h, o] = sheet;
      return (
        `<g ` +
        (`opacity="${o}">` +
          (s.c >= 93 ? `<circle cx="${C}" cy="${C}" r="${Q}" class="dv${s.k}"/>` : '') +
          `` +
          P.map((p, i) => cloudSoft(id, p.x, p.y, (78 + 26 * r()) * p.z, (46 + 18 * r()) * p.z, g)).join('') +
          `` +
          P.filter((_, i) => i % 2)
            .map(p =>
              s.k == 'cs'
                ? `<path class="cw" style="stroke-width:1.3;opacity:.5" ` +
                  `d="M${oneDecimal(p.x - 36 * p.z)} ${oneDecimal(p.y)}q${oneDecimal(32 * p.z)} ${oneDecimal(-13 * p.z)} ${oneDecimal(74 * p.z)} ${oneDecimal(-4 * p.z)}"/>`
                : cloudSoft(id, p.x + (r() - 0.5) * 40, p.y, (66 + 34 * r()) * p.z, (15 + 11 * r()) * p.z, h)
            )
            .join('') +
          `` +
          (s.k == 'cs'
            ? ''
            : P.filter((_, i) => i % 4 == 0)
                .map(p =>
                  cloudSoft(
                    id,
                    p.x + (r() - 0.5) * 60,
                    p.y - 16 * p.z,
                    (58 + 30 * r()) * p.z,
                    (9 + 7 * r()) * p.z,
                    'v'
                  )
                )
                .join('')) +
          `</g>`)
      );
    }
    if (s.k == 'ci')
      return `<g opacity=".85">${P.map(p => cloudWisp(r, p.x - 48 * p.z, p.y - 22 * p.z, 96 * p.z, 46 * p.z)).join('')}</g>`;
    const [w, h, m, t] = {
      ac: [46, 24, 4, ''],
      sc: [98, 36, 6, 'd'],
      cu: [88, 56, 7, ''],
      cb: [112, 72, 8, 'k']
    }[s.k];
    return `<g opacity=".95">${P.map(p => {
      const W = w * p.z * (0.8 + 0.4 * r()),
        H = h * p.z * (0.85 + 0.3 * r());
      return cloudHeap(
        r,
        id,
        p.x - W / 2,
        p.y + H / 2,
        W,
        H,
        mini ? Math.min(m, 5) : m,
        t,
        s.k == 'ac' ? 0.42 : 0
      );
    }).join('')}</g>`;
  };
  return `<g class="nt dcl">${cloudInk(id)}<clipPath id="${id}cp"><circle cx="${C}" cy="${C}" r="${Q}"/></clipPath><g clip-path="url(#${id}cp)">${[
    'high',
    'mid',
    'low',
    'all'
  ]
    .map(b =>
      R.S.filter(s => s.b == b)
        .map(layer)
        .join('')
    )
    .join('')}</g></g>`;
}
const clearSky = up =>
  up
    ? '<circle class="csu" cx="50" cy="42" r="13"/>'
    : [
        [24, 30],
        [43, 18],
        [70, 26],
        [58, 44],
        [33, 56],
        [80, 52],
        [17, 64],
        [61, 68]
      ]
        .map(([x, y], i) => `<circle class="cst" cx="${x}" cy="${y}" r="${i % 3 ? 0.9 : 1.5}"/>`)
        .join('');
// one row of the Sky page: a small round picture with a few facts, which opens in place. On a computer
// (o.all) there is room for all of it at once
const skyTabRow = (k, t, o) => {
  const open = o.all || !FOLDS_SHUT.includes(k);
  return (
    `<div class="fs skr${open ? '' : ' shut'}">` +
    (`<h3>` +
      (o.all
        ? `<span class="skh">${t}</span>`
        : `<button data-fold="${k}" aria-expanded="${open}">` +
          (open
            ? `<span class="skh">${t}</span>`
            : '' +
              (o.pic ||
                '<svg viewBox="0 0 9 9" aria-hidden="true"><circle class="sk0" cx="4.500" cy="4.500" r="4.500"/></svg>') +
              `<span class="skt"><em>${t}</em><strong>${o.name}</strong>` +
              o.L.filter(Boolean)
                .map((x, i) => `<span${i ? '' : ' class="sk1"'}>${x}</span>`)
                .join('') +
              `</span>`) +
          `<i></i></button>`) +
      `</h3>${open ? `<div class="fb">${o.body()}</div>` : ''}</div>`)
  );
};
function cloudCard(model, ahead, all) {
  // ahead: the cloud cover later on, in words
  const s = model.stn,
    m = model.met;
  if (!m && !(s && s.cl)) {
    const e = model.metErr;
    return skyTabRow('kc', 'Clouds', {
      all,
      name: e ? 'No answer' : 'Checking',
      L: [e ? 'Asked again in a few minutes' : 'Getting the readings', ahead],
      body: () =>
        `<p class="cap">${e ? 'The cloud readings didn’t come through. They’re asked for again in a few minutes.' : 'Getting the cloud readings…'}</p>`
    });
  }
  const R = cloudNow(model),
    NM = { low: 'Low', mid: 'Middle', high: 'High', all: 'All heights' };
  const lab = (n, b, y) => {
    const x = R.S.find(q => q.b == b || q.b == 'all') || (b == 'mid' && R.S.find(q => q.k == 'ns'));
    return (
      `<text class="cn1" x="8" ` +
      (`y="${y}">${n}: ` +
        (x
          ? `${CLOUD_KINDS[x.k][0]}${x.alt ? ' or ' + CLOUD_KINDS[x.alt][0] : ''}${x.b == 'all' ? '' : `, ${Math.round(x.c)}%`}`
          : 'clear') +
        `</text>`)
    );
  };
  const cov = R.cov;
  return skyTabRow('kc', 'Clouds', {
    all,
    name: R.name,
    L: [
      !R.m
        ? 'Little or no cloud'
        : R.m.k == 'cb' || R.m.k == 'fg'
          ? CLOUD_KIND_WORDS[R.m.k]
          : `${cov}% of the sky`,
      !R.m || R.m.k == 'cb' || R.m.k == 'fg' ? '' : R.alt ? 'Can’t tell which' : CLOUD_KIND_WORDS[R.m.k],
      ahead
    ],
    pic:
      `<svg class="csc${model.up ? '' : ' nt'}" viewBox="0 0 100 100" ` +
      `aria-hidden="true">${cloudInk('cq')}<rect class="csk" width="100" ` +
      (`height="100"/>` +
        (R.S.length
          ? (model.up && R.m.k == 'cs' ? '<circle class="csu" cx="50" cy="44" r="9"/>' : '') +
            cloudSet(R, 'cq', 1) +
            (!model.up
              ? ''
              : R.m.k == 'cs'
                ? '<circle class="cha" cx="50" cy="44" r="27"/>'
                : R.m.k == 'as' && !R.S.some(s => s.b == 'low')
                  ? cloudSoft('cq', 62, 34, 15, 15, 'u')
                  : '')
          : clearSky(model.up)) +
        `<path `) +
      `class="cgr" d="M0 89q50 -5 100 0V100H0Z"/></svg>`,
    body: () =>
      `<div class="chd">` +
      `<b>${R.name}</b>${R.m ? `<span class="lk${R.alt ? ' q' : ''}">${R.alt ? 'Can’t tell which' : 'Likely'}</span>` : ''}</div>` +
      `<p ` +
      (`class="bsay">` +
        (!R.m
          ? 'Little or no cloud over you.'
          : R.alt == 'st'
            ? 'Either low, lumpy rolls or one flat gray sheet. Look up: lumps mean the first, plain gray the second.'
            : R.alt
              ? 'Either separate puffs or low, lumpy rolls. Look up: blue gaps all around each one mean the first.'
              : capitalize(CLOUD_KINDS[R.m.k][1]) + '.') +
        `</p>
 `) +
      ` <svg class="csc${model.up ? '' : ' nt'}" viewBox="0 0 350 290" role="img" aria-label="A side view of ` +
      `the sky, with cloud at three heights">${cloudInk('cw')}<rect class="csk" width="350" ` +
      `height="290"/>${[86, 170].map(y => `<path class="cdv" d="M0 ${y}H350"/>`).join('')}${cloudSet(R, 'cw')}<text ` +
      `class="cft" x="344" y="82">20,000 ft</text><text class="cft" x="344" y="166">6,500 ft</text><path ` +
      `class="cgr" d="M0 270q90 -9 175 -2t175 -3V290H0Z"/><path class="chm" d="M168 270v-10l8 -7 8 ` +
      `7v10Z"/>${lab('High', 'high', 18)}${lab('Middle', 'mid', 103)}${lab('Low', 'low', 188)}</svg>
  <ul ` +
      `class="why0">${R.S.slice()
        .reverse()
        .map(
          x =>
            `<li><b>${NM[x.b]}: ${CLOUD_KINDS[x.k][0]}${x.alt ? ` or ${CLOUD_KINDS[x.alt][0]}` : ''}</b>${x.w}</li>`
        )
        .join('')}</ul>`
  });
}
