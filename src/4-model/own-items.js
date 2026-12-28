function cleanOwnItems(o) {
  o = o && typeof o == 'object' ? o : {};
  const list = (a, job) => {
      const seen = new Set();
      return (Array.isArray(a) ? a : [])
        .slice(0, MAX_OWN_ITEMS)
        .map(x => {
          const c = cleanItem(x, job),
            k = x && typeof x.k == 'string' && /^u[a-z0-9]{1,16}$/.test(x.k) ? x.k : '';
          return c && k && !seen.has(k) && seen.add(k) ? { k, ...c } : null;
        })
        .filter(Boolean);
    },
    r = { act: list(o.act), job: list(o.job, 1) };
  ACTIVITIES.splice(READY_ACTIVITY_COUNT, ACTIVITIES.length, ...r.act.map(actOf));
  HOUSE_JOBS.splice(
    READY_JOB_COUNT,
    HOUSE_JOBS.length,
    ...r.job.map(j => ({ ...j, i: ICONS[j.ic], own: 1 }))
  );
  return r;
}
const actOf = x => ({ ...x, s: x.n, i: ICONS[x.ic], own: 1, ...(x.sea ? { no: WATER_CAVEAT } : {}) });
// what someone gets when they duplicate one: the same limits it has now. The seven jobs that came with the
// app become the nearest rule a person can change
function copyOf(job, k, so) {
  if (!job) {
    const a = activityRules(so.act, k);
    return cleanItem(
      {
        ...a,
        n: 'Copy of ' + a.n,
        ic: a.own ? a.ic : k,
        lit: a.lit || 'day',
        sea: a.no == WATER_CAVEAT,
        l: null
      },
      0
    );
  }
  const j = HOUSE_JOBS.find(x => x.k == k),
    L = f => jobLimit(so.job, f);
  if (j.own) return cleanItem({ ...j, n: 'Copy of ' + j.n, l: null }, 1);
  const R = {
    salt: eventRule('snow', 'b', L('snow')),
    shovel: eventRule('snow', 'a', L('snow')),
    tap: eventRule('cold', 'd', L('cold'), { rest: 2 }),
    wind: eventRule('wind', 'b', L('gust')),
    water: eventRule('rain', 's', L('rain'), { hrs: 48, mo: 'grow' }),
    mow: goodRule({ f: [45, 95], w: [0, 25], p: 25, db: 8, soon: 4, r: 2, mo: 'grow', rest: 4 }),
    paint: goodRule({ f: [50, 90], w: [0, 15], p: 25, db: 48, da: 24, r: 4, mo: 'grow', rest: 13 }),
    fresh: goodRule({ f: [L('wlo'), L('whi')], w: [0, 15], p: 20, dew: 60, air: 60, lit: 'any', r: 3 }),
    shut: eventRule('hot', 'd', L('sunhot')),
    sunin: goodRule({ f: [-40, 45], p: 100, sky: [0, 40], r: 3 }),
    leak: goodRule({ f: [-40, 32], w: [15, 60], p: 100, r: 3, rest: 30 })
  };
  return cleanItem({ n: 'Copy of ' + j.n, ic: k, ...R[k] }, 1);
}
// ---- a rule in one line, always written from the rule itself, so it stays true after a change ----
const inchesWords = v => (v == 1 ? '1 inch' : v + ' inches'),
  hoursWords = n => (n % 24 ? `${n} hour${n == 1 ? '' : 's'}` : `${n / 24} day${n == 24 ? '' : 's'}`),
  degreeRangeText = ([a, b]) =>
    a <= -40 && b >= 120
      ? ''
      : a <= -40
        ? `up to ${degreesText(b)}`
        : b >= 120
          ? `${degreesText(a)} or warmer`
          : `${shownDegrees(a)} to ${degreesText(b)}`,
  joinWithAnd = (L, w = 'and') =>
    L.length < 3 ? L.join(` ${w} `) : L.slice(0, -1).join(', ') + ` ${w} ` + L[L.length - 1];
const monthsText = m =>
  m == 'grow'
    ? 'in the growing season'
    : m
      ? m[0] == m[1]
        ? 'in ' + MONTH_NAMES[m[0] - 1]
        : `${MONTH_NAMES[m[0] - 1]} to ${MONTH_NAMES[m[1] - 1]}`
      : '';
