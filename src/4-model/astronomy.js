// ---- sun, moon, planets and stars: short versions of the standard formulas (Meeus; JPL's approximate planet
// orbits). Angles in degrees ----
const DEGREE = Math.PI / 180,
  sinDeg = x => Math.sin(x * DEGREE),
  cosDeg = x => Math.cos(x * DEGREE),
  wrapAngle = (x, n = 360) => ((x % n) + n) % n,
  signedAngle = x => wrapAngle(x + 180) - 180;
const centuriesSince2000 = ms => (ms / 864e5 + 2440587.5 - 2451545 + 8e-4) / 36525;
// centuries since 2000, with about 70 s between clock time and orbit time
const sunPosition = T => {
  const M = 357.5291 + 35999.0503 * T,
    C = (1.9146 - 0.0048 * T) * sinDeg(M) + 0.02 * sinDeg(2 * M) + 0.0003 * sinDeg(3 * M);
  return {
    lon: wrapAngle(280.46646 + 36000.76983 * T + C - 0.0057),
    lat: 0,
    km: 149597871 * 1.0001 * (1 - 0.0167 * Math.cos((M + C) * DEGREE))
  };
};
function moonPosition(T) {
  const L = 218.3164477 + 481267.88123421 * T,
    D = 297.8501921 + 445267.1114034 * T,
    M = 357.5291092 + 35999.0502909 * T,
    m = 134.9633964 + 477198.8675055 * T,
    F = 93.272095 + 483202.0175233 * T,
    e = 1 - 0.002516 * T;
  const lon =
    L +
    6.288774 * sinDeg(m) +
    1.274027 * sinDeg(2 * D - m) +
    0.658314 * sinDeg(2 * D) +
    0.213618 * sinDeg(2 * m) -
    0.185116 * e * sinDeg(M) -
    0.114332 * sinDeg(2 * F) +
    0.058793 * sinDeg(2 * D - 2 * m) +
    0.057066 * e * sinDeg(2 * D - M - m) +
    0.053322 * sinDeg(2 * D + m) +
    0.045758 * e * sinDeg(2 * D - M) -
    0.040923 * e * sinDeg(M - m) -
    0.03472 * sinDeg(D) -
    0.030383 * e * sinDeg(M + m) +
    0.015327 * sinDeg(2 * D - 2 * F) -
    0.012528 * sinDeg(m + 2 * F) +
    0.01098 * sinDeg(m - 2 * F) +
    0.010675 * sinDeg(4 * D - m) +
    0.010034 * sinDeg(3 * m) +
    0.008548 * sinDeg(4 * D - 2 * m) -
    0.007888 * e * sinDeg(2 * D + M - m) -
    0.006766 * e * sinDeg(2 * D + M) -
    0.005163 * sinDeg(D - m) +
    0.004987 * e * sinDeg(D + M) +
    0.004036 * e * sinDeg(2 * D - M + m);
  const lat =
    5.128122 * sinDeg(F) +
    0.280602 * sinDeg(m + F) +
    0.277693 * sinDeg(m - F) +
    0.173237 * sinDeg(2 * D - F) +
    0.055413 * sinDeg(2 * D - m + F) +
    0.046271 * sinDeg(2 * D - m - F) +
    0.032573 * sinDeg(2 * D + F) +
    0.017198 * sinDeg(2 * m + F) +
    0.009266 * sinDeg(2 * D + m - F) +
    0.008822 * sinDeg(2 * m - F);
  const km =
    385000.56 -
    20905.355 * cosDeg(m) -
    3699.111 * cosDeg(2 * D - m) -
    2955.968 * cosDeg(2 * D) -
    569.925 * cosDeg(2 * m) +
    48.888 * e * cosDeg(M) +
    246.158 * cosDeg(2 * D - 2 * m) -
    152.138 * e * cosDeg(2 * D - M - m) -
    170.733 * cosDeg(2 * D + m) -
    204.586 * e * cosDeg(2 * D - M) -
    129.62 * e * cosDeg(M - m) +
    108.743 * cosDeg(D) +
    104.755 * e * cosDeg(M + m);
  return { lon: wrapAngle(lon), lat, km };
}
const toEquatorial = (lon, lat, T) => {
  const o = 23.4393 - 0.013 * T;
  return {
    ra: wrapAngle(
      Math.atan2(sinDeg(lon) * cosDeg(o) - Math.tan(lat * DEGREE) * sinDeg(o), cosDeg(lon)) / DEGREE
    ),
    dec: Math.asin(sinDeg(lat) * cosDeg(o) + cosDeg(lat) * sinDeg(o) * sinDeg(lon)) / DEGREE
  };
};
const siderealTime = (ms, lon) =>
  wrapAngle(280.46061837 + 360.98564736629 * (ms / 864e5 + 2440587.5 - 2451545) + lon);
