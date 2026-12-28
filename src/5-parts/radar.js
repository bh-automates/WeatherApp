async function paintNow(c, u) {
  const r = await fetch(u);
  if (!r.ok) throw 0;
  const b = await createImageBitmap(await r.blob()),
    x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(b, 0, 0);
  const d = x.getImageData(0, 0, 256, 256);
  cleanRadarPixels(d.data);
  x.putImageData(d, 0, 0);
}
const radarLegend = f =>
  f.now
    ? '<p class="leg"><i class="ln"></i>Rain or snow<span>light to heavy</span></p>'
    : '<p class="leg"><i class="ls"></i>Snow<i class="lr"></i>Rain<i class="li0"></i>Ice or mix<span>darker is heavier</span></p>';
const mercatorXY = (lat, lon, z) => {
  const n = 2 ** z * 256;
  return [((lon + 180) / 360) * n, ((1 - Math.asinh(Math.tan(lat * DEGREE)) / Math.PI) / 2) * n];
};
// when the real picture was taken
const radarCovers = place => place.lat > 23 && place.lat < 50.5 && place.lon > -126 && place.lon < -66;
// the forecast radar stops at the lower 48
function radarFrames(run, ms, seen) {
  const h = Math.floor(ms / 36e5) * 36e5,
    F = [{ ms, now: 1, seen, src: 'nexrad-n0q-900913', q: '?t=' + Math.floor(ms / 3e5) }];
  for (let i = 1; i <= 6; i++) {
    const t = h + i * 36e5,
      m = Math.round((t - run) / 6e4);
    if (m <= 1080)
      F.push({ ms: t, src: `hrrr::REFP-F${String(m).padStart(4, '0')}-0`, q: '?run=' + run / 6e4, run });
  }
  return F;
}
const mapTiles = (W, H, cx, cy, z, s, u, cls, q = '') => {
  const T = 256 * s,
    ox = cx * s - W / 2,
    oy = cy * s - H / 2;
  let o = '';
  for (let x = Math.floor(ox / T); x * T < ox + W; x++)
    for (let y = Math.floor(oy / T); y * T < oy + H; y++) {
      const at =
        `data-u="${u}/${z}/${x}/${y}.png${q}" ` +
        `style="left:${(x * T - ox).toFixed(1)}px;top:${(y * T - oy).toFixed(1)}px;width:${T + 0.3}px;height:${T + 0.3}px"`;
      o +=
        cls == 'now'
          ? `<canvas class="rad" width="256" height="256" ${at}></canvas>`
          : `<img class="${cls}" alt="" ${at}>`;
    }
  return o;
};
const radarTag = (f, tz) => {
  const a = inTimeZone(tz)(f.ms);
  const b = f.seen && inTimeZone(tz)(f.seen);
  return f.now
    ? b
      ? clockText(b.h + b.m / 60) + ', measured'
      : 'Now, measured'
    : hourLabel(a.h) + ', forecast';
};
// o: {top, low: the controls above and below the map, wide: the whole country, A: the fronts to draw on the
// picture of now, late: what to say while they are missing}
function radarView(model, at, F, i, W = 366, H = 366, tz, o = {}) {
  const z6 = mercatorXY(at.lat, at.lon, 6),
    z7 = mercatorXY(at.lat, at.lon, 7),
    ck = x => {
      const a = inTimeZone(tz)(x);
      return a.m ? clockText(a.h + a.m / 60) : hourLabel(a.h);
    },
    f = F[i],
    V = o.wide ? mapProjection(W, H, at) : null,
    C = V && o.A ? centers(o.A, V, at) : { s: '', used: [] },
    dot = (x, y, n) =>
      `<circle class="cd" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2"/><text class="ct" x="${x.toFixed(1)}" y="${(y - 5).toFixed(1)}">${n}</text>`;
  const c = V
    ? cityDots(V, C.used, 1)
    : US_CITIES.map(c => {
        const p = mercatorXY(c.lat, c.lon, 6);
        return { ...c, x: p[0] - z6[0] + W / 2, y: p[1] - z6[1] + H / 2 };
      })
        .filter(
          c =>
            c.x > 20 &&
            c.x < W - 20 &&
            c.y > 18 &&
            c.y < H - 12 &&
            !(c.x < 190 && c.y > H - 42) &&
            Math.hypot(c.x - W / 2, c.y - H / 2) > 26
        )
        .reduce(
          (a, c) => (a.some(b => Math.abs(b.x - c.x) < 62 && Math.abs(b.y - c.y) < 20) ? a : a.concat(c)),
          []
        )
        .map(c => dot(c.x, c.y, c.n))
        .join('');
  const six = model ? model.H.slice(0, 7) : [],
    pk = six.reduce((a, b) => (b.pop > (a ? a.pop : -1) ? b : a), null),
    say = !pk
      ? ''
      : pk.pop < 15
        ? `Little chance of rain or snow here through ${ck(F[F.length - 1].ms)}.`
        : `${pk.pop}% chance of ${pk.kind || 'rain or snow'} here, highest around ${hourLabel(pk.h)}.`,
    src = g => ['cache/tile.py/1.0.0/' + g.src, g.now ? 'now' : 'rad', g.q],
    pic = g =>
      V
        ? mapTiles(W, H, V.c[0], V.c[1], V.z, V.s, ...src(g)) +
          (g.now && o.A
            ? `<svg viewBox="0 0 ${W} ${H}">${o.A.F.map(f => frontLine(f, V)).join('')}${C.s}</svg>`
            : '')
        : mapTiles(W, H, ...z6, 6, 1, ...src(g));
  return (
    `<section id="radar"><h2>Radar, next 6 hours</h2>${o.top || ''}<p class="cap up">${say}</p><div ` +
    `class="map" ` +
    (`style="width:${W}px;height:${H}px">` +
      (V
        ? wmTiles(V)
        : ['uscounties', 'usstates']
            .map(b =>
              mapTiles(
                W,
                H,
                ...(W > 500 ? [...z6, 6, 1] : [...z7, 7, 0.5]),
                'c/tile.py/1.0.0/' + b,
                b == 'usstates' ? 'sta' : 'cty'
              )
            )
            .join('')) +
      `` +
      F.map(
        (g, k) =>
          `<div class="fr${k == i ? ' on' : ''}${g.now ? ' real' : ''}">${pic(g)}<span class="miss"></span></div>`
      ).join('') +
      `
 `) +
    ` <svg viewBox="0 ` +
    `0 ${W} ${H}">${c}${V ? youDot(V, at) : `<circle class="you" cx="${W / 2}" cy="${H / 2}" r="6"/>`}</svg>` +
    `<b class="tag">${radarTag(f, tz)}</b></div>${o.low || ''}
  <div class="tms" role="group" ` +
    (`aria-label="Time">` +
      F.map(
        (g, k) =>
          `<button data-frame="${k}" class="${k == i ? 'on' : ''}">` +
          (g.now ? 'Now' : ck(g.ms).replace(' ', '<small>') + '</small>') +
          `</button>`
      ).join('') +
      `<button `) +
    `data-play="1" class="ply" aria-label="Play the six hours"><svg viewBox="0 0 24 24"><path d="M8 5l11 ` +
    `7-11 7Z"/></svg></button></div>
 ` +
    (` ${radarLegend(f)}` +
      (!o.wide
        ? ''
        : o.A
          ? frontKey(new Set(o.A.F.map(f => f.k))) +
            `<p class="cap">Fronts, highs and lows are on the picture of now, as they stood at ${ck(o.A.ms)}.</p>`
          : `<p class="cap">${o.late || ''}</p>`) +
      `</section>`)
  );
}
const radarAbout = tz => {
  const f = RADAR.F[1],
    q = f && inTimeZone(tz)(f.run);
  return (
    `<b>Radar:</b> the first picture is real radar, without the faintest flurries. The rest are a ` +
    `computer forecast${q ? ` made at ${q.m ? clockText(q.h + q.m / 60) : hourLabel(q.h)}` : ''} of what ` +
    `radar will show, so treat the edges as a guess.</p><p><b>Weather map:</b> H is high pressure, which ` +
    `usually brings settled weather. L is low pressure, which brings cloud, wind and rain or snow. ` +
    `Fronts are where two kinds of air meet, and the weather often changes as one passes. Forecasters at ` +
    `the Weather Prediction Center redraw the map every three hours, and it arrives about an hour and a ` +
    `half after the time on it. The thin lines and the wind come from airport readings across the ` +
    `country.`
  );
};
const segmentButtons = (k, v, L, n) =>
  `<div class="sg" role="group" ` +
  `aria-label="${n}">${L.map(([a, t]) => `<button data-${k}="${a}" class="${v == a ? 'on' : ''}" aria-pressed="${v == a}">${t}</button>`).join('')}</div>`;