const icy = x => (x.at == 'a' ? '' : ', or ice');
// ice needs salt before it, but leaves nothing to clear
const evWhat = x =>
  ({
    rain: () => (x.vx ? `${x.v} to ${inchesWords(x.vx)} of rain` : `${inchesWords(x.v)} of rain or more`),
    snow: () =>
      x.vx
        ? `${x.v} to ${inchesWords(x.vx)} of snow${icy(x)}`
        : `${inchesWords(x.v)} of snow or more${icy(x)}`,
    wind: () => `gusts of ${x.v} mph or more`,
    cold: () => `${degreesText(x.v)} or colder`,
    hot: () => `${degreesText(x.v)} or hotter`,
    storm: () => 'thunderstorms'
  })[x.e]();
function goodSay(x) {
  // what sets a rule apart comes first
  const L = [];
  if (x.lit == 'gold') L.push('near sunrise or sunset');
  if (x.lit == 'night') L.push('after dark');
  if (x.snow != null) L.push(`${inchesWords(x.snow)} of snow on the ground`);
  if (x.db && x.da) L.push(`dry for ${hoursWords(x.db)} before and ${hoursWords(x.da)} after`);
  else if (x.db) L.push(`dry for ${hoursWords(x.db)} before`);
  else if (x.da) L.push(`dry for ${hoursWords(x.da)} after`);
  if (x.soon) L.push(`rain coming within ${hoursWords(x.soon * 24)}`);
  L.push(degreeRangeText(x.f));
  if (x.w[0] > 0) L.push(`wind ${x.w[0]} to ${x.w[1]} mph`);
  else if (x.w[1] < 60) L.push(`wind up to ${x.w[1]} mph`);
  if (x.g != null) L.push(`gusts up to ${x.g}`);
  if (x.p < 100) L.push(`rain chance up to ${x.p}%`);
  if (x.dew != null) L.push(`dew point up to ${degreesText(x.dew)}`);
  if (x.sky)
    L.push(
      x.sky[0] <= 0
        ? `cloud up to ${x.sky[1]}%`
        : x.sky[1] >= 100
          ? `at least ${x.sky[0]}% cloud`
          : `${x.sky[0]} to ${x.sky[1]}% cloud`
    );
  if (x.moon != null) L.push('little moonlight');
  if (x.air != null) L.push('clean air');
  if (x.mo) L.push(monthsText(x.mo));
  return L.filter(Boolean).join(', ') || 'Any weather';
}
const eventText = x => {
  const w = evWhat(x);
  return (
    {
      b: x.e == 'cold' || x.e == 'hot' ? 'Before it’s ' + w : 'Before ' + w,
      d: x.e == 'cold' || x.e == 'hot' ? 'When it’s ' + w : 'During ' + w,
      a: 'After ' + w,
      s: `Hold off until ${x.hrs ? hoursWords(x.hrs) + ' after ' : 'the end of '}${w}`
    }[x.at] + (x.mo ? ', ' + monthsText(x.mo) : '')
  );
};
const dryText = x =>
  `Under ${inchesWords(x.v)} of rain in the ` +
  `next ${x.days == 1 ? 'day' : x.days + ' days'}${x.hi != null ? `, and highs of ${degreesText(x.hi)} or more` : ''}${x.mo ? ', ' + monthsText(x.mo) : ''}`;
const ruleSay = (x, job) =>
  capitalize(!job || x.ty == 'good' ? goodSay(x) : x.ty == 'ev' ? eventText(x) : dryText(x));