const toAltAz = (q, ms, at) => {
  const H = siderealTime(ms, at.lon) - q.ra;
  return {
    alt: Math.asin(sinDeg(at.lat) * sinDeg(q.dec) + cosDeg(at.lat) * cosDeg(q.dec) * cosDeg(H)) / DEGREE,
    az: wrapAngle(
      Math.atan2(sinDeg(H), cosDeg(H) * sinDeg(at.lat) - Math.tan(q.dec * DEGREE) * cosDeg(at.lat)) / DEGREE +
        180
    )
  };
};
// the moon's shape: age is how far it has gone round since new moon, 0 to 360, counted from the sun's
// direction
function moonPhase(ms) {
  const T = centuriesSince2000(ms),
    s = sunPosition(T),
    m = moonPosition(T),
    age = wrapAngle(m.lon - s.lon),
    x = Math.acos(cosDeg(m.lat) * cosDeg(m.lon - s.lon)) / DEGREE,
    i = Math.atan2(s.km * sinDeg(x), m.km - s.km * cosDeg(x)) / DEGREE;
  return { age, lit: (1 + cosDeg(i)) / 2, km: m.km, ...toEquatorial(m.lon, m.lat, T) };
}
function nextPhase(ms, k) {
  let t = ms + (wrapAngle(k * 90 - moonPhase(ms).age) / 12.19) * 864e5;
  for (let i = 0; i < 6; i++) t += (signedAngle(k * 90 - moonPhase(t).age) / 12.19) * 864e5;
  return t < ms ? nextPhase(ms + 2 * 864e5, k) : t;
}
const nextPhases = ms =>
  MOON_PHASE_NAMES.map((n, k) => ({ n, k, ms: nextPhase(ms, k) })).sort((a, b) => a.ms - b.ms);
const phaseName = (ms, tz) => {
  const z = inTimeZone(tz),
    d = z(ms).d;
  for (let k = 0; k < 4; k++) {
    const t = nextPhase(ms - 2 * 864e5, k);
    if (z(t).d == d) return MOON_PHASE_NAMES[k];
  }
  const a = moonPhase(ms).age;
  return a < 90
    ? 'Waxing crescent'
    : a < 180
      ? 'Waxing gibbous'
      : a < 270
        ? 'Waning gibbous'
        : 'Waning crescent';
};
const sunAltAz = (ms, at) => {
    const T = centuriesSince2000(ms);
    return toAltAz(toEquatorial(sunPosition(T).lon, 0, T), ms, at).alt;
  },
  moonAltAz = (ms, at) => {
    const p = moonPhase(ms),
      a = toAltAz(p, ms, at);
    return { ...a, alt: a.alt - (Math.asin(6378.14 / p.km) / DEGREE) * cosDeg(a.alt) };
  };
// first time the moon comes up and goes down in the next 25 hours
function moonTimes(ms, at) {
  const f = t => moonAltAz(t, at).alt + 0.83,
    o = {};
  let a = f(ms);
  for (let t = ms; t < ms + 25 * 36e5 && (!o.up || !o.down); t += 6e5) {
    const b = f(t + 6e5);
    if (a < 0 != b < 0) {
      const x = t + (6e5 * a) / (a - b);
      if (a < 0) o.up = o.up || x;
      else o.down = o.down || x;
    }
    a = b;
  }
  return o;
}
// the Moon over the next 24 hours, for the wheel: the stretches it is up, as [start, end] in hours from now;
// when it stands highest, also in hours from now (null if it never comes up); and its shape. It is looked at
// every ten minutes, and a rise or a set is put on a straight line between two looks. Highest means the top of
// its climb, where it turns to come down. Only in a day with no such turn (one comes every 24 hours and 50
// minutes) is it the higher of the two ends
function moonUpOf(ms, at) {
  const f = t => moonAltAz(t, at).alt + 0.83,
    hours = t => (t - ms) / 36e5,
    end = ms + 864e5,
    spans = [];
  let a = f(ms),
    from = a > 0 ? ms : null,
    rising = false,
    turn = null,
    edge = [a, ms];
  for (let t = ms; t < end; t += 6e5) {
    const b = f(t + 6e5);
    if (rising && b < a && (!turn || a > turn[0])) turn = [a, t];
    rising = b >= a;
    if (a > 0 != b > 0) {
      const x = t + (6e5 * a) / (a - b);
      if (b > 0) from = x;
      else {
        spans.push([hours(from), hours(x)]);
        from = null;
      }
    }
    a = b;
  }
  if (a > edge[0]) edge = [a, end];
  if (from != null) spans.push([hours(from), 24]);
  const top = turn && turn[0] > 0 ? turn : edge[0] > 0 ? edge : null,
    p = moonPhase(ms);
  return { spans, top: top && hours(top[1]), age: p.age, lit: p.lit };
}
function planetPosition(n, T) {
  const xyz = ([a, e, i, L, w, N, dL, dw, dN]) => {
    L += dL * T;
    w += dw * T;
    N += dN * T;
    const M = signedAngle(L - w);
    let E = M;
    for (let k = 0; k < 8; k++) E += (M - (E - (e * sinDeg(E)) / DEGREE)) / (1 - e * cosDeg(E));
    const x = a * (cosDeg(E) - e),
      y = a * Math.sqrt(1 - e * e) * sinDeg(E),
      o = w - N,
      X = x * cosDeg(o) - y * sinDeg(o),
      Y = x * sinDeg(o) + y * cosDeg(o);
    return [
      X * cosDeg(N) - Y * sinDeg(N) * cosDeg(i),
      X * sinDeg(N) + Y * cosDeg(N) * cosDeg(i),
      Y * sinDeg(i)
    ];
  };
  const p = xyz(PLANET_ORBITS[n]),
    e = xyz(PLANET_ORBITS.Earth),
    x = p[0] - e[0],
    y = p[1] - e[1],
    z = p[2] - e[2];
  return toEquatorial(
    wrapAngle(Math.atan2(y, x) / DEGREE + 1.397 * T),
    Math.atan2(z, Math.hypot(x, y)) / DEGREE,
    T
  );
}
const DIRECTION_WORDS = [
    'north',
    'northeast',
    'east',
    'southeast',
    'south',
    'southwest',
    'west',
    'northwest'
  ],
  directionWord = az => DIRECTION_WORDS[Math.round(az / 45) % 8];