function drawRadar(L, cw) {
  const p = placeNow(),
    map = state.rv == 'map',
    top = segmentButtons(
      'rv',
      state.rv,
      [
        ['radar', 'Radar'],
        ['map', 'Weather map']
      ],
      'Which map'
    ),
    low = segmentButtons(
      'wide',
      state.wide ? 1 : 0,
      [
        [0, 'Near me'],
        [1, 'Whole country']
      ],
      'How much to show'
    ),
    none = t => `<section><h2>${map ? 'Weather map' : 'Radar, next 6 hours'}</h2><p>${t}</p></section>`;
  if (PREVIEW_SNAPSHOT) return none('Radar works once the app has its own address.');
  if (!radarCovers(p)) return none('The maps cover the lower 48 states only.');
  // the map stays the same size on every view, so the buttons under it never move
  const r = x => Math.round(x),
    bar = alertsNow().length ? 1 : 0,
    w = cw
      ? [r(cw), r(lowest([cw * 0.9, 400, highest([260, SCREEN.H - 150])]))]
      : L == 'desk'
        ? [860, r(highest([440, lowest([720, SCREEN.H - 90 - bar * 62])]))]
        : L == 'side'
          ? [r(SCREEN.W * 0.41), highest([220, r(SCREEN.H - 68 - bar * 50)])]
          : (q => [q, r(lowest([q * 0.94, highest([255, SCREEN.H - 412 - bar * 56])]))])(
              r(lowest([innerWidth, 640])) - 24
            );
  // waiting, or no answer: the same frame, so nothing jumps when the picture comes
  const A = frontsOk(),
    frame = (t, b) =>
      `<section id="radar"><h2>${map ? 'Weather map' : 'Radar, next 6 hours'}</h2>${top}<p class="cap up">` +
      `</p><div class="map mt0" style="width:${w[0]}px;height:${w[1]}px">` +
      `<p>${t}</p>${b ? '<button class="wide" data-do="radar">Try again</button>' : ''}</div>${low}</section>`;
  if (map) {
    const D = [
        { n: 'Now', A },
        ...WEATHER_MAP.days
          .filter(d => d.d > shownModel.nd)
          .slice(0, 2)
          .map(d => ({ n: d.d == nextDate(shownModel.nd) ? 'Tomorrow' : dayNameOf(d.d), A: d }))
      ],
      i = lowest([state.wday, D.length - 1]);
    if (!D[i].A)
      return WEATHER_MAP.busy || !WEATHER_MAP.at
        ? frame('Getting the weather map…')
        : frame('The weather map didn’t come through.', 1);
    return weatherMap(shownModel, p, w[0], w[1], {
      A: D[i].A,
      B: state.wl,
      near: !state.wide,
      st: WEATHER_MAP.st,
      stErr: WEATHER_MAP.serr && !WEATHER_MAP.sbusy,
      D,
      i,
      top,
      low,
      tz: shownModel.src.tz
    });
  }
  const old = nowMs() - RADAR.at > 40 * 6e4;
  if (!RADAR.F.length || old)
    return RADAR.err && !RADAR.busy
      ? frame('The radar service didn’t answer.', 1)
      : frame('Getting the radar…');
  return radarView(
    shownModel,
    p,
    RADAR.F,
    lowest([state.frame, RADAR.F.length - 1]),
    w[0],
    w[1],
    shownModel.src.tz,
    {
      top,
      low,
      wide: state.wide,
      A: state.wide ? A : null,
      late: WEATHER_MAP.busy || !WEATHER_MAP.at ? 'Adding the fronts…' : 'The fronts didn’t come through.'
    }
  );
}