// the seven that came with the app, said the same way with their limits as they are now
const jobText = (k, o) => {
  const L = f => jobLimit(o, f);
  return {
    salt: () => `Before ${inchesWords(L('snow'))} of snow or more, or freezing rain`,
    shovel: () => `After ${inchesWords(L('snow'))} of snow or more, by the next morning`,
    tap: () => `When it’s ${degreesText(L('cold'))} or colder`,
    mow: () => 'Dry grass, before the next rain, in the growing season',
    water: () => `Hold off until 2 days after ${inchesWords(L('rain'))} of rain or more`,
    wind: () => `Before gusts of ${L('gust')} mph or more`,
    paint: () =>
      `${shownDegrees(50)} to ${degreesText(90)}, light wind, dry for 2 days before and 1 day after`,
    fresh: () =>
      `${shownDegrees(L('wlo'))} to ${degreesText(L('whi'))}, dry, calm and clean air, or 10 minutes at the mildest hour`,
    shut: () => `Sunny days of ${degreesText(L('sunhot'))} or more`,
    sunin: () => `Sunny days of ${degreesText(45)} or colder`,
    leak: () => `Wind of 15 mph or more at ${degreesText(32)} or colder`
  }[k]();
};
// ---- when a job of someone's own shows ----
const inMonths = (model, mo, d) => {
  if (!mo) return true;
  if (mo == 'grow') return growing(model);
  const m = +d.slice(5, 7);
  return mo[0] <= mo[1] ? m >= mo[0] && m <= mo[1] : m >= mo[0] || m <= mo[1];
};
// stretches of hours that pass a test, with breaks of up to 'gap' hours between them
function runsOf(H, test, gap) {
  const R = [];
  H.forEach((x, i) => {
    if (!test(x)) return;
    const l = R[R.length - 1];
    if (l && i - l.e <= gap) l.e = i + 1;
    else R.push({ a: i, e: i + 1 });
  });
  return R;
}
function evRuns(model, x) {
  const hours = model.src.hours,
    hs = r => hours.slice(r.a, r.e),
    sum = (r, k) => hs(r).reduce((s, y) => s + (y[k] || 0), 0),
    most = v => !x.vx || v <= x.vx,
    ice = y => x.at != 'a' && y.kind == 'freezing rain' && y.pop >= 50;
  if (x.e == 'rain')
    return runsOf(hours, y => y.rain >= 0.008, 6)
      .map(r => ({ ...r, v: sum(r, 'rain') }))
      .filter(r => +r.v.toFixed(2) >= x.v && most(r.v));
  if (x.e == 'snow')
    return runsOf(hours, y => y.snow >= 0.02 || ice(y), 6)
      .map(r => ({ ...r, v: sum(r, 'snow'), ice: hs(r).some(ice) }))
      .filter(r => r.ice || (+r.v.toFixed(2) >= x.v && most(r.v)));
  if (x.e == 'wind')
    return runsOf(hours, y => (y.gust ?? y.wind) >= x.v, 6).map(r => ({
      ...r,
      v: highest(hs(r).map(y => y.gust ?? y.wind))
    }));
  if (x.e == 'storm')
    return runsOf(hours, y => y.kind == 'storms' && y.pop >= 30, 6).map(r => ({
      ...r,
      v: highest(hs(r).map(y => y.pop))
    }));
  return runsOf(hours, y => (x.e == 'cold' ? y.t <= x.v : y.t >= x.v), 3).map(r => ({
    ...r,
    v: (x.e == 'cold' ? lowest : highest)(hs(r).map(y => y.t))
  }));
}
function ownJob(model, x) {
  const hours = model.src.hours,
    i0 = hours.length - model.H.length,
    H1 = 36e5,
    tm = nextDate(model.nd),
    W = d => dayWord(model, d),
    hh = i => hours[Math.min(i, hours.length - 1)],
    end = i => (i < hours.length ? hours[i].ms : hours[hours.length - 1].ms + H1),
    at = y => `${hourLabel(y.h)} ${W(y.d)}`,
    now = hours[i0].ms;
  if (x.ty == 'ev') {
    const say = r =>
      ({
        rain: () =>
          `About ${rainAmountText(r.v)} ${rainAmountText(r.v) == '1' ? 'inch' : 'inches'} of ` +
          `rain ${r.a <= i0 ? (r.e > i0 ? 'now' : 'has fallen') : onDay(model, hours[r.a].d)}.`,
        snow: () =>
          r.ice && r.v < 0.1
            ? `Ice ${r.a <= i0 ? 'now' : onDay(model, hours[r.a].d)}.`
            : `About ${snowAmountText(r.v)} ${snowAmountText(r.v) == '1' ? 'inch' : 'inches'} of ` +
              `snow${r.ice ? ' and ice' : ''}${r.e <= i0 ? ', which has ended' : r.e < hours.length ? `, ending around ${at(hh(r.e))}` : ''}.`,
        wind: () => `Gusts up to ${r.v} mph.`,
        storm: () =>
          `Thunderstorms, ${r.v}% around ${at(hours.slice(r.a, r.e).reduce((a, y) => (y.pop > a.pop ? y : a)))}.`,
        cold: () => `Down to ${degreesText(r.v)}.`,
        hot: () => `Up to ${degreesText(r.v)}.`
      })[x.e]();
    const R = evRuns(model, x).filter(r => inMonths(model, x.mo, hours[r.a].d)),
      far = x.at == 'b' ? 96 : 120,
      rest = 12 + (x.rest || 0) * 24,
      mk = (r, by, due, to = end(r.e)) => ({ by, y: say(r), from: hours[r.a].ms, to, due, rest });
    if (x.at == 'b') {
      const r = R.find(r => r.a > i0 && r.a < i0 + far);
      if (!r) return null;
      const y = hours[r.a],
        q = nightOfDay(y);
      // frost in the small hours is a job for the evening before
      return mk(
        r,
        x.e == 'cold' && y.h < 11 && q >= model.nd && (q > model.nd || model.nh < 20)
          ? `By ${q == model.nd ? 'this evening' : q == tm ? 'tomorrow evening' : dayNameOf(q) + ' evening'}`
          : 'Before ' + at(y),
        y.ms
      );
    }
    if (x.at == 's') {
      const n = x.hrs * H1,
        r = R.find(r => r.a < i0 + 84 && end(r.e) + n > now && (r.e < hours.length || r.a > i0));
      if (!r) return null;
      const t = end(r.e) + n,
        z = inTimeZone(model.src.tz)(t);
      return {
        ...mk(r, 'Until ' + (z.d == model.nd ? hourLabel(z.h) + ' today' : W(z.d)), now, t),
        rest: x.rest ? x.rest * 24 : 0
      };
    }
    if (x.at == 'a') {
      const r = R.find(r => r.e > i0 - 24 && r.a < i0 + 72 && r.e < hours.length);
      return r ? mk(r, r.e <= i0 ? 'Now' : 'After ' + at(hours[r.e]), Math.max(end(r.e), now)) : null;
    }
    const r = R.find(r => r.e > i0 && r.a < i0 + far);
    if (!r) return null;
    const a = hours[Math.max(r.a, i0)],
      z = hh(r.e),
      q = nightOfDay(a),
      nite = (a.h >= 17 || a.h < 10) && x.e == 'cold';
    return mk(
      r,
      r.a <= i0
        ? r.e < hours.length && r.e - i0 < 30
          ? 'Now, until ' + (z.d == model.nd ? hourLabel(z.h) : at(z))
          : 'Now'
        : nite
          ? q == model.nd
            ? 'Tonight'
            : q < model.nd
              ? 'This morning'
              : q == tm
                ? 'Tomorrow night'
                : dayNameOf(q) + ' night'
          : a.d == z.d || z.h == 0
            ? `${capitalize(W(a.d))} ${windowText({ a: r.a, e: r.e, h: a.h })}`
            : `${capitalize(W(a.d))} from ${hourLabel(a.h)}`,
      a.ms
    );
  }
  if (x.ty == 'dry') {
    if (!inMonths(model, x.mo, model.nd)) return null;
    const N = hours.slice(i0, i0 + x.days * 24);
    if (N.length < x.days * 24 - 6 || N.some(y => y.rain == null && !(y.pop <= 30))) return null;
    const was = hours.slice(Math.max(0, i0 - 24), i0).reduce((s, y) => s + (y.rain || 0), 0),
      v = N.reduce((s, y) => s + (y.rain || 0), 0),
      hi = highest(
        model.days
          .slice(0, x.days)
          .filter(Boolean)
          .map(d => d.hi)
      );
    if (was + v >= x.v || (x.hi != null && hi < x.hi)) return null;
    const to = N[N.length - 1].d;
    return {
      by: 'Today',
      y:
        `${v < 0.01 ? 'No' : 'Only ' + rainAmountText(v) + ' inches of'} rain ` +
        `through ${W(to) == 'today' ? 'tonight' : W(to)}, with highs up to ${degreesText(hi)}.`,
      from: now,
      to: now,
      due: now + 12 * H1,
      rest: (x.rest || 1) * 24
    };
  }
  const R = goodRuns(model, x);
  if (!R.length) return null;
  const D = [...new Set(R.map(r => r.d))],
    b = runOn(R, D[0]),
    one = `${capitalize(W(D[0]))} ${spanN(b)}`;
  return {
    by:
      D.length == 1
        ? one
        : D.length < 4
          ? capitalize(joinWithAnd(D.map(W), 'or'))
          : `${capitalize(W(D[0]))}, or ${D.length - 1} other days`,
    y:
      `${D.length == 1 ? '' : one + ', '}${degs(model, b)}.` +
      (x.da >= 12
        ? ` Dry for ${hoursWords(x.da)} after.`
        : x.db >= 12
          ? ` Dry for ${hoursWords(x.db)} before.`
          : '') +
      `${x.soon ? ' Then rain.' : ''}`,
    from: now,
    to: now,
    due: model.H[b.a].ms,
    rest: (x.rest || 1) * 24
  };
}
const goodRuns = (model, x) =>
  goodWindows(model, { ...x, lit: !x.lit || x.lit == 'day' ? 'work' : x.lit }, 100, model.H.length).filter(
    r => inMonths(model, x.mo, r.d)
  );
