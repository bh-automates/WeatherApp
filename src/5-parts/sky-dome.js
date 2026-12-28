const drawStars = (L, s = 1) =>
  L.map(
    p =>
      `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${(Math.max(0.55, 2.75 - 0.52 * p.m) * s).toFixed(2)}"/>`
  ).join('');
function placeLabels(L, W, H, inside, used = []) {
  const o = [];
  for (const t of L) {
    const w = t.n.length * t.f * 0.48 + 4;
    for (const [u, v] of t.c == 'cn'
      ? [
          [0, 0],
          [0, -15],
          [0, 15],
          [-26, 0],
          [26, 0],
          [-22, -22],
          [22, -22],
          [-22, 22],
          [22, 22],
          [0, -32],
          [0, 30],
          [-46, 14],
          [46, 14],
          [-46, -14],
          [46, -14]
        ]
      : t.c == 'sn'
        ? [
            [0, 0],
            [0, -20]
          ]
        : [[0, 0]]) {
      const x = t.x + u,
        y = t.y + v,
        box = [x - w / 2, y - t.f, x + w / 2, y + 3];
      if (
        box[0] < 2 ||
        box[2] > W - 2 ||
        box[1] < 2 ||
        box[3] > H - 2 ||
        (inside && !inside(box)) ||
        used.some(u => box[0] < u[2] && box[2] > u[0] && box[1] < u[3] && box[3] > u[1])
      )
        continue;
      used.push(box);
      o.push(`<text class="${t.c}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${t.f}">${t.n}</text>`);
      break;
    }
  }
  return o.join('');
}
function starNames(S, pr, W, H, inside) {
  const w = c => {
      const i = FAMOUS_CONSTELLATIONS.indexOf(c.n);
      return i < 0 ? 50 + c.k * 10 : i;
    },
    L = [],
    keep = S.planets
      .concat(S.moon)
      .filter(p => p.alt > 0)
      .map(p => [pr(p), p === S.moon ? 10 : 5])
      .filter(a => a[0])
      .map(([a, r]) => [a.x - r, a.y - r, a.x + r, a.y + r]);
  S.planets.forEach(p => {
    const a = pr(p);
    if (a) L.push({ n: p.n, x: a.x, y: a.y - 8, f: 13.5, c: 'pn' });
  });
  if (S.moon.alt > 3) {
    const a = pr(S.moon);
    if (a) L.push({ n: 'Moon', x: a.x, y: a.y - 15, f: 13.5, c: 'pn' });
  }
  S.con
    .filter(c => c.up > 0.6 && c.k < 3)
    .sort((a, b) => w(a) - w(b))
    .forEach(c => {
      const a = pr(c);
      if (a) L.push({ n: c.n, x: a.x, y: a.y, f: 13, c: 'cn' });
    });
  S.named.forEach(s => {
    const a = pr(s);
    if (a) L.push({ n: s.n, x: a.x, y: a.y + 14, f: 11.5, c: 'sn' });
  });
  return placeLabels(L, W, H, inside, keep);
}
const conLines = (S, pr) =>
  S.con
    .map(c =>
      c.lines
        .map(l => {
          let d = '',
            pen = 0;
          for (const p of l) {
            const a = p.alt > 0 && pr(p);
            if (!a) {
              pen = 0;
              continue;
            }
            d += (pen ? 'L' : 'M') + a.x.toFixed(1) + ' ' + a.y.toFixed(1);
            pen = 1;
          }
          return d;
        })
        .join('')
    )
    .join('');
const drawPlanets = (S, pr) =>
  S.planets
    .map(p => {
      const a = pr(p);
      return a ? `<circle class="plt" cx="${a.x.toFixed(1)}" cy="${a.y.toFixed(1)}" r="3.6"/>` : '';
    })
    .join('') +
  (S.moon.alt > 0 && pr(S.moon)
    ? (a => moonGroup(S.moon.age, a.x.toFixed(1), a.y.toFixed(1), 9, 0))(pr(S.moon))
    : '');
// the whole sky as a circle, as when you look up: straight up in the middle, the horizon round the edge. The
// way you face is at the bottom
const DOME_DIRECTION_WORDS = [
    'north',
    'northeast',
    'east',
    'southeast',
    'south',
    'southwest',
    'west',
    'northwest'
  ],
  DOME_DIRECTION_LETTERS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
