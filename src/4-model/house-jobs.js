const dayWord = (M, d) => (d == M.nd ? 'today' : d == nextDate(M.nd) ? 'tomorrow' : dayNameOf(d)),
  onDay = (M, d) => (d == M.nd || d == nextDate(M.nd) ? dayWord(M, d) : 'on ' + dayNameOf(d));
const outRuns = (M, o) =>
    goodWindows(M, activityRules({ ...o, lim: o.lim || {} }, 'walk'), o.air, M.H.length),
  longest = q => q.slice().sort((x, y) => y.e - y.a - (x.e - x.a))[0],
  runOn = (R, d) => longest(R.filter(r => r.d == d));
const degs = (M, r) => {
    const T = M.H.slice(r.a, r.e).map(x => x.t),
      l = lowest(T),
      h = highest(T);
    return h - l < 4 ? degreesText(h) : shownDegrees(l) + '–' + degreesText(h);
  },
  spanN = r => (r.a == 0 ? 'now ' : '') + windowText(r);
// the forecast for a day counts as known once it reaches late afternoon
const reaches = (M, d) => M.H.some(x => x.d == d && x.h >= 16 && x.wind != null && x.pop != null);
// why a day has no good stretch: what rules out the most of its daylight
function whyNot(M, o, d) {
  const r = activityRules({ ...o, lim: o.lim || {} }, 'walk'),
    H = M.H.filter(x => x.d == d && sunHeightsIn(M, x)[1] > -0.83);
  if (!H.length) return '';
  if (!H.some(x => x.wind != null && x.pop != null)) return 'No forecast that far yet';
  const f = x => x.fx ?? x.t,
    P = H.reduce((a, x) => ((x.pop ?? -1) > (a.pop ?? -1) ? x : a)),
    k = P.kind || (P.t <= 33 ? 'snow' : 'rain'),
    fm = highest(H.map(f));
  const C = [
    [x => M.stop && M.stop.some(s => !s.wet && x.ms + 36e5 > s.from && x.ms < s.to), () => 'Storm warning'],
    [
      x => x.pop > r.p || x.kind == 'storms',
      () => `${capitalize(k)} ${P.pop >= 60 ? 'likely' : 'possible'}, ${P.pop}% around ${hourLabel(P.h)}`
    ],
    [
      x => f(x) < r.f[0],
      () => (fm < r.f[0] ? `Too cold, feels like ${degreesText(fm)} at best` : 'Too cold for long')
    ],
    [x => f(x) > r.f[1], () => `Too hot, feels like up to ${degreesText(fm)}`],
    [x => x.wind > r.w[1], () => `Too windy, up to ${highest(H.map(x => x.wind))} mph`],
    [x => x.air > o.air, () => 'Unhealthy air']
  ]
    .map(([t, s]) => [H.filter(t).length, s])
    .reduce((a, b) => (b[0] > a[0] ? b : a));
  return C[0] ? C[1]() : 'No good stretch';
}
// one spell of rain or snow: hours with some, and breaks of up to 6 hours between them
function spells(H, k, least) {
  const R = [];
  H.forEach((x, i) => {
    if (!(x[k] >= least)) return;
    const l = R[R.length - 1];
    if (l && i - l.e <= 6) {
      l.e = i + 1;
      l.v += x[k];
    } else R.push({ a: i, e: i + 1, v: x[k] });
  });
  return R.map(r => ({ ...r, more: r.e < H.length ? H[r.e][k] == null : true }));
}
const mild = M => average(M.days.filter(Boolean).map(x => x.hi)) >= 55,
  growing = M => mild(M) && lowest(M.days.filter(Boolean).map(x => x.lo)) > 32;
