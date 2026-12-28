function iceAhead(model) {
  if (model.ice !== undefined) return model.ice;
  const hours = model.src.hours,
    i0 = hours.length - model.H.length,
    n = Math.min(hours.length, i0 + ICE_HOURS_AHEAD),
    old = hours.slice(0, i0).reduce((s, x) => s + (x.snow || 0), 0),
    g = model.gnd && groundAt(model.gnd, model.now.ms, 1),
    sure = i => i < i0 || hours[i].pop == null || hours[i].pop >= 40;
  const cover = i => {
      if (g) return g.now >= 1 || hours.slice(i0, i).reduce((s, x) => s + (x.snow || 0), 0) >= 1;
      return old + hours.slice(i0, i).reduce((s, x) => s + (x.snow || 0), 0) >= 1;
    },
    wet = i => hours[i].rain >= 0.005 && hours[i].t > 32 && sure(i),
    z = i => hours[i].kind == 'freezing rain' && sure(i);
  let e = null;
  for (let i = Math.max(1, i0 - 3); i < n && !e; i++) {
    if (i >= i0 && z(i)) {
      e = { a: i, k: 'zr' };
      break;
    }
    if (!(hours[i].t <= 32 && (hours[i - 1].t > 32 || z(i - 1)))) continue; // the hour it drops to freezing
    let rain = 0,
      last = -1,
      melt = 0,
      ml = -1;
    for (let j = i - 1; j >= Math.max(0, i - 12); j--) {
      if (wet(j)) {
        rain += hours[j].rain;
        if (last < 0) last = j;
      }
      if (hours[j].t >= 35 && cover(j)) {
        melt++;
        if (ml < 0) ml = j;
      }
    }
    const dry = last < 0 ? 0 : hours.slice(last + 1, i).filter(x => x.wind >= 10 && x.hum < 70).length;
    if (rain >= 0.02 && dry < 5) e = { a: i, k: 'rain', v: rain, l: last };
    else if (melt >= 3) e = { a: i, k: 'melt', l: ml };
  }
  if (!e) return (model.ice = null);
  let b = e.a,
    warm = 0;
  while (b < hours.length && b - e.a < 18) {
    if (hours[b].t >= 34) {
      if (++warm > 1) {
        b--;
        break;
      }
    } else warm = 0;
    b++;
  }
  b = Math.min(b, hours.length - 1);
  const lo = lowest(hours.slice(e.a, b + 1).map(x => x.t));
  if (b <= i0 || (e.k != 'zr' && lo > 31)) return (model.ice = null);
  return (model.ice = { ...e, b, lo, from: hours[e.a].ms, to: hours[b].ms, now: e.a <= i0 });
}
function iceAlert(model) {
  const e = iceAhead(model);
  if (!e) return null;
  const hours = model.src.hours,
    w = x =>
      x.d == model.nd ? (x.h < 5 && model.nh < 5 ? 'this morning' : 'today') : shortDay(x.d).slice(0, 3),
    at = x => `${hourLabel(x.h)} ${w(x)}`,
    a = hours[e.a],
    b = hours[e.b],
    F = degreesText(32, SHOW_CELSIUS ? '°C' : '°'),
    last = e.l >= 0 ? hours[e.l] : null;
  const why =
    e.k == 'zr'
      ? 'Freezing rain is in the forecast. It turns to ice as it lands.'
      : e.k == 'rain'
        ? `About ${rainAmountText(e.v) == '0' ? 'a trace' : rainAmountText(e.v) + ' inches'} of ` +
          `rain ${last.ms < model.now.ms ? 'has fallen' : `falls by ${at(last)}`}, and then ` +
          `it ${e.now ? 'has dropped' : 'drops'} to freezing${e.now ? '' : ` around ${at(a)}`}, on the way ` +
          `to ${degreesText(e.lo)}. Water that hasn’t dried can freeze.`
        : `Snow ${last.ms < model.now.ms ? 'has been melting' : 'melts'} above freezing, and then ` +
          `it ${e.now ? 'has dropped' : 'drops'} below ${F}${e.now ? '' : ` around ${at(a)}`}, on the way ` +
          `to ${degreesText(e.lo)}. Meltwater can freeze again.`;
  return {
    event: 'Possible ice',
    ends: 0,
    off: 0,
    sev: 3,
    air: 1,
    ice: 1,
    brief: e.now ? `Now, until about ${at(b)}` : `${at(a)} to ${at(b)}`,
    parts: [
      ['Why', why],
      [
        'Where it forms first',
        'Steps, driveways, parking lots, bridges and shaded roads. Black ice looks like a wet patch.'
      ],
      [
        'What to do',
        'Put salt or sand down before it freezes, take short steps, and leave extra room when you drive.'
      ],
      [
        'Keep in mind',
        'This is a guess from the forecast. It can’t see the ground, so no ice warning doesn’t mean the ground is clear.'
      ]
    ]
  };
}