// ---- what a rule would do in the forecast on screen, and when it does nothing, what is in the way ----
function weekSay(model, x, job, air = 100) {
  if (!model) return '';
  model.has = model.has || {};
  const W = d => dayWord(model, d),
    off =
      x.mo && !inMonths(model, x.mo, model.nd)
        ? x.mo == 'grow'
          ? 'It waits for mild days with no frost.'
          : `It shows only ${/^in/.test(monthsText(x.mo)) ? monthsText(x.mo) : 'from ' + monthsText(x.mo)}.`
        : '';
  if (job && x.ty != 'good') {
    const r = ownJob(model, x);
    return r
      ? `<b>This week:</b> it shows as “${r.by}”. ${r.y}`
      : `<b>This week:</b> it wouldn’t show. ${off || (x.ty == 'dry' ? 'It isn’t dry or warm enough for this.' : 'Nothing like that is in the forecast.')}`;
  }
  const run = y => (job ? goodRuns(model, y) : goodWindows(model, y, air, model.H.length)),
    days = R => [...new Set(R.map(r => r.d))],
    D = days(run(x));
  if (D.length) return `<b>This week:</b> good ${joinWithAnd(D.map(W))}.`;
  if (off) return `<b>This week:</b> it wouldn’t show. ${off}`;
  if (x.snow != null && !model.gnd)
    return '<b>This week:</b> can’t tell yet. It needs the snow on the ground, which loads once this is on your list.';
  // the first limit that, on its own, keeps it from showing
  const free = {
      f: WIDEST_LIMITS.f,
      w: WIDEST_LIMITS.w,
      p: 100,
      g: null,
      dew: null,
      sky: null,
      moon: null,
      air: null,
      snow: null,
      db: 0,
      da: 0,
      soon: 0,
      r: 1,
      lit: 'any'
    },
    why = {
      f: 'the temperature range',
      w: 'the wind range',
      p: 'the chance of rain',
      g: 'the gust limit',
      dew: 'the dew point',
      sky: 'the cloud range',
      moon: 'the moonlight',
      air: 'the air quality',
      snow: 'the snow on the ground',
      db: 'the dry time before it',
      da: 'the dry time after it',
      soon: 'the rain that has to follow',
      r: 'the number of hours in a row',
      lit: 'the time of day'
    },
    L = Object.keys(free).filter(k => x[k] != null && run({ ...x, [k]: free[k] }).length);
  return `<b>This week:</b> it wouldn’t show. ${
    L.length
      ? `What’s in the way is ${joinWithAnd(
          L.slice(0, 2).map(k => why[k]),
          'or'
        )}.`
      : 'More than one limit is in the way.'
  }`;
}
const sameItem = (a, b) => {
  const f = x => {
    const { k, l, ...y } = x;
    return JSON.stringify(Object.entries(y).sort());
  };
  return f(a) == f(b);
};
