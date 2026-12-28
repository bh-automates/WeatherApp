// ---- sun, moon, planets and stars: short versions of the standard formulas (Meeus; JPL's approximate planet orbits). Angles in degrees ----
const R1 = Math.PI / 180,
  sn = x => Math.sin(x * R1),
  cs = x => Math.cos(x * R1),
  mod = (x, n = 360) => ((x % n) + n) % n,
  near = x => mod(x + 180) - 180;
const cent = ms => (ms / 864e5 + 2440587.5 - 2451545 + 8e-4) / 36525;
// centuries since 2000, with about 70 s between clock time and orbit time
const sunAt = T => {
  const M = 357.5291 + 35999.0503 * T,
    C = (1.9146 - 0.0048 * T) * sn(M) + 0.02 * sn(2 * M) + 0.0003 * sn(3 * M);
  return {
    lon: mod(280.46646 + 36000.76983 * T + C - 0.0057),
    lat: 0,
    km: 149597871 * 1.0001 * (1 - 0.0167 * Math.cos((M + C) * R1))
  };
};
function moonAt(T) {
  const L = 218.3164477 + 481267.88123421 * T,
    D = 297.8501921 + 445267.1114034 * T,
    M = 357.5291092 + 35999.0502909 * T,
    m = 134.9633964 + 477198.8675055 * T,
    F = 93.272095 + 483202.0175233 * T,
    e = 1 - 0.002516 * T;
  const lon =
    L +
    6.288774 * sn(m) +
    1.274027 * sn(2 * D - m) +
    0.658314 * sn(2 * D) +
    0.213618 * sn(2 * m) -
    0.185116 * e * sn(M) -
    0.114332 * sn(2 * F) +
    0.058793 * sn(2 * D - 2 * m) +
    0.057066 * e * sn(2 * D - M - m) +
    0.053322 * sn(2 * D + m) +
    0.045758 * e * sn(2 * D - M) -
    0.040923 * e * sn(M - m) -
    0.03472 * sn(D) -
    0.030383 * e * sn(M + m) +
    0.015327 * sn(2 * D - 2 * F) -
    0.012528 * sn(m + 2 * F) +
    0.01098 * sn(m - 2 * F) +
    0.010675 * sn(4 * D - m) +
    0.010034 * sn(3 * m) +
    0.008548 * sn(4 * D - 2 * m) -
    0.007888 * e * sn(2 * D + M - m) -
    0.006766 * e * sn(2 * D + M) -
    0.005163 * sn(D - m) +
    0.004987 * e * sn(D + M) +
    0.004036 * e * sn(2 * D - M + m);
  const lat =
    5.128122 * sn(F) +
    0.280602 * sn(m + F) +
    0.277693 * sn(m - F) +
    0.173237 * sn(2 * D - F) +
    0.055413 * sn(2 * D - m + F) +
    0.046271 * sn(2 * D - m - F) +
    0.032573 * sn(2 * D + F) +
    0.017198 * sn(2 * m + F) +
    0.009266 * sn(2 * D + m - F) +
    0.008822 * sn(2 * m - F);
  const km =
    385000.56 -
    20905.355 * cs(m) -
    3699.111 * cs(2 * D - m) -
    2955.968 * cs(2 * D) -
    569.925 * cs(2 * m) +
    48.888 * e * cs(M) +
    246.158 * cs(2 * D - 2 * m) -
    152.138 * e * cs(2 * D - M - m) -
    170.733 * cs(2 * D + m) -
    204.586 * e * cs(2 * D - M) -
    129.62 * e * cs(M - m) +
    108.743 * cs(D) +
    104.755 * e * cs(M + m);
  return { lon: mod(lon), lat, km };
}
const eqOf = (lon, lat, T) => {
  const o = 23.4393 - 0.013 * T;
  return {
    ra: mod(Math.atan2(sn(lon) * cs(o) - Math.tan(lat * R1) * sn(o), cs(lon)) / R1),
    dec: Math.asin(sn(lat) * cs(o) + cs(lat) * sn(o) * sn(lon)) / R1
  };
};
const lst = (ms, lon) => mod(280.46061837 + 360.98564736629 * (ms / 864e5 + 2440587.5 - 2451545) + lon);
const altaz = (q, ms, at) => {
  const H = lst(ms, at.lon) - q.ra;
  return {
    alt: Math.asin(sn(at.lat) * sn(q.dec) + cs(at.lat) * cs(q.dec) * cs(H)) / R1,
    az: mod(Math.atan2(sn(H), cs(H) * sn(at.lat) - Math.tan(q.dec * R1) * cs(at.lat)) / R1 + 180)
  };
};
// the moon's shape: age is how far it has gone round since new moon, 0 to 360, counted from the sun's direction
function phase(ms) {
  const T = cent(ms),
    s = sunAt(T),
    m = moonAt(T),
    age = mod(m.lon - s.lon),
    x = Math.acos(cs(m.lat) * cs(m.lon - s.lon)) / R1,
    i = Math.atan2(s.km * sn(x), m.km - s.km * cs(x)) / R1;
  return { age, lit: (1 + cs(i)) / 2, km: m.km, ...eqOf(m.lon, m.lat, T) };
}
function nextPhase(ms, k) {
  let t = ms + (mod(k * 90 - phase(ms).age) / 12.19) * 864e5;
  for (let i = 0; i < 6; i++) t += (near(k * 90 - phase(t).age) / 12.19) * 864e5;
  return t < ms ? nextPhase(ms + 2 * 864e5, k) : t;
}
const nextPhases = ms => PH.map((n, k) => ({ n, k, ms: nextPhase(ms, k) })).sort((a, b) => a.ms - b.ms);
const phaseName = (ms, tz) => {
  const z = zoned(tz),
    d = z(ms).d;
  for (let k = 0; k < 4; k++) {
    const t = nextPhase(ms - 2 * 864e5, k);
    if (z(t).d == d) return PH[k];
  }
  const a = phase(ms).age;
  return a < 90
    ? 'Waxing crescent'
    : a < 180
      ? 'Waxing gibbous'
      : a < 270
        ? 'Waning gibbous'
        : 'Waning crescent';
};
const sunAlt = (ms, at) => {
    const T = cent(ms);
    return altaz(eqOf(sunAt(T).lon, 0, T), ms, at).alt;
  },
  moonAlt = (ms, at) => {
    const p = phase(ms),
      a = altaz(p, ms, at);
    return { ...a, alt: a.alt - (Math.asin(6378.14 / p.km) / R1) * cs(a.alt) };
  };
