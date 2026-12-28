function cloudsOf(c) {
  // c: {L: layers measured or null, lo, md, hi: forecast cover in percent or null, r: rain or snow in the
  // hour, t: temperature, raw, vis: miles, mi: how far the station is, up: is the sun up}
  const S0 = [],
    L = c.L,
    low = (L || []).filter(l => l.f < 6500),
    mid = (L || []).filter(l => l.f >= 6500),
    big = a =>
      a.reduce((x, y) => (!x || CLOUD_COVER_CODES[y.a][0] > CLOUD_COVER_CODES[x.a][0] ? y : x), null),
    bl = big(low),
    bm = big(mid),
    near = c.mi == null ? '' : `The station ${distanceText(c.mi)} away`,
    ft = l => l.f.toLocaleString('en-US') + ' feet up';
  const lo = bl
      ? Math.max(CLOUD_COVER_CODES[bl.a][0], Math.min(CLOUD_COVER_CODES[bl.a][1], c.lo ?? 0))
      : L
        ? 0
        : (c.lo ?? 0),
    md = Math.max(
      bm ? CLOUD_COVER_CODES[bm.a][0] : 0,
      bm ? Math.min(CLOUD_COVER_CODES[bm.a][1], c.md ?? 0) : (c.md ?? 0)
    ),
    hi = c.hi ?? 0,
    wet = c.r > 0.2 || /(^| )[-+]?(RA|SN|PL)/.test(c.raw || ''),
    fc = v => `The forecast has it over ${Math.round(v)}% of the sky.`;
  if (/\bCB\b|\+?TS|VCTS/.test(c.raw || ''))
    return done([{ k: 'cb', b: 'all', c: 80, w: `${near} reports a thunderstorm or a storm cloud.` }]);
  if ((bl && bl.a == 'VV') || (c.vis != null && c.vis <= 0.6 && !/SN/.test(c.raw || '')))
    S0.push({
      k: 'fg',
      b: 'low',
      c: 100,
      w: `${near} can see only ${c.vis != null && c.vis < 1 ? 'a short way' : 'straight up into cloud'}.`
    });
  else if (lo >= 10) {
    const warm = c.t >= 50 && c.up,
      k = wet && md > 70 ? 'ns' : lo >= 95 ? 'st' : lo >= 50 ? 'sc' : warm ? 'cu' : 'sc',
      alt = k == 'ns' ? null : lo >= 78 && lo < 95 ? 'st' : lo >= 37 && lo < 50 && warm ? 'sc' : null;
    S0.push({
      k,
      b: 'low',
      c: lo,
      alt,
      w:
        '' +
        (bl ? `${near} measures cloud ${ft(bl)}, and it covers ${CLOUD_COVER_CODES[bl.a][2]}.` : fc(lo)) +
        ` ` +
        (k == 'ns'
          ? 'With thick cloud above and steady rain or snow, it’s one deep layer.'
          : alt == 'st'
            ? 'It’s too full to be clearly lumpy, and too broken to be one flat sheet.'
            : alt
              ? 'By day it could be separate puffs or joined-up rolls.'
              : lo >= 95
                ? 'A full, even cover that low is usually a flat sheet.'
                : lo >= 50
                  ? 'Low cloud with gaps is usually lumpy.'
                  : warm
                    ? 'Scattered low cloud on a mild day is usually puffy.'
                    : 'Small low patches in cold or night air are usually lumpy bits.')
    });
  }
  if (md >= 20) {
    const k = wet && md > 70 ? 'ns' : md >= 75 ? 'as' : 'ac';
    if (!(k == 'ns' && S0.some(s => s.k == 'ns')))
      S0.push({
        k,
        b: 'mid',
        c: md,
        w:
          `${bm ? `${near} measures cloud ${ft(bm)}. ` : ''}${c.md == null ? '' : fc(md)} ` +
          (k == 'ns'
            ? 'With steady rain or snow, it’s thick.'
            : md >= 75
              ? 'That full, it’s usually a smooth sheet.'
              : 'With gaps, it’s usually patches of small puffs.')
      });
  }
  if (hi >= 20)
    S0.push({
      k: hi >= 75 ? 'cs' : 'ci',
      b: 'high',
      c: hi,
      w:
        `${fc(hi)} ` +
        (md >= 75 || lo >= 95
          ? 'You may not see it past the cloud below.'
          : hi >= 75
            ? `Look for a ring around the ${c.up ? 'sun or moon' : 'moon'}.`
            : 'Up there it’s all ice, so it looks like wisps.')
    });
  return done(S0);
  function done(S0) {
    const m =
      S0.find(s => s.k == 'cb' || s.k == 'fg' || s.k == 'ns') ||
      S0.slice()
        .sort((a, b) => b.c - a.c)
        .find(s => s.b != 'high' || S0.every(x => x.b == 'high' || x.c < 25)) ||
      S0[0] ||
      null;
    return {
      S: S0,
      m,
      alt: m && m.alt,
      name: !m
        ? 'Mostly clear'
        : capitalize(CLOUD_KINDS[m.k][0]) + (m.alt ? ` or ${CLOUD_KINDS[m.alt][0]}` : '')
    };
  }
}
// the clouds a forecast gives for a later time. Their height and type come from the same forecast as the
// Clouds row, the cover in all from weather.gov, as in the words above the sky
function cloudsAt(model, ms, sky, t) {
  const m = model.met,
    g = f => modelValueAt(m, ms, f);
  if (sky == null && !m) return null;
  const R = cloudsOf({
      L: null,
      lo: g('lo'),
      md: g('md'),
      hi: g('hi'),
      r: g('r') ?? 0,
      t: t ?? model.cur.t,
      raw: '',
      vis: null,
      mi: null,
      up: false
    }),
    top = R.S.length ? highest(R.S.map(s => s.c)) : 0;
  if (sky == null) return R;
  if (sky < 8) return { S: [] };
  if (!top) return { S: [{ k: sky >= 75 ? 'as' : 'ac', b: 'mid', c: sky }] };
  return { S: R.S.map(s => ({ ...s, c: Math.min(100, (s.c * sky) / top) })).filter(s => s.c >= 8) };
}
// what is up there now, and how much of the sky it covers in all. Null while neither the station nor the
// forecast has answered
function cloudNow(model) {
  const s = model.stn,
    m = model.met;
  if (!m && !(s && s.cl)) return null;
  if (model.cln) return model.cln;
  const R = cloudsOf({
    L: s ? s.cl : null,
    lo: modelValueAt(m, model.ms, 'lo'),
    md: modelValueAt(m, model.ms, 'md'),
    hi: modelValueAt(m, model.ms, 'hi'),
    r: modelValueAt(m, model.ms, 'r') ?? 0,
    t: model.cur.t,
    raw: s ? s.raw : '',
    vis: s && s.vis != null ? s.vis / 1609.34 : null,
    mi: s ? s.mi : null,
    up: model.up
  });
  R.sn = /SN/.test(s ? s.raw || '' : '') || model.cur.t <= 33;
  R.cov = R.S.length ? Math.round(highest(R.S.map(x => x.c))) : 0;
  return (model.cln = R);
}