// what is up: stars, constellation lines and planets for a place and time
function heavens(ms, at) {
  const T = centuriesSince2000(ms),
    aa = (ra, dec) => toAltAz({ ra: ra + (3.075 / 2.4) * T, dec }, ms, at); // a small shift for the slow drift of the sky since 2000
  const stars = [];
  for (let i = 0; i < STAR_POSITIONS.length; i += 3) {
    const p = aa(STAR_POSITIONS[i] / 10, STAR_POSITIONS[i + 1] / 10);
    if (p.alt > 0) stars.push({ ...p, m: STAR_POSITIONS[i + 2] / 10 });
  }
  const con = CONSTELLATIONS.map(([n, k, r, d, ls]) => {
    const L = ls.map(q => {
        const o = [];
        for (let i = 0; i < q.length; i += 2) o.push(aa(q[i] / 10, q[i + 1] / 10));
        return o;
      }),
      pts = L.flat(),
      up = pts.filter(p => p.alt > 8).length / pts.length;
    return {
      n,
      k,
      lines: L,
      up,
      ...aa(r / 10, d / 10),
      mean: pts.reduce((a, p) => a + p.alt, 0) / pts.length
    };
  }).filter(c => c.up > 0);
  return {
    stars,
    con,
    named: NAMED_STARS.map(([n, r, d]) => ({ n, ...aa(r / 10, d / 10) })).filter(p => p.alt > 4),
    planets: ['Venus', 'Mars', 'Jupiter', 'Saturn']
      .map(n => ({ n, ...toAltAz(planetPosition(n, T), ms, at) }))
      .filter(p => p.alt > 4),
    moon: { ...moonAltAz(ms, at), ...(({ age, lit }) => ({ age, lit }))(moonPhase(ms)) }
  };
}
// tonight's times: now if it is dark, first full dark, midnight, and before dawn. From dawn to noon last
// night is over, so it moves on to the coming one
function darkTimes(ms, at, tz) {
  const q = inTimeZone(tz)(ms),
    noon = ms - ((q.h + (q.h < 12 ? 12 : -12)) * 60 + q.m) * 6e4,
    T = nightOf(noon, ms, at);
  return T.length ? T : nightOf(noon + 864e5, ms, at);
}
function nightOf(noon, ms, at) {
  const now = sunAltAz(ms, at) < -10;
  let a = 0,
    b = 0;
  for (let t = noon; t < noon + 864e5; t += 9e5) {
    const d = sunAltAz(t, at) < -12;
    if (d && !a) a = t;
    if (d) b = t;
  }
  const mid = noon + 12 * 36e5;
  if (!a) a = b = mid;
  const h = x => Math.ceil(x / 36e5) * 36e5,
    L = [Math.max(h(a), noon + 9 * 36e5), mid, Math.floor((b - 15 * 6e4) / 36e5) * 36e5].filter(
      (x, i, r) => x > ms && r.indexOf(x) == i && x <= b + 36e5
    );
  return (now ? [ms] : [])
    .concat(L.filter(x => !now || x - ms > 40 * 6e4))
    .map(x => ({ ms: x, now: x == ms }));
}