// first time the moon comes up and goes down in the next 25 hours
function moonTimes(ms, at) {
  const f = t => moonAlt(t, at).alt + 0.83,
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
function planet(n, T) {
  const xyz = ([a, e, i, L, w, N, dL, dw, dN]) => {
    L += dL * T;
    w += dw * T;
    N += dN * T;
    const M = near(L - w);
    let E = M;
    for (let k = 0; k < 8; k++) E += (M - (E - (e * sn(E)) / R1)) / (1 - e * cs(E));
    const x = a * (cs(E) - e),
      y = a * Math.sqrt(1 - e * e) * sn(E),
      o = w - N,
      X = x * cs(o) - y * sn(o),
      Y = x * sn(o) + y * cs(o);
    return [X * cs(N) - Y * sn(N) * cs(i), X * sn(N) + Y * cs(N) * cs(i), Y * sn(i)];
  };
  const p = xyz(PL[n]),
    e = xyz(PL.Earth),
    x = p[0] - e[0],
    y = p[1] - e[1],
    z = p[2] - e[2];
  return eqOf(mod(Math.atan2(y, x) / R1 + 1.397 * T), Math.atan2(z, Math.hypot(x, y)) / R1, T);
}
const TO = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'],
  toward = az => TO[Math.round(az / 45) % 8];
// what is up: stars, constellation lines and planets for a place and time
function heavens(ms, at) {
  const T = cent(ms),
    aa = (ra, dec) => altaz({ ra: ra + (3.075 / 2.4) * T, dec }, ms, at); // a small shift for the slow drift of the sky since 2000
  const stars = [];
  for (let i = 0; i < STARS.length; i += 3) {
    const p = aa(STARS[i] / 10, STARS[i + 1] / 10);
    if (p.alt > 0) stars.push({ ...p, m: STARS[i + 2] / 10 });
  }
  const con = CON.map(([n, k, r, d, ls]) => {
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
    named: NAMED.map(([n, r, d]) => ({ n, ...aa(r / 10, d / 10) })).filter(p => p.alt > 4),
    planets: ['Venus', 'Mars', 'Jupiter', 'Saturn']
      .map(n => ({ n, ...altaz(planet(n, T), ms, at) }))
      .filter(p => p.alt > 4),
    moon: { ...moonAlt(ms, at), ...(({ age, lit }) => ({ age, lit }))(phase(ms)) }
  };
}
// tonight's times: now if it is dark, first full dark, midnight, and before dawn. From dawn to noon last night is over, so it moves on to the coming one
function darkTimes(ms, at, tz) {
  const q = zoned(tz)(ms),
    noon = ms - ((q.h + (q.h < 12 ? 12 : -12)) * 60 + q.m) * 6e4,
    T = nightOf(noon, ms, at);
  return T.length ? T : nightOf(noon + 864e5, ms, at);
}
function nightOf(noon, ms, at) {
  const now = sunAlt(ms, at) < -10;
  let a = 0,
    b = 0;
  for (let t = noon; t < noon + 864e5; t += 9e5) {
    const d = sunAlt(t, at) < -12;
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