function drawDome(S, face = 0, over = '') {
  const R = 184,
    C = 200,
    on = (r, az) => ({ x: C - r * sinDeg(az - face + 180), y: C - r * cosDeg(az - face + 180) }),
    pr = p => on((R * (90 - p.alt)) / 90, p.az),
    inside = b =>
      [
        [0, 1],
        [2, 1],
        [0, 3],
        [2, 3]
      ].every(([i, j]) => Math.hypot(b[i] - C, b[j] - C) < R - 2);
  return (
    `<svg class="nsky" viewBox="0 0 400 400" role="img" aria-label="The whole sky, ` +
    `with ${DOME_DIRECTION_WORDS[face / 45]} at the bottom."><circle class="nbg" cx="${C}" cy="${C}" ` +
    `r="${R}"/><g class="str">${drawStars(S.stars.map(p => ({ ...pr(p), m: p.m })))}</g><path ` +
    `class="cl0" ` +
    `d="${conLines(S, pr)}"/>${drawPlanets(S, pr)}${over}${starNames(S, pr, 400, 400, inside)}${DOME_DIRECTION_LETTERS.map(
      (n, k) => {
        if (k % 2 && k * 45 != face) return '';
        const p = on(193, k * 45);
        return `<text class="cmp${k * 45 == face ? ' me' : ''}" x="${p.x.toFixed(1)}" y="${(p.y + 5).toFixed(1)}">${n}</text>`;
      }
    ).join('')}</svg>`
  );
}
// where to look, from the way you face
const whereToLook = (az, face) => {
  const d = signedAngle(az - face),
    a = Math.abs(d),
    s = d < 0 ? 'left' : 'right';
  return a < 23
    ? 'straight ahead'
    : a < 68
      ? `ahead to your ${s}`
      : a < 113
        ? `to your ${s}`
        : a < 158
          ? `behind you, to the ${s}`
          : 'behind you';
};
function skyView(model, ms, at, tz, o = {}) {
  // o: {t: which time, face: the way you face, in degrees}
  const T = darkTimes(ms, at, tz),
    i = Math.min(o.t || 0, T.length - 1),
    t = T[i].ms,
    z = inTimeZone(tz),
    q = z(t),
    S = heavens(t, at),
    face = o.face || 0,
    ck = x => {
      const a = z(x);
      return a.m ? clockText(a.h + a.m / 60) : hourLabel(a.h);
    };
  const h = model && model.H.find(x => x.ms <= t && x.ms + 36e5 > t),
    cn = model && T[i].now ? cloudNow(model) : null,
    sky = cn ? cn.cov : h ? h.sky : null,
    br = S.moon.alt > 5 && S.moon.lit > 0.5,
    when = T[i].now ? 'right now' : 'at ' + ck(t);
  const say =
    sky == null
      ? `The sky ${when}`
      : sky < 30
        ? `Good stargazing ${when}, ${Math.round(sky)}% cloud${br ? ', but the Moon is bright' : ''}.`
        : sky < 65
          ? `Patchy clouds ${when}, ${Math.round(sky)}% of the sky.`
          : `Clouds hide most of the sky ${when}, ${Math.round(sky)}% covered.`;
  const up = S.con
      .filter(c => c.up > 0.75 && FAMOUS_CONSTELLATIONS.includes(c.n))
      .sort((a, b) => FAMOUS_CONSTELLATIONS.indexOf(a.n) - FAMOUS_CONSTELLATIONS.indexOf(b.n))
      .slice(0, 5),
    place = c =>
      c.mean > 68
        ? 'almost overhead'
        : `${c.mean > 42 ? 'high' : c.mean > 22 ? 'halfway up' : 'low'}, ${whereToLook(c.az, face)}`,
    w = DOME_DIRECTION_WORDS[face / 45],
    CL = model && (T[i].now && cn ? cn : cloudsAt(model, t, sky, h && h.t)),
    cl = CL && CL.S.length ? CL : null;
  if (o.head)
    return {
      t,
      cl: o.cl ? cl : null,
      now: T[i].now,
      when,
      sky,
      S,
      face,
      w,
      name: SEASON_BY_MONTH[+q.d.slice(5, 7) - 1] + ' sky',
      next: (T.find(x => !x.now) || { ms: ms + 108e5 }).ms,
      ck
    };
  const out =
    `<div class="dm">${o.bare ? '' : `<h2>${SEASON_BY_MONTH[+q.d.slice(5, 7) - 1]} night sky</h2>`}<p ` +
    `class="cap up">${say}</p><div class="chips" role="group" ` +
    `aria-label="Time">${T.map((x, k) => `<button class="chip${k == i ? ' on' : ''}" data-dark="${k}">${x.now ? 'Now' : ck(x.ms)}</button>`).join('')}</div>
 ` +
    ` <p class="cap up fl"><b>You’re facing ${w}.</b> Tap to turn the sky.</p><div class="fc" ` +
    `role="group" aria-label="The way you ` +
    (`face">` +
      DOME_DIRECTION_LETTERS.map(
        (n, k) =>
          `<button data-face="${k * 45}" class="${k * 45 == face ? 'on' : ''}" ` +
          `aria-label="Face ${DOME_DIRECTION_WORDS[k]}"${k * 45 == face ? ' aria-pressed="true"' : ''}>${n}</button>`
      ).join('') +
      `</div>`) +
    `<div ` +
    (`class="dw">` +
      drawDome(S, face, o.cl ? domeClouds(cl, face, 'dq') : '') +
      `` +
      (cl && o.cl != null
        ? `<button class="ccb" data-do="clouds" aria-pressed="${!!o.cl}" aria-label="Clouds over the stars">` +
          `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.1 9.6 ` +
          `4.3 4.3 0 0 0 7 ` +
          `18Z"/>${o.cl ? '' : '<path d="M4 4l16 17"/>'}</svg>${o.cl ? 'Hide' : 'Show'}</button>`
        : '') +
      `</div>`) +
    `</div>
  <div ` +
    (`class="upl">` +
      foldSec(
        'look',
        `Where to look, facing ${w}`,
        `<ul class="ups">` +
          up
            .map(
              c =>
                `<li><b>${c.n}</b>` +
                (CONSTELLATION_NICKNAMES[c.n] ? `, ${CONSTELLATION_NICKNAMES[c.n]}` : '') +
                `: ${place(c)}</li>`
            )
            .join('') +
          `` +
          S.planets
            .map(p => `<li><b>${p.n}</b>, a planet: ${place({ mean: p.alt, az: p.az })}</li>`)
            .join('') +
          `</ul>`
      ) +
      `</div>`);
  return o.bare ? out : `<section id="stars">${out}</section>`;
}
// the whole sky again, small enough for a round picture: the brighter stars, the best known constellations,
// the planets and the Moon
function domeMini(S, face, over = '') {
  const pr = p => ({
      x: 200 - (184 * sinDeg(p.az - face + 180) * (90 - p.alt)) / 90,
      y: 200 - (184 * cosDeg(p.az - face + 180) * (90 - p.alt)) / 90
    }),
    f = v => v.toFixed(1),
    m = S.moon.alt > 0 && pr(S.moon);
  return (
    `<svg class="nsky mini" viewBox="16 16 368 368" aria-hidden="true"><circle class="nbg" cx="200" ` +
    `cy="200" r="184"/><g ` +
    `class="str">${drawStars(
      S.stars.filter(p => p.m < 3.3).map(p => ({ ...pr(p), m: p.m })),
      2.3
    )}</g>` +
    `<path class="cl0" ` +
    (`d="` +
      conLines(
        {
          con: S.con.filter(
            c =>
              c.up > 0.6 && FAMOUS_CONSTELLATIONS.indexOf(c.n) >= 0 && FAMOUS_CONSTELLATIONS.indexOf(c.n) < 14
          )
        },
        pr
      ) +
      `"/>` +
      S.planets
        .filter(p => p.alt > 0)
        .map(p => {
          const a = pr(p);
          return `<circle class="plt" cx="${f(a.x)}" cy="${f(a.y)}" r="9"/>`;
        })
        .join('') +
      `` +
      (m ? moonGroup(S.moon.age, f(m.x), f(m.y), 21, 0) : '') +
      `${over}</svg>`)
  );
}
// the Sky page: clouds, the Moon and the stars, a row each. on: which parts are switched on
function skyRows(model, ms, at, tz, o, on, all) {
  const K = skyView(model, ms, at, tz, { ...o, head: 1 }),
    cov = t => {
      const x = model.H.find(x => x.ms <= t && x.ms + 36e5 > t);
      return x && x.sky != null ? Math.round(x.sky) : null;
    },
    later = cov(K.next),
    sk = K.sky == null ? null : Math.round(K.sky);
  return {
    clouds: () =>
      on('clouds')
        ? drawSafely(cloudCard, model, later == null ? '' : `${later}% at ${K.ck(K.next)}`, all)
        : '',
    moon: () => {
      const P = ['moon', 'orbit', 'cal'].filter(on);
      if (!P.length) return '';
      const p = moonPhase(ms),
        mt = moonTimes(ms, at),
        z = inTimeZone(tz),
        d = z(ms).d,
        T = [mt.up && ['Rises', mt.up], mt.down && ['Sets', mt.down]]
          .filter(Boolean)
          .sort((a, b) => a[1] - b[1])
          .map(([n, t]) => {
            const a = z(t);
            return `${n} ${clockText(a.h + a.m / 60)}${a.d == d ? '' : ' ' + shortDay(a.d).slice(0, 3)}`;
          });
      return skyTabRow('km', 'Moon', {
        all,
        name: phaseName(ms, tz),
        pic: moonIcon(p.age, 118, ''),
        L: [`${Math.round(p.lit * 100)}% lit`, ...T],
        body: () => moonView(ms, at, tz, o.moon, P, 1)
      });
    },
    sky: () =>
      on('sky')
        ? skyTabRow('ks', 'Stars', {
            all,
            name: K.name,
            pic: domeMini(K.S, K.face, domeClouds(K.cl, K.face, 'dm', 1)),
            L: [
              sk == null
                ? ''
                : sk < 30
                  ? 'Good stargazing'
                  : sk < 65
                    ? 'Patchy clouds'
                    : 'Mostly hidden by clouds',
              `${K.now ? 'Right now' : 'At ' + K.ck(K.t)}${sk == null ? '' : `, ${sk}% cloud`}`,
              `Facing ${K.w}`
            ],
            body: () => `<div id="stars">${skyView(model, ms, at, tz, { ...o, bare: 1 })}</div>`
          })
        : ''
  };
}
