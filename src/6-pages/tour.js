// ---- the first screen and the tour: one slide for each tab, drawn by the app itself from a made-up week
// ----
let SAMPLE_WEEK = null;
function sampleWeek() {
  if (SAMPLE_WEEK) return SAMPLE_WEEK;
  const tz = 'America/Chicago',
    z = inTimeZone(tz),
    t0 = Date.UTC(2026, 9, 3, 5),
    ms = t0 + 10.3 * 36e5,
    bump = (i, c, w) => Math.exp(-(((i - c) / w) ** 2));
  const hours = Array.from({ length: 192 }, (_, i) => {
    const q = z(t0 + i * 36e5),
      d = i / 24,
      wet = bump(i, 42, 8) + bump(i, 113, 9) * 0.6,
      t = Math.round(62 + 10 * Math.sin(((q.h - 9) / 12) * Math.PI) - (d > 2 ? 11 : 0) + (d > 4 ? 6 : 0)),
      pop = Math.round(Math.min(95, 2 + 95 * wet)),
      wind = Math.round(6 + 4 * Math.sin(((q.h - 8) / 12) * Math.PI) + 7 * bump(i, 50, 14));
    return {
      ms: t0 + i * 36e5,
      d: q.d,
      h: q.h,
      t,
      dew: Math.round(t - 14 + 9 * wet),
      feels: t,
      hum: 60,
      sky: Math.round(Math.min(100, 18 + 22 * Math.sin(d * 2) ** 2 + 80 * wet)),
      pop,
      wind,
      wx: wind,
      gust: null,
      dir: COMPASS_POINTS[(8 + Math.floor(i / 11)) % 16],
      snow: null,
      sb: null,
      rain: pop > 55 ? 0.05 : 0,
      rb: t0 + Math.floor(i / 6) * 216e5,
      kind: pop > 30 ? 'rain' : null
    };
  });
  const m = buildModel({ hours, tz, lat: 44, lon: -90 }, ms, { rain: 1, snow: 0 });
  return (SAMPLE_WEEK = { m, ms, at: { lat: 44, lon: -90 }, tz });
}
const TOUR_SLIDES = [
  [
    'Your day on one clock',
    'Noon is at the top, midnight at the bottom, and the dashed hand is now. Tap any hour for its details.',
    380,
    w => drawWheel(w.m, null).replace('tabindex="0"', '')
  ],
  [
    'Five days, with graphs',
    'The big number is the high, the small one the low. Under them, graphs run through the next 96 hours.',
    366,
    w => drawFiveDays(w.m) + drawCurves(w.m, 366, 62, 44, ['pop', 'temp'])
  ],
  [
    'Seven days in quarters',
    'Each box has the high or the low, an arrow for the way the wind blows, and the chance of rain or snow. The shape behind it is the warm-up or cool-down.',
    366,
    w => drawSevenDays(w.m)
  ],
  [
    'Radar',
    'See the rain or snow around you now, then step through the next 6 hours or press play.',
    366,
    () => '<img src="tour-radar.webp" width="366" alt="">'
  ],
  [
    'Tonight’s sky',
    'Turn it to the way you face to find the Moon, the planets and the constellations.',
    380,
    w =>
      (skyView(w.m, w.ms, w.at, w.tz, { t: 0, face: 180 }).match(/<svg class="nsky"[^]*?<\/svg>/) || [''])[0]
  ]
];
let tourHtml = '';
const tourOn = q => [...q.querySelectorAll('.tn i')].findIndex(x => x.classList.contains('on'));
function drawTour() {
  // the pictures are looks, not controls, so nothing in them can be tapped or reached
  if (!tourHtml || tourHtml.c !== SHOW_CELSIUS) {
    const w = sampleWeek(),
      h = TOUR_SLIDES.map(
        ([t, s, W, f]) =>
          `<figure class="ts"><div class="shot" aria-hidden="true" inert><div class="si" ` +
          `style="width:${W}px">${(drawSafely(f, w) || '').replace(/<section id="\w+"/g, '<section')}</div>` +
          `</div><i>Sample</i><figcaption><h2>${t}</h2><p>${s}</p></figcaption></figure>`
      ).join('');
    tourHtml = { c: SHOW_CELSIUS, h };
  }
  const A = (by, l, d) =>
    `<button data-tour="${by}" aria-label="${l}"${by < 0 ? ' disabled' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg></button>`;
  return (
    `<div class="tour"><div class="tr" tabindex="0" role="group" aria-label="A look at each ` +
    `screen, ${TOUR_SLIDES.length} in all">${tourHtml.h}</div><div ` +
    `class="tn">${A(-1, 'Screen before', 'M15 5l-7 7 7 7')}<span role="status" aria-label="1 ` +
    `of ${TOUR_SLIDES.length}">${TOUR_SLIDES.map((x, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</span>${A(1, 'Next screen', 'M9 5l7 7-7 7')}</div>` +
    `</div>`
  );
}
function tourAt(q, i) {
  // marks which slide shows
  const n = q.querySelector('.tn');
  n.querySelectorAll('i').forEach((x, k) => x.classList.toggle('on', k == i));
  n.querySelector('span').setAttribute('aria-label', `${i + 1} of ${TOUR_SLIDES.length}`);
  const b = n.querySelectorAll('button');
  b[0].disabled = !i;
  b[1].disabled = i == TOUR_SLIDES.length - 1;
}
function tourGo(b, by) {
  const q = b.closest('.tour'),
    r = q.querySelector('.tr'),
    i = Math.max(0, Math.min(TOUR_SLIDES.length - 1, tourOn(q) + by));
  tourAt(q, i);
  if (r.scrollTo)
    r.scrollTo({
      left: i * r.clientWidth,
      behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'
    });
}
function tourFit() {
  // each picture is drawn at its own size, then shrunk to its frame
  document.querySelectorAll('.tour').forEach(q => {
    q.querySelectorAll('.shot').forEach(s => {
      const e = s.firstElementChild,
        w = s.clientWidth,
        h = s.clientHeight,
        W = e.offsetWidth,
        H = e.offsetHeight;
      if (!w || !W || !H) return;
      const k = Math.min(w / W, h / H);
      e.style.transform = `translate(${((w - W * k) / 2).toFixed(1)}px,${((h - H * k) / 2).toFixed(1)}px) scale(${k.toFixed(4)})`;
    });
    const r = q.querySelector('.tr'),
      w = r.clientWidth;
    if (w && r.w !== w) {
      r.w = w;
      r.scrollLeft = tourOn(q) * w;
    }
    if (!r.on) {
      r.on = 1;
      r.addEventListener(
        'scroll',
        () => {
          clearTimeout(r.t);
          r.t = setTimeout(() => {
            if (r.clientWidth && r.clientWidth === r.w)
              tourAt(
                q,
                Math.max(0, Math.min(TOUR_SLIDES.length - 1, Math.round(r.scrollLeft / r.clientWidth)))
              );
          }, 60);
        },
        { passive: true }
      );
      q.querySelectorAll('img').forEach(x => {
        if (!x.complete) x.onload = tourFit;
      });
    }
  });
}
const welcome = () =>
  `<main class="wel"><p class="who"><b>Weather</b> from weather.gov. No ads, no ` +
  `account.</p>${drawTour()}<div class="wf"><h3>Start with your ` +
  `place</h3>${ADD_PLACE_FORM}${USE_LOCATION_BUTTON}<div class="msg" role="status">` +
  `</div>${installed() ? '' : '<button class="lnk" data-do="install">Install as an app</button>'}</div>` +
  `</main>`;
const aboutRow = () =>
  PREVIEW_SNAPSHOT
    ? ''
    : `<div class="fold"><h3>About this app<span>Version ${APP_VERSION}</span></h3><button class="wide" ` +
      `data-do="tour">Take the tour</button>` +
      (installed() ? '' : '<button class="wide" data-do="install">Install as an app</button>') +
      `<button class="wide" data-do="update">Check for update</button>` +
      `<div class="msg" role="status"></div></div>`;