function jobsFor(M, o) {
  // each job: when, why, and the stretch of time it is about
  const H = M.src.hours,
    i0 = H.length - M.H.length,
    J = [],
    H1 = 36e5,
    tm = nextDate(M.nd),
    W = d => dayWord(M, d),
    at = x => `${hourLabel(x.h)} ${W(x.d)}`,
    add = (k, t, by, y, from, to, due, rest) => {
      if (!o.off.includes(k)) J.push({ k, t, by, y, from, to, due, rest });
    };
  const lowOver = (a, b) => lowest(H.slice(a, b).map(x => x.t)),
    L = f => jobLimit(o, f),
    inches = (s, say) => {
      const n = say == snowAmountText && s.v >= 3 ? String(Math.round(s.v)) : say(s.v);
      return `About ${n}${s.more ? ' or more' : ''} ${n == '1' && !s.more ? 'inch' : 'inches'}`;
    },
    end = i => (i < H.length ? H[i].ms : H[H.length - 1].ms + H1),
    hh = i => H[Math.min(i, H.length - 1)];
  // snow, and freezing rain, which wants salt too
  const S = spells(H, 'snow', 0.02).filter(s => s.v >= L('snow')),
    s1 = S.find(s => s.a > i0 && s.a < i0 + 72),
    ice = H.findIndex((x, i) => i > i0 && i < i0 + 72 && x.kind == 'freezing rain' && x.pop >= 50),
    sa = s1 && !(ice >= 0 && ice < s1.a) ? s1.a : ice;
  if (sa >= 0) {
    const x = H[sa],
      deep = lowOver(sa, sa + 12) < 15;
    add(
      'salt',
      deep ? 'Put down ice melt for deep cold' : 'Put salt down',
      'Before ' + at(x),
      deep
        ? `It falls to ${degreesText(lowOver(sa, sa + 12))}, and plain rock salt stops working near ${degreesText(15)}.`
        : x.kind == 'freezing rain'
          ? 'Freezing rain is likely, and salt keeps steps and walks from icing over.'
          : 'A thin layer under the snow keeps it from sticking.',
      x.ms,
      s1 && sa == s1.a ? end(s1.e) : x.ms + 12 * H1,
      x.ms,
      12
    );
  }
  // rain or meltwater that freezes later on
  else {
    const z = iceAhead(M);
    if (z)
      add(
        'salt',
        'Put salt on the wet spots',
        z.now ? 'Now' : 'Before ' + at(H[z.a]),
        z.k == 'melt'
          ? 'Melted snow can freeze again on steps and walks.'
          : 'Rain can freeze on steps and walks.',
        z.from,
        z.to,
        z.from,
        12
      );
  }
  const morn = s => {
      const x = hh(s.e);
      return x.h < 8 ? x.d : nextDate(x.d);
    },
    s2 = S.find(s => s.a < i0 + 96 && (morn(s) > M.nd || (morn(s) == M.nd && M.nh < 12)));
  if (s2) {
    const d = morn(s2),
      x = hh(s2.e),
      c = lowOver(s2.e, s2.e + 36),
      done = s2.e <= i0;
    add(
      'shovel',
      'Clear the drive',
      d == M.nd ? 'This morning' : `By ${d == tm ? 'tomorrow' : dayNameOf(d)} morning`,
      `${inches(s2, snowAmountText)}, ${done ? 'which has ended' : `ending around ${at(x)}`}.${c <= 20 && s2.e < H.length ? ` It hardens as it falls to ${degreesText(c)}.` : ''}`,
      H[s2.a].ms,
      end(s2.e),
      Date.parse(d + 'T14:00Z'),
      12
    );
  }
  // deep cold
  const c = H.findIndex((x, i) => i >= i0 && i < i0 + 120 && x.t <= L('cold'));
  if (c >= 0) {
    const x = H[c],
      q = nightOfDay(x),
      lo = lowOver(c, c + 30),
      nite = x.h >= 17 || x.h < 10;
    let e = c;
    while (e < H.length && H[e].t <= L('cold') + 5) e++;
    add(
      'tap',
      'Let a faucet drip',
      c == i0
        ? 'Now'
        : nite
          ? q == M.nd
            ? 'Tonight'
            : q < M.nd
              ? 'This morning'
              : dayNameOf(q) + ' night'
          : capitalize(W(x.d)),
      `Down to ${degreesText(lo)}. Pipes on outside walls can freeze.`,
      x.ms,
      end(e),
      x.ms,
      48
    );
  }
  // the growing season: mild days and no frost
  const dd = M.days.filter(Boolean),
    warm = mild(M),
    grow = growing(M),
    RN = spells(H, 'rain', 0.008),
    r1 = RN.find(r => r.e > i0 && r.v >= 0.1 && r.a < i0 + 96),
    r2 = RN.find(r => r.e > i0 && r.v >= L('rain') && r.a < i0 + 84);
  if (grow && r1 && r1.a > i0) {
    const ok = (x, i) =>
        i >= i0 &&
        i < r1.a &&
        x.h >= 10 &&
        x.h < 20 &&
        x.pop <= 25 &&
        x.t >= 45 &&
        x.t <= 95 &&
        x.wind <= 25 &&
        !H.slice(Math.max(0, i - 8), i).some(y => y.rain >= 0.008 || y.pop > 50),
      R = [];
    H.forEach((x, i) => {
      if (!ok(x, i)) return;
      const l = R[R.length - 1];
      if (l && l.e == i && l.d == x.d) l.e++;
      else R.push({ a: i, e: i + 1, d: x.d, h: x.h });
    });
    const b =
      longest(R.filter(r => r.e - r.a >= 3 && weekdayOf(r.d) % 6 == 0)) ||
      longest(R.filter(r => r.e - r.a >= 2)); // a weekend day first, since that is when most people are free
    if (b)
      add(
        'mow',
        'Mow the lawn',
        `${capitalize(W(b.d))} ${spanN({ ...b, a: b.a - i0, e: b.e - i0 })}`,
        `${b.a == i0 ? 'The grass is dry now' : 'The dew is gone by then'}, and rain ${onDay(M, H[r1.a].d)} leaves it wet.`,
        H[i0].ms,
        H[r1.a].ms,
        H[b.a].ms,
        96
      );
  }
  if (grow && r2) {
    const u = H[Math.min(r2.e + 47, H.length - 1)];
    add(
      'water',
      'Skip the sprinklers',
      'Until ' + W(u.d),
      `${inches(r2, rainAmountText)} of rain ${r2.a <= i0 ? 'now' : onDay(M, H[r2.a].d)}.`,
      H[r2.a].ms,
      end(r2.e + 48),
      H[i0].ms,
      0
    );
  }
  // strong wind
  const g = H.findIndex((x, i) => i >= i0 && i < i0 + 96 && x.gust >= L('gust'));
  if (g >= 0) {
    let e = g;
    H.slice(g, g + 24).forEach((x, i) => {
      if (x.gust >= L('gust')) e = g + i + 1;
    });
    add(
      'wind',
      warm ? 'Bring in cushions and umbrellas' : 'Tie down loose things outside',
      g == i0 ? 'Now' : 'Before ' + at(H[g]),
      `Gusts up to ${highest(H.slice(g, e).map(x => x.gust))} mph.`,
      H[g].ms,
      end(e),
      H[g].ms,
      12
    );
  }
  // paint needs two dry days before it, one after, and mild air all along
  if (grow) {
    const p = dd.find(x => {
      const a = H.findIndex(y => y.d == x.d && y.h == 9);
      if (a < 48 || a < i0) return false;
      const all = H.slice(a - 48, a + 34),
        day = H.slice(a, a + 9);
      return (
        all.length == 82 &&
        all.every(y => y.pop != null && y.pop <= 25 && !(y.rain >= 0.008)) &&
        day.every(y => y.t >= 50 && y.t <= 90 && y.wind <= 15) &&
        H.slice(a, a + 34).every(y => y.t >= 40)
      );
    });
    if (p) {
      const a = H.findIndex(y => y.d == p.d && y.h == 9);
      add(
        'paint',
        'Paint or stain outside',
        capitalize(W(p.d)),
        'Two dry days before it, one after, and mild air.',
        H[a].ms,
        H[a].ms + 24 * H1,
        H[a].ms,
        13 * 24
      );
    }
  }
  J.push(...saverJobs(M, L, o.off));
  // and the ones this person added, which all run on the rules in own.js
  for (const j of HOUSE_JOBS)
    if (j.own && !o.off.includes(j.k)) {
      const r = ownJob(M, j);
      if (r) J.push({ k: j.k, t: j.n, ...r });
    }
  const late = j => (['fresh', 'shut', 'sunin', 'leak'].includes(j.k) ? 1 : 0);
  return J.sort((a, b) => late(a) - late(b) || a.due - b.due);
}
// ticked off: gone until this spell of weather is over. 'done' holds when each one may come back
const jobsLeft = (M, o, done = {}) => jobsFor(M, o).filter(j => !(done[j.k] > j.from));
const jobUntil = (j, ms) => Math.max(j.to, ms) + j.rest * 36e5;
// ---- fresh air, and small ways to save on heating and cooling. On until you switch them off ----
function saverJobs(M, L, off) {
  const H = M.H.slice(0, 48),
    J = [],
    H1 = 36e5,
    W = d => dayWord(M, d),
    tm = nextDate(M.nd),
    add = (k, t, by, y, from, to, due, rest) => {
      if (!off.includes(k)) J.push({ k, t, by, y, from, to, due, rest });
    },
    of = d => M.H.filter(x => x.d == d),
    hiOf = d => highest(of(d).map(x => x.t)),
    end = i => H[Math.min(i, H.length - 1)].ms + (i < H.length ? 0 : H1);
  const calm = (x, air) =>
      x.wind != null &&
      x.wind <= 15 &&
      x.pop != null &&
      x.pop <= 20 &&
      !(x.rain >= 0.01) &&
      x.kind != 'storms' &&
      !(x.air > air) &&
      !M.smoke,
    runs = (f, least) => {
      const R = [];
      H.forEach((x, i) => {
        if (!f(x)) return;
        const l = R[R.length - 1];
        if (l && l.e == i) l.e++;
        else R.push({ a: i, e: i + 1, h: x.h, d: x.d });
      });
      return R.filter(r => r.e - r.a >= least);
    },
    clean = r => (H.slice(r.a, r.e).every(x => x.air == null) ? ' Air quality isn’t known right now.' : '');
  // windows: mild, dry, clean air. On a hot day that is the night before or after it, and then the point is
  // to close them again
  const lo = L('wlo'),
    hi = L('whi'),
    R = runs(x => x.t >= lo && x.t <= hi && !(x.dew > 60) && calm(x, 60), 3),
    r = R.find(r => r.d == M.nd || r.a < 18) || R[0];
  if (r) {
    const T = H.slice(r.a, r.e).map(x => x.t),
      next = H.slice(r.e, r.e + 12),
      hot = next.length ? highest(next.map(x => x.t)) : 0,
      nite = r.h >= 17 || r.h < 5,
      cool = hot > hi + 3,
      z = H[Math.min(r.e, H.length - 1)],
      by =
        r.a == 0
          ? `Now${r.e < H.length ? `, until ${hourLabel(z.h)}${z.d == M.nd ? '' : ' ' + W(z.d)}` : ''}`
          : nite && r.e - r.a < 16
            ? `${r.d == M.nd ? 'Tonight' : capitalize(W(r.d)) + ' night'} ${windowText(r)}`
            : `${capitalize(W(r.d))} ${r.e - r.a >= 16 ? 'from ' + hourLabel(r.h) : windowText(r)}`,
      range =
        lowest(T) == highest(T)
          ? degreesText(T[0])
          : `${shownDegrees(lowest(T))} to ${degreesText(highest(T))}`;
    add(
      'fresh',
      'Open the windows',
      by,
      `${capitalize(range)} and ` +
        `dry${clean(r) ? '' : ', with clean air'}.${cool ? ` Close them by ${hourLabel(z.h)}, before it heats up to ${degreesText(hot)}, and the AC can rest.` : ' Fresh air, and no heat or AC needed.'}${clean(r)}`,
      H[r.a].ms,
      end(r.e),
      H[r.a].ms,
      8
    );
  } else {
    // too cool to leave them open: a short airing at the warmest, driest hour of the day
    const C = H.slice(0, 36)
        .map((x, i) => ({ x, i }))
        .filter(({ x }) => x.h >= 10 && x.h < 18 && x.t >= 35 && x.t < lo && x.wind <= 12 && calm(x, 50)),
      d = C.length && C[0].x.d,
      b = C.filter(c => c.x.d == d).reduce((a, c) => (!a || c.x.t > a.x.t ? c : a), null);
    if (b)
      add(
        'fresh',
        'Air the house out for 10 minutes',
        b.i == 0 ? 'Now' : `${capitalize(W(d))} around ${hourLabel(b.x.h)}`,
        `The mildest dry hour, ${degreesText(b.x.t)}${b.x.air == null ? '' : ' with clean air'}. A short, ` +
          `wide-open airing freshens the rooms and loses little ` +
          `heat.${b.x.air == null ? ' Air quality isn’t known right now.' : ''}`,
        b.x.ms,
        b.x.ms + 3 * H1,
        b.x.ms,
        36
      );
  }
  for (const [d, late] of [
    [M.nd, 15],
    [tm, 24]
  ]) {
    if (d == M.nd && M.nh >= late) continue;
    const D = of(d).filter(x => x.h >= 9 && x.h < 18),
      h = hiOf(d);
    if (!D.length) continue;
    if (
      h >= L('sunhot') &&
      D.filter(x => x.sky != null && x.sky <= 60).length >= 3 &&
      !J.some(j => j.k == 'shut')
    ) {
      const a = D[0];
      add(
        'shut',
        'Close the blinds on the sunny side',
        d == M.nd && M.nh >= 9 ? 'Now, until evening' : `${capitalize(W(d))} by ${hourLabel(a.h)}`,
        `Sun through the glass adds heat on a ${degreesText(h)} day. Save the oven and dryer for the evening.`,
        a.ms,
        D[D.length - 1].ms + H1,
        a.ms,
        8
      );
    }
    const S = D.filter(x => x.h < 16 && x.sky != null && x.sky <= 40);
    if (h <= 45 && S.length >= 3 && !J.some(j => j.k == 'sunin'))
      add(
        'sunin',
        'Open the curtains on the sunny side',
        `${capitalize(W(d))} ${windowText({ a: d == M.nd && S[0] === M.H[0] ? 0 : 1, e: (d == M.nd && S[0] === M.H[0] ? 0 : 1) + S[S.length - 1].h - S[0].h + 1, h: S[0].h })}`,
        `Free heat from the sun on a ${degreesText(h)} day. Close them by ${clockText(M.sun[1])} to keep it in.`,
        S[0].ms,
        S[S.length - 1].ms + H1,
        S[0].ms,
        12
      );
  }
  const V = runs(x => x.t <= 32 && x.wind >= 15 && x.h >= 9 && x.h < 21, 3)[0];
  if (V)
    add(
      'leak',
      'Look for drafts',
      V.a == 0 ? `Now, until ${hourLabel((V.h + V.e - V.a) % 24)}` : `${capitalize(W(V.d))} ${windowText(V)}`,
      `Cold wind up to ${highest(H.slice(V.a, V.e).map(x => x.wind))} mph shows the leaks. Feel around windows, doors and outlets, and seal what you find.`,
      H[V.a].ms,
      end(V.e),
      H[V.a].ms,
      30 * 24
    );
  return J;
}
